import unittest
import os
os.environ.setdefault("APP_NAME", "Test")
os.environ.setdefault("APP_VERSION", "1")
os.environ.setdefault("DB_HOST", "localhost")
os.environ.setdefault("DB_PORT", "5432")
os.environ.setdefault("DB_NAME", "test")
os.environ.setdefault("DB_USER", "test")
os.environ.setdefault("DB_PASSWORD", "test")
os.environ.setdefault("JWT_SECRET", "test-secret-" * 4)
from unittest.mock import patch, MagicMock
import httpx
from app import email_ingestao as e

OP = {'id_operacao': 1, 'email_atendimento': 'suporte@demo.local'}
MSG = {'ID': 'msg1', 'From': {'Name': 'João', 'Address': 'cliente@demo.local'},
       'To': [{'Address': 'SUPORTE@demo.local'}], 'Subject': 'Erro', 'Text': 'Não consigo entrar.'}


class TestEmail(unittest.TestCase):
    def test_extrair_texto_e_destinatarios(self):
        email = e.extrair(MSG)
        self.assertEqual(email.nome, 'João')
        self.assertEqual(email.corpo, 'Não consigo entrar.')
        self.assertEqual(e.destinatarios(MSG), {'suporte@demo.local'})

    def test_html_sem_script(self):
        email = e.extrair({**MSG, 'Text': '', 'HTML': '<p>Olá &amp; teste</p><script>mal()</script>'})
        self.assertEqual(email.corpo, 'Olá & teste')

    def test_campos_longos_e_sem_assunto(self):
        email = e.extrair({**MSG, 'Subject': 'a'*300, 'From': {'Name': '', 'Address': 'cliente@demo.local'}})
        self.assertEqual(len(email.assunto), 180)
        self.assertEqual(email.nome, 'cliente@demo.local')
        self.assertEqual(e.extrair({**MSG, 'Subject': ''}).assunto, '(Sem assunto)')

    def test_importacao_filtra_destinatario_e_duplicata(self):
        importados = set()
        def http(req):
            if req.url.path == '/api/v1/messages':
                return httpx.Response(200, json={'messages': [{'ID': 'msg1'}, {'ID': 'msg2'}]})
            if req.url.path.endswith('msg1'):
                return httpx.Response(200, json=MSG)
            return httpx.Response(200, json={**MSG, 'ID': 'msg2', 'To': [{'Address': 'outro@demo.local'}]})
        def registrar(email, op):
            importados.add((email.id_mailpit, op['id_operacao']))
            return 123
        with httpx.Client(base_url='http://mailpit', transport=httpx.MockTransport(http)) as client, \
             patch.object(e, 'operacoes', return_value=[OP]), \
             patch.object(e, 'ja_importado', side_effect=lambda i, o: (i, o) in importados), \
             patch.object(e, 'registrar', side_effect=registrar) as salvar:
            self.assertEqual(e.importar(client), 1)
            self.assertEqual(e.importar(client), 0)
            self.assertEqual(salvar.call_count, 1)

    def test_status_ausente_cria_status_e_ticket(self):
        conn = MagicMock()
        cur = conn.__enter__.return_value.cursor.return_value.__enter__.return_value
        cur.fetchone.side_effect = [('msg1',), None, (7,), (59,), (60,)]
        with patch.object(e, 'get_connection', return_value=conn):
            self.assertEqual(e.registrar(e.extrair(MSG), OP), 60)
        self.assertIn('INSERT INTO lufus.status_ticket', ' '.join(c.args[0] for c in cur.execute.call_args_list))
        inserir = next(c for c in cur.execute.call_args_list if 'INSERT INTO lufus.ticket' in c.args[0])
        self.assertEqual(inserir.args[1][:3], (1, 7, 59))
        self.assertIsNone(conn.__exit__.call_args.args[0])

    def test_alias_demo_com_destinatario_somente_no_resumo(self):
        operacao = {'id_operacao': 1, 'email_atendimento': 'atendimento@empresa.local'}
        resumo = {'ID': 'msg1', 'To': [{'Address': 'suporte@demo.local'}], 'From': MSG['From'], 'Subject': MSG['Subject']}
        def http(req):
            if req.url.path == '/api/v1/messages':
                return httpx.Response(200, json={'messages': [resumo]})
            return httpx.Response(200, json={'text': MSG['Text'], 'to': [], 'from': None})
        with httpx.Client(base_url='http://mailpit', transport=httpx.MockTransport(http)) as client, \
             patch.object(e, 'operacoes', return_value=[operacao]), \
             patch.object(e, 'ja_importado', return_value=False), \
             patch.object(e, 'registrar', return_value=60) as registrar:
            self.assertEqual(e.importar(client), 1)
            email, op = registrar.call_args.args
            self.assertEqual(email.corpo, MSG['Text'])
            self.assertEqual(email.remetente, 'cliente@demo.local')
            self.assertEqual(op['id_operacao'], 1)
            self.assertEqual(op['destinatario_real'], 'suporte@demo.local')

    def test_endereco_exato_tem_precedencia_sobre_alias(self):
        op1 = {'id_operacao': 1, 'email_atendimento': 'outro@demo.local'}
        op2 = {'id_operacao': 2, 'email_atendimento': 'suporte@demo.local'}
        self.assertEqual(e.selecionar_operacoes([op1, op2], {'suporte@demo.local'}), [op2])
        self.assertEqual(e.selecionar_operacoes([op1, op2], {'desconhecido@demo.local'}), [])
        self.assertEqual(e.selecionar_operacoes([op2], {'outro@demo.local'}), [])

    def test_tabela_existente_nao_recriada(self):
        conn = MagicMock()
        cur = conn.__enter__.return_value.cursor.return_value.__enter__.return_value
        cur.fetchone.return_value = ('lufus_auth.email_recebido',)
        with patch.object(e, 'get_connection', return_value=conn):
            e.preparar_importador()
        self.assertEqual(cur.execute.call_count, 1)

    def test_deduplicacao_criada_se_ausente(self):
        conn = MagicMock()
        cur = conn.__enter__.return_value.cursor.return_value.__enter__.return_value
        cur.fetchone.side_effect = [(None,), (1,), (1,)]
        with patch.object(e, 'get_connection', return_value=conn):
            e.preparar_importador()
        sql = ' '.join(c.args[0] for c in cur.execute.call_args_list)
        self.assertIn('CREATE TABLE IF NOT EXISTS lufus_auth.email_recebido', sql)
        self.assertIn('REVOKE ALL ON lufus_auth.email_recebido FROM web_authenticated', sql)

    def test_falha_status_tenta_novamente_sem_repetir_log(self):
        def http(req):
            if req.url.path == '/api/v1/messages':
                return httpx.Response(200, json={'messages': [{'ID': 'msg1'}]})
            return httpx.Response(200, json=MSG)
        falhas = {}
        with httpx.Client(base_url='http://mailpit', transport=httpx.MockTransport(http)) as client, \
             patch.object(e, 'operacoes', return_value=[OP]), \
             patch.object(e, 'ja_importado', return_value=False), \
             patch.object(e, 'registrar', side_effect=[e.StatusInicialAusente('status ausente'), e.StatusInicialAusente('status ausente'), 123]), \
             patch.object(e.logger, 'warning') as aviso:
            self.assertEqual(e.importar(client, falhas=falhas), 0)
            self.assertEqual(e.importar(client, falhas=falhas), 0)
            self.assertEqual(aviso.call_count, 1)
            self.assertEqual(e.importar(client, falhas=falhas), 1)
            self.assertEqual(falhas, {})

    def test_registro_duplicado_nao_cria_ticket(self):
        conn = MagicMock()
        cur = conn.__enter__.return_value.cursor.return_value.__enter__.return_value
        cur.fetchone.return_value = None
        with patch.object(e, 'get_connection', return_value=conn):
            self.assertIsNone(e.registrar(e.extrair(MSG), OP))
        self.assertEqual(cur.execute.call_count, 3)

    def test_registro_atomico_gera_ticket_mensagem_historico(self):
        conn = MagicMock()
        cur = conn.__enter__.return_value.cursor.return_value.__enter__.return_value
        cur.fetchone.side_effect = [('msg1',), (1,), (59,), (60,)]
        with patch.object(e, 'get_connection', return_value=conn):
            self.assertEqual(e.registrar(e.extrair(MSG), OP), 60)
        sql = ' '.join(call.args[0] for call in cur.execute.call_args_list)
        self.assertIn('INSERT INTO lufus.ticket', sql)
        self.assertIn('INSERT INTO lufus.mensagem', sql)
        self.assertIn('INSERT INTO lufus.historico_fluxo', sql)


if __name__ == '__main__':
    unittest.main()
