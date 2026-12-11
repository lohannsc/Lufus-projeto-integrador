"""Importa mensagens da API Mailpit. Não depende do indicador lido/não lido."""
import logging
from dataclasses import dataclass
from email.utils import getaddresses
from html.parser import HTMLParser
from urllib.parse import quote
from threading import Event
from time import monotonic

import httpx
from psycopg.rows import dict_row
from app.config import settings
from app.database import get_connection

logger = logging.getLogger("uvicorn.error.mailpit")


class TextoHTML(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.partes = []
        self.oculto = 0

    def handle_starttag(self, tag, attrs):
        if tag in ('script', 'style', 'head'):
            self.oculto += 1
        elif tag in ('br', 'p', 'div', 'li', 'tr') and not self.oculto:
            self.partes.append('\n')

    def handle_endtag(self, tag):
        if tag in ('script', 'style', 'head') and self.oculto:
            self.oculto -= 1

    def handle_data(self, data):
        if not self.oculto:
            self.partes.append(data)


def limpar(valor):
    return str(valor or '').replace('\x00', '').strip()


def campo(obj, nome, default=None):
    """Aceita a representação Mailpit e variantes de capitalização."""
    if not isinstance(obj, dict):
        return default
    return next((v for k, v in obj.items() if k.casefold() == nome.casefold()), default)


def enderecos(valor):
    if not valor:
        return set()
    if not isinstance(valor, (list, tuple)):
        valor = [valor]
    textos = [limpar(campo(item, 'Address')) if isinstance(item, dict) else limpar(item)
              for item in valor]
    return {endereco.strip().casefold() for _, endereco in getaddresses(textos) if endereco}


def destinatarios(msg):
    return set().union(*(enderecos(campo(msg, nome)) for nome in ('To', 'Cc', 'Bcc')))


def selecionar_operacoes(ops, alvos):
    """Roteamento exato primeiro; alias explícito de demonstração em segundo lugar.

    Nunca encaminha destinatários arbitrários para uma operação diferente.
    A escolha precede a deduplicação, para não mudar a operação em ciclos futuros.
    """
    exatas = [op for op in ops if limpar(op['email_atendimento']).casefold() in alvos]
    if exatas:
        return exatas
    alias = limpar(settings.MAILPIT_EMAIL_DEMO).casefold()
    if alias and alias in alvos:
        return [op for op in ops if op['id_operacao'] == settings.CADASTRO_OPERACAO_ID]
    return []


@dataclass(frozen=True)
class EmailRecebido:
    id_mailpit: str
    remetente: str
    nome: str
    assunto: str
    corpo: str


def extrair(msg):
    de = campo(msg, 'From') or {}
    remetente = limpar(campo(de, 'Address'))
    if not remetente or len(remetente) > 254 or '@' not in remetente:
        raise ValueError('Remetente ausente ou inválido')
    corpo = limpar(campo(msg, 'Text'))
    if not corpo and campo(msg, 'HTML'):
        parser = TextoHTML()
        parser.feed(campo(msg, 'HTML'))
        corpo = limpar(''.join(parser.partes))
    id_mailpit = limpar(campo(msg, 'ID'))
    if not id_mailpit:
        raise ValueError('ID Mailpit ausente')
    return EmailRecebido(id_mailpit, remetente, (limpar(campo(de, 'Name')) or remetente)[:160],
                         (limpar(campo(msg, 'Subject')) or '(Sem assunto)')[:180],
                         corpo or '(Mensagem sem conteúdo textual)')


def preparar_importador():
    """Instala apenas o controle de deduplicação se ainda não existir."""
    with get_connection() as conn, conn.cursor() as cur:
        cur.execute("SELECT to_regclass('lufus_auth.email_recebido')")
        if cur.fetchone()[0] is not None:
            return
        cur.execute('CREATE SCHEMA IF NOT EXISTS lufus_auth')
        cur.execute("""CREATE TABLE IF NOT EXISTS lufus_auth.email_recebido (
            id_mailpit text NOT NULL,
            id_operacao bigint NOT NULL REFERENCES lufus.operacao(id_operacao),
            id_ticket bigint REFERENCES lufus.ticket(id_ticket) ON DELETE SET NULL,
            importado_em timestamptz NOT NULL DEFAULT now(),
            PRIMARY KEY (id_mailpit,id_operacao))""")
        cur.execute('CREATE INDEX IF NOT EXISTS email_recebido_ticket_idx ON lufus_auth.email_recebido(id_ticket)')
        cur.execute('REVOKE ALL ON lufus_auth.email_recebido FROM PUBLIC')
        for role in ('web_anon', 'web_authenticated'):
            cur.execute('SELECT 1 FROM pg_roles WHERE rolname=%s', (role,))
            if cur.fetchone():
                cur.execute(f'REVOKE ALL ON lufus_auth.email_recebido FROM {role}')


def operacoes():
    with get_connection() as conn, conn.cursor(row_factory=dict_row) as cur:
        cur.execute('SELECT id_operacao, email_atendimento FROM lufus.operacao WHERE ativo')
        return cur.fetchall()


def ja_importado(id_mailpit, id_operacao):
    with get_connection() as conn, conn.cursor() as cur:
        cur.execute('SELECT 1 FROM lufus_auth.email_recebido WHERE id_mailpit=%s AND id_operacao=%s',
                    (id_mailpit, id_operacao))
        return cur.fetchone() is not None


class StatusInicialAusente(RuntimeError):
    pass


def registrar(email, operacao):
    """Ticket, mensagem, histórico e deduplicação em uma transação atômica."""
    id_operacao = operacao['id_operacao']
    with get_connection() as conn, conn.cursor() as cur:
        # Serializa a geração do número inclusive contra outros INSERTs de ticket.
        cur.execute('SET LOCAL lock_timeout = \'5s\'')
        cur.execute('LOCK TABLE lufus.ticket IN SHARE ROW EXCLUSIVE MODE')
        cur.execute('''INSERT INTO lufus_auth.email_recebido (id_mailpit,id_operacao)
                       VALUES (%s,%s) ON CONFLICT DO NOTHING RETURNING id_mailpit''',
                    (email.id_mailpit, id_operacao))
        if cur.fetchone() is None:
            return None
        cur.execute('''SELECT id_status_ticket FROM lufus.status_ticket
                       WHERE id_operacao=%s AND ativo AND NOT finalizador
                         AND lower(btrim(nome)) IN ('na fila','aberto')
                       ORDER BY CASE WHEN lower(btrim(nome))='na fila' THEN 0 ELSE 1 END LIMIT 1''',
                    (id_operacao,))
        status = cur.fetchone()
        if not status:
            # A instalação existente pode não ter o status inicial. Cria ou reativa
            # somente o status conhecido, na mesma transação que o ticket.
            cur.execute("""INSERT INTO lufus.status_ticket (id_operacao,nome,finalizador,ativo)
                           VALUES (%s,'Na fila',false,true)
                           ON CONFLICT (id_operacao,nome) DO UPDATE
                           SET ativo=true, finalizador=false RETURNING id_status_ticket""", (id_operacao,))
            status = cur.fetchone()
            if not status:
                raise StatusInicialAusente(f'Operação {id_operacao}: não foi possível configurar Na fila')
        cur.execute('SELECT COALESCE(MAX(numero_ticket),0)+1 FROM lufus.ticket WHERE id_operacao=%s', (id_operacao,))
        numero = cur.fetchone()[0]
        cur.execute('''INSERT INTO lufus.ticket (id_operacao,id_status_ticket,numero_ticket,
                     nome_solicitante,email_solicitante,assunto,descricao_inicial,origem)
                     VALUES (%s,%s,%s,%s,%s,%s,%s,'EMAIL') RETURNING id_ticket''',
                    (id_operacao,status[0],numero,email.nome,email.remetente,email.assunto,email.corpo))
        id_ticket = cur.fetchone()[0]
        cur.execute('''INSERT INTO lufus.mensagem (id_ticket,remetente,destinatario,conteudo,direcao)
                       VALUES (%s,%s,%s,%s,'ENTRADA')''',
                    (id_ticket,email.remetente,operacao.get('destinatario_real', operacao['email_atendimento']),email.corpo))
        cur.execute('''INSERT INTO lufus.historico_fluxo (id_ticket,evento,descricao)
                       VALUES (%s,'TICKET_RECEBIDO','Ticket criado a partir de e-mail recebido no Mailpit')''', (id_ticket,))
        cur.execute('UPDATE lufus_auth.email_recebido SET id_ticket=%s WHERE id_mailpit=%s AND id_operacao=%s',
                    (id_ticket,email.id_mailpit,id_operacao))
    return id_ticket


def importar(client=None, parar=None, falhas=None):
    if client is None:
        preparar_importador()
        with httpx.Client(base_url=settings.MAILPIT_URL.rstrip('/'), timeout=8) as http:
            return importar(http, parar, falhas)
    if falhas is None:
        falhas = {}
    ops = operacoes()
    criados = 0
    inicio = 0
    limite = 50
    while not (parar and parar.is_set()):
        r = client.get('/api/v1/messages', params={'start': inicio, 'limit': limite})
        r.raise_for_status()
        pagina = campo(r.json(), 'messages') or []
        for resumo in pagina:
            if parar and parar.is_set():
                return criados
            id_mailpit = limpar(campo(resumo, 'ID'))
            if not id_mailpit:
                continue
            try:
                # A lista e o detalhe do Mailpit podem ter campos diferentes.
                # Use ambos para não descartar o destinatário presente só no resumo.
                if not ops or all(ja_importado(id_mailpit, op['id_operacao']) for op in ops):
                    continue
                alvos = destinatarios(resumo)
                r = client.get('/api/v1/message/' + quote(id_mailpit, safe=''))
                r.raise_for_status()
                msg = r.json()
                # Normaliza os nomes para evitar chaves duplicadas de capitalização.
                msg = {k.casefold(): v for k, v in msg.items()}
                msg['id'] = id_mailpit
                alvos |= destinatarios(msg)
                for nome in ('From', 'Subject'):
                    if not campo(msg, nome) and campo(resumo, nome):
                        msg[nome.casefold()] = campo(resumo, nome)
                selecionadas = selecionar_operacoes(ops, alvos)
                if not selecionadas:
                    chave = (id_mailpit, 'destinatario')
                    if chave not in falhas:
                        logger.warning('Mensagem %s sem operação correspondente ao destinatário', id_mailpit)
                        falhas[chave] = (monotonic(), 'destinatario')
                    continue
                falhas.pop((id_mailpit, 'destinatario'), None)
                # O destinatário armazenado deve ser o efetivamente utilizado.
                for op in selecionadas:
                    if ja_importado(id_mailpit, op['id_operacao']):
                        continue
                    endereco = limpar(op['email_atendimento']).casefold()
                    op = {**op, 'destinatario_real': endereco if endereco in alvos else limpar(settings.MAILPIT_EMAIL_DEMO).casefold()}
                    try:
                        ticket = registrar(extrair(msg), op)
                        falhas.pop((id_mailpit, op['id_operacao']), None)
                        if ticket is not None:
                            criados += 1
                            logger.info('Ticket %s importado do Mailpit', ticket)
                    except Exception as exc:
                        chave = (id_mailpit, op['id_operacao'])
                        agora = monotonic()
                        anterior = falhas.get(chave)
                        if anterior is None or agora - anterior[0] >= 60 or anterior[1] != str(exc):
                            if isinstance(exc, StatusInicialAusente):
                                logger.warning('%s (mensagem %s continua pendente)', exc, id_mailpit)
                            else:
                                logger.exception('Falha ao importar mensagem %s para operação %s', id_mailpit, op['id_operacao'])
                            falhas[chave] = (agora, str(exc))
            except Exception:
                logger.exception('Falha ao processar mensagem %s', id_mailpit)
        if len(pagina) < limite:
            break
        inicio += len(pagina)
    return criados


def executar_worker(parar: Event):
    logger.info('Importador Mailpit iniciado (intervalo %ss)', settings.MAILPIT_INTERVALO)
    falhas = {}
    while not parar.is_set():
        try:
            importar(parar=parar, falhas=falhas)
        except Exception:
            logger.exception('Falha no ciclo Mailpit; nova tentativa no próximo intervalo')
        parar.wait(settings.MAILPIT_INTERVALO)
