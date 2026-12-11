"""Consulta de tickets da operação autenticada, sem dependência do canal de entrada."""
import unicodedata
import re
from fastapi import APIRouter, Depends, HTTPException
from psycopg.rows import dict_row
from app.auth import sessao
from app.database import get_connection

router = APIRouter(prefix='/tickets', tags=['Tickets'])


def autorizado(atual=Depends(sessao)):
    usuario = atual[0]
    with get_connection() as conn, conn.cursor() as cur:
        cur.execute('''SELECT nome FROM lufus.funcao_operacional
            WHERE id_funcao_operacional=%s AND id_operacao=%s AND ativo''',
            (usuario['id_funcao_operacional'], usuario['id_operacao']))
        funcao = cur.fetchone()
    if not funcao or funcao[0] not in ('Administrador', 'Gerente', 'Supervisor', 'Atendente Técnico', 'Atendente de Triagem'):
        raise HTTPException(403, 'Consulta de tickets restrita a funções operacionais.')
    return usuario


def codigo(nome):
    normal = unicodedata.normalize('NFKD', nome).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', normal).strip('-')


def referencia(row, campo):
    return {**row, 'codigo': codigo(row['nome'])} if row and row.get(campo) is not None else None


BASE = '''SELECT t.*, s.nome AS status_nome, s.ativo AS status_ativo, s.finalizador AS status_finalizador,
       (SELECT count(*) FROM lufus.demanda d WHERE d.id_ticket=t.id_ticket) AS total_demandas,
       (SELECT count(*) FROM lufus.demanda d JOIN lufus.status_demanda sd ON sd.id_status_demanda=d.id_status_demanda
         WHERE d.id_ticket=t.id_ticket AND sd.finalizador) AS demandas_encerradas,
       (SELECT row_to_json(p) FROM lufus.demanda d JOIN lufus.prioridade p ON p.id_prioridade=d.id_prioridade
         WHERE d.id_ticket=t.id_ticket ORDER BY p.nivel DESC, p.id_prioridade LIMIT 1) AS prioridade
       FROM lufus.ticket t JOIN lufus.status_ticket s ON s.id_status_ticket=t.id_status_ticket AND s.id_operacao=t.id_operacao
       WHERE t.id_operacao=%s'''


def apresentar(t):
    t = dict(t)
    t['status'] = referencia({'id_status_ticket': t['id_status_ticket'], 'nome': t.pop('status_nome'),
                              'ativo': t.pop('status_ativo'), 'finalizador': t.pop('status_finalizador')}, 'id_status_ticket')
    t['codigo'] = f"TK-{t['numero_ticket']}"
    t['prioridade'] = referencia(t['prioridade'], 'id_prioridade')
    # O dump atual não possui persistência de responsável pelo ticket.
    t['responsavel_triagem'] = None
    t['id_usuario_responsavel_triagem'] = None
    return t


@router.get('/status')
def status_disponiveis(usuario=Depends(autorizado)):
    with get_connection() as conn, conn.cursor(row_factory=dict_row) as cur:
        cur.execute('SELECT * FROM lufus.status_ticket WHERE id_operacao=%s ORDER BY id_status_ticket', (usuario['id_operacao'],))
        return [referencia(s, 'id_status_ticket') for s in cur.fetchall()]


@router.get('')
def listar(usuario=Depends(autorizado)):
    with get_connection() as conn, conn.cursor(row_factory=dict_row) as cur:
        cur.execute(BASE + ' ORDER BY t.data_abertura DESC, t.id_ticket DESC', (usuario['id_operacao'],))
        return [apresentar(t) for t in cur.fetchall()]


@router.get('/{id_ticket:int}')
def detalhes(id_ticket: int, usuario=Depends(autorizado)):
    with get_connection() as conn, conn.cursor(row_factory=dict_row) as cur:
        cur.execute(BASE + ' AND t.id_ticket=%s', (usuario['id_operacao'], id_ticket))
        row = cur.fetchone()
        if not row:
            raise HTTPException(404, 'Ticket não encontrado.')
        ticket = apresentar(row)
        cur.execute('SELECT * FROM lufus.mensagem WHERE id_ticket=%s ORDER BY data_criacao,id_mensagem', (id_ticket,))
        ticket['mensagens'] = cur.fetchall()
        for tabela, chave, ordenacao in [('assentamento', 'assentamentos', 'data_criacao,id_assentamento'),
                                         ('historico_fluxo', 'historico', 'data_hora,id_historico_fluxo')]:
            cur.execute(f'''SELECT a.*, CASE WHEN u.id_usuario IS NULL THEN NULL ELSE
                json_build_object('id_usuario',u.id_usuario,'nome_completo',u.nome_completo) END AS autor
                FROM lufus.{tabela} a LEFT JOIN lufus.usuario u ON u.id_usuario=a.id_usuario
                AND u.id_operacao=%s WHERE a.id_ticket=%s ORDER BY {ordenacao}''', (usuario['id_operacao'], id_ticket))
            ticket[chave] = cur.fetchall()
        cur.execute('''SELECT d.id_demanda,d.titulo,s.nome AS status FROM lufus.demanda d
            JOIN lufus.status_demanda s ON s.id_status_demanda=d.id_status_demanda
            WHERE d.id_ticket=%s ORDER BY d.id_demanda''', (id_ticket,))
        ticket['demandas'] = cur.fetchall()
        ticket['responsaveis'] = []
        ticket['ticket_anterior'] = None
        if ticket['id_ticket_anterior'] is not None:
            cur.execute('SELECT id_ticket,numero_ticket FROM lufus.ticket WHERE id_operacao=%s AND id_ticket=%s', (usuario['id_operacao'],ticket['id_ticket_anterior']))
            anterior = cur.fetchone()
            if anterior:
                ticket['ticket_anterior'] = {**anterior, 'codigo': f"TK-{anterior['numero_ticket']}"}
        return ticket
