from typing import Annotated
from datetime import datetime, timezone
import jwt
import psycopg
from psycopg.rows import dict_row
from fastapi import APIRouter, Depends, HTTPException, Response
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, EmailStr, Field, ConfigDict, StringConstraints
from app.config import settings
from app.database import get_connection
from app.security import hash_senha, verificar_senha, emitir_token, decodificar_token

router = APIRouter(prefix='/auth', tags=['Autenticação'])
bearer = HTTPBearer(auto_error=False)
Nome = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=160)]
Username = Annotated[str, StringConstraints(strip_whitespace=True, min_length=3, max_length=80, pattern=r'^[a-zA-Z0-9_.-]+$')]
Senha = Annotated[str, Field(min_length=8, max_length=128)]

class Cadastro(BaseModel):
    model_config = ConfigDict(extra='forbid')
    nome_completo: Nome
    username: Username
    email: EmailStr
    senha: Senha

class Login(BaseModel):
    login: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=254)]
    senha: Annotated[str, Field(min_length=1, max_length=128)]

class AlterarSenha(BaseModel):
    senha_atual: Annotated[str, Field(min_length=1, max_length=128)]
    nova_senha: Senha

COLUNAS = '''u.id_usuario, u.id_operacao, u.id_perfil_acesso, u.id_funcao_operacional,
 u.nome_completo, u.username, u.email, u.avatar, u.ativo,
 u.alteracao_senha_obrigatoria, p.nome AS perfil, u.senha_hash'''
BASE = f'''SELECT {COLUNAS} FROM lufus.usuario u JOIN lufus.perfil_acesso p
 ON p.id_perfil_acesso=u.id_perfil_acesso AND p.id_operacao=u.id_operacao
 WHERE u.ativo AND p.ativo'''


def publico(usuario):
    return {**{k: v for k, v in usuario.items() if k != 'senha_hash'}, 'role': settings.JWT_ROLE}


def nao_autorizado():
    return HTTPException(401, 'Credenciais ou sessão inválidas.', headers={'WWW-Authenticate': 'Bearer'})


def sessao(cred: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)]):
    if not cred:
        raise nao_autorizado()
    try:
        claims = decodificar_token(cred.credentials)
    except jwt.InvalidTokenError:
        raise nao_autorizado()
    with get_connection() as conn, conn.cursor(row_factory=dict_row) as cur:
        cur.execute(BASE + ''' AND u.id_usuario=%s AND EXISTS (SELECT 1 FROM lufus_auth.sessao s
            WHERE s.jti::text=%s AND s.id_usuario=u.id_usuario AND s.revogado_em IS NULL AND s.expira_em>now())''',
                    (claims['sub'], claims['jti']))
        usuario = cur.fetchone()
    if not usuario:
        raise nao_autorizado()
    return usuario, claims


@router.post('/register', status_code=201)
@router.post('/cadastro', status_code=201, include_in_schema=False)
def cadastrar(dados: Cadastro):
    senha_hash = hash_senha(dados.senha)
    try:
        with get_connection() as conn, conn.cursor(row_factory=dict_row) as cur:
            cur.execute('''SELECT id_perfil_acesso FROM lufus.perfil_acesso
                WHERE id_operacao=%s AND nome='Não Atribuído' AND ativo''', (settings.CADASTRO_OPERACAO_ID,))
            perfil = cur.fetchone()
            if not perfil:
                raise HTTPException(503, 'Perfil padrão de cadastro não configurado.')
            cur.execute('''INSERT INTO lufus.usuario (id_operacao,id_perfil_acesso,nome_completo,username,email,senha_hash,alteracao_senha_obrigatoria)
                VALUES (%s,%s,%s,%s,%s,%s,false) RETURNING id_usuario''',
                (settings.CADASTRO_OPERACAO_ID, perfil['id_perfil_acesso'], dados.nome_completo,
                 dados.username.lower(), str(dados.email).lower(), senha_hash))
            id_usuario = cur.fetchone()['id_usuario']
            cur.execute(BASE + ' AND u.id_usuario=%s', (id_usuario,))
            return publico(cur.fetchone())
    except psycopg.errors.UniqueViolation:
        raise HTTPException(409, 'Username ou e-mail já cadastrado.')


@router.post('/login')
def login(dados: Login, response: Response):
    with get_connection() as conn, conn.cursor(row_factory=dict_row) as cur:
        cur.execute(BASE + ' AND (lower(u.username)=%s OR lower(u.email)=%s)', (dados.login.lower(), dados.login.lower()))
        usuarios = cur.fetchall()
        if len(usuarios) != 1 or not verificar_senha(dados.senha, usuarios[0]['senha_hash']):
            raise nao_autorizado()
        usuario = usuarios[0]
        token, claims = emitir_token(usuario['id_usuario'])
        cur.execute('INSERT INTO lufus_auth.sessao (jti,id_usuario,expira_em) VALUES (%s,%s,%s)',
                    (claims['jti'], usuario['id_usuario'], datetime.fromtimestamp(claims['exp'], timezone.utc)))
    response.headers['Cache-Control'] = 'no-store'
    return {'access_token': token, 'token_type': 'bearer', 'expires_in': settings.JWT_MINUTES*60,
            'role': settings.JWT_ROLE, 'usuario': publico(usuario)}


@router.get('/me')
@router.get('/perfil', include_in_schema=False)
def perfil(atual=Depends(sessao)):
    usuario = atual[0]
    resultado = publico(usuario)
    with get_connection() as conn, conn.cursor(row_factory=dict_row) as cur:
        cur.execute("""SELECT id_funcao_operacional, nome FROM lufus.funcao_operacional
            WHERE id_funcao_operacional=%s AND id_operacao=%s AND ativo""",
            (usuario['id_funcao_operacional'], usuario['id_operacao']))
        resultado['funcao'] = cur.fetchone()
        def equipes(tabela):
            # Somente nomes fixos definidos pelo servidor, nunca entrada do cliente.
            cur.execute(f"""SELECT DISTINCT e.id_equipe, e.nome, e.id_departamento, d.nome AS departamento_nome
                FROM lufus.{tabela} v JOIN lufus.equipe e ON e.id_equipe=v.id_equipe
                JOIN lufus.departamento d ON d.id_departamento=e.id_departamento
                WHERE v.id_usuario=%s AND d.id_operacao=%s AND e.ativo AND d.ativo
                AND v.data_inicio_vinculo<=CURRENT_DATE AND v.data_fim_vinculo IS NULL
                ORDER BY e.id_equipe""", (usuario['id_usuario'], usuario['id_operacao']))
            return cur.fetchall()
        resultado['equipes'] = equipes('equipe_atendente')
        supervisionadas = equipes('equipe_supervisor')
        cur.execute("""SELECT DISTINCT d.id_departamento, d.nome FROM lufus.departamento_supervisor v
            JOIN lufus.departamento d ON d.id_departamento=v.id_departamento
            WHERE v.id_usuario=%s AND d.id_operacao=%s AND d.ativo
            AND v.data_inicio_vinculo<=CURRENT_DATE AND v.data_fim_vinculo IS NULL
            ORDER BY d.id_departamento""", (usuario['id_usuario'], usuario['id_operacao']))
        resultado['supervisao'] = {'equipes': supervisionadas, 'departamentos': cur.fetchall()}
    return resultado


@router.post('/logout', status_code=204)
def logout(atual=Depends(sessao)):
    with get_connection() as conn, conn.cursor() as cur:
        cur.execute('UPDATE lufus_auth.sessao SET revogado_em=now() WHERE jti=%s', (atual[1]['jti'],))
    return Response(status_code=204)


@router.post('/alterar-senha', status_code=204)
def alterar_senha(dados: AlterarSenha, atual=Depends(sessao)):
    usuario = atual[0]
    if not verificar_senha(dados.senha_atual, usuario['senha_hash']):
        raise HTTPException(400, 'Senha atual incorreta.')
    with get_connection() as conn, conn.cursor() as cur:
        cur.execute('''UPDATE lufus.usuario SET senha_hash=%s, alteracao_senha_obrigatoria=false
                       WHERE id_usuario=%s AND senha_hash=%s''',
                    (hash_senha(dados.nova_senha), usuario['id_usuario'], usuario['senha_hash']))
        if cur.rowcount != 1:
            raise HTTPException(409, 'Senha alterada por outra sessão.')
        cur.execute('UPDATE lufus_auth.sessao SET revogado_em=now() WHERE id_usuario=%s AND revogado_em IS NULL', (usuario['id_usuario'],))
    return Response(status_code=204)
