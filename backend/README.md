> **V3:** para atualizar a integração Mailpit e a Triagem, siga [LEIA-PRIMEIRO.md](LEIA-PRIMEIRO.md). A configuração original abaixo permanece como referência.

> Atualização Mailpit: veja [LEIA-PRIMEIRO.md](LEIA-PRIMEIRO.md) antes de seguir a documentação histórica abaixo.

# Lufus Helpdesk — autenticação JWT

FastAPI (8000), PostgREST (3000), PostgreSQL (5432). As rotas `/saude` e `/saude/db` foram preservadas. O cadastro usa a tabela existente `lufus.usuario`, sem criar outra tabela de usuários.

## 1. Banco existente

No DBeaver, conectado ao banco que contém o schema `lufus`, execute **somente** `infra/01_autenticacao.sql` como administrador/proprietário. Não execute os dumps ou o script de demonstração sobre o banco existente. A migração cria a tabela privada de sessões, uma função de validação e as roles; revoga os antigos privilégios anônimos no schema `lufus`.

Confira o perfil de cadastro:

```sql
SELECT id_operacao, id_perfil_acesso, nome, ativo FROM lufus.perfil_acesso WHERE nome = 'Não Atribuído';
```

Configure `CADASTRO_OPERACAO_ID` com o ID da operação correta. O cadastro não aceita role, perfil ou operação enviados pelo cliente. Se o perfil não existir, cadastre-o administrativamente antes de usar o endpoint. Se `authenticator` acabou de ser criado, defina uma senha forte para ele (`ALTER ROLE authenticator PASSWORD 'SUA_SENHA';`) e configure o PostgREST com ela. Não use `postgres` como usuário de conexão do PostgREST.

## 2. FastAPI (PowerShell)

```powershell
Copy-Item .env.example .env
python -c "import secrets; print(secrets.token_hex(32))"
```

Edite `.env` com o nome e credenciais reais do banco e cole o segredo gerado em `JWT_SECRET`. Use o mesmo segredo no PostgREST, sem aspas extras ou espaços. Se já tiver um `.env` válido, preserve suas configurações e acrescente as novas variáveis. Não compartilhe o segredo com o frontend.

```powershell
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

Swagger: http://localhost:8000/docs

## 3. PostgREST existente (Docker Desktop)

Preserve a conexão existente com o banco. Se PostgreSQL está no Windows, o host na URI do container é `host.docker.internal`; se está em outro container na mesma rede, use o nome do serviço. O usuário da URI deve ser `authenticator`.

Configure as variáveis do container (recrie apenas o PostgREST se necessário, mantendo o banco):

| Variável | Valor |
|---|---|
| PGRST_DB_URI | URI existente com usuário authenticator |
| PGRST_DB_SCHEMAS | lufus |
| PGRST_DB_ANON_ROLE | web_anon |
| PGRST_JWT_SECRET | mesmo valor de JWT_SECRET no FastAPI |
| PGRST_JWT_ROLE_CLAIM_KEY | .role |
| PGRST_DB_PRE_REQUEST | lufus.verificar_sessao_jwt |
| PGRST_SERVER_PORT | 3000 |

Mapeie a porta 3000 do host para 3000 do container. O compose incluído também foi atualizado, mas não inicie outro PostgreSQL se já existe um na porta 5432. O compose completo pressupõe banco inicializado com o schema e a migração aplicados.

## 4. Endpoints

| Método | Rota | Corpo |
|---|---|---|
| POST | /auth/register | nome_completo, username, email, senha |
| POST | /auth/login | login (username ou email), senha |
| GET | /auth/me | Bearer token |
| POST | /auth/logout | Bearer token |
| POST | /auth/alterar-senha | Bearer token, senha_atual, nova_senha |

Aliases: `/auth/cadastro` e `/auth/perfil`. Cadastro retorna usuário (201); login retorna `access_token`, `token_type`, `expires_in`, `role` e `usuario`. Logout e alteração de senha retornam 204. Após alterar senha, faça login novamente. Não há refresh token; após 30 minutos, faça login novamente. Senhas novas usam Argon2id; hashes existentes bcrypt e Argon2 são aceitos. Outros formatos devem ser migrados/resetados administrativamente.

Cadastro:
```json
{"nome_completo":"Maria Silva","username":"maria","email":"maria@example.com","senha":"SenhaForte123!"}
```
Login:
```json
{"login":"maria","senha":"SenhaForte123!"}
```
No Swagger, use Authorize e cole somente o access_token. No frontend:
```js
const resposta = await fetch('http://localhost:8000/auth/login', {
  method: 'POST', headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({login: 'maria', senha: 'SenhaForte123!'})
});
if (!resposta.ok) throw new Error('Login inválido');
const {access_token} = await resposta.json();
const r = await fetch('http://localhost:3000/ticket?select=*', {
  headers: {Authorization: `Bearer ${access_token}`}
});
if (!r.ok) throw new Error(await r.text());
console.log(await r.json());
```

O JWT contém `sub`, `role: web_authenticated`, `iat`, `exp` e `jti`. A função pre-request valida a sessão no banco, de modo que logout revoga o token também no PostgREST. A consulta direta de usuários deve usar `?select=id_usuario,nome_completo,username,avatar` (sem `select=*`); senhas e e-mails não são acessíveis via essa role.

## 5. Limites e permissões

A role PostgreSQL é diferente do perfil funcional do helpdesk. Para o ambiente didático, a migração libera leitura de catálogos e CRUD de tickets, demandas, assentamentos, mensagens e atribuições a todos os autenticados. **Não implementa RLS, isolamento por operação ou autorização granular por perfil; não publique em produção assim.** Não libera alterações de contas, perfis ou permissões pelo PostgREST. Outros CRUDs precisam de grants explícitos e regras de autorização. A flag de alteração obrigatória é retornada, mas não impõe bloqueio automático. Use HTTPS, rate limiting e uma conta de banco dedicada ao FastAPI antes de produção. Revogação impede novas requisições, não interrompe operações já em andamento.

Testes locais: `python -m unittest discover -s tests -v`. Para validação integrada, faça cadastro, login, GET /auth/me, GET /ticket no PostgREST com token, logout e repita as duas consultas (devem falhar com 401). Sem token, o CRUD também deve falhar. Os dumps originais foram preservados; podem conter dados privados e devem permanecer locais.
