# Lufus Helpdesk — Como configurar e rodar o projeto

Guia rápido para colocar o projeto no ar na máquina local (Windows).
Versão de 09/12/2026, escrita a partir da branch `casa` (commit `2174cf3`).

Detalhes completos ficam nos documentos de cada parte:
`frontend/README.md`, `frontend/README-INTEGRACAO-JWT.md` e `backend/README.md`.

---

## 1. Visão geral

| Parte | O que é | Endereço local |
|---|---|---|
| **Frontend** | React + Vite | http://localhost:5173 |
| **FastAPI** | Autenticação (login, sessão, JWT) | http://localhost:8000 (Swagger em `/docs`) |
| **PostgREST** | API de dados do banco, protegida por JWT | http://localhost:3001 no computador (porta 3000 dentro do container) |
| **PostgreSQL** | Banco de dados (schema `lufus`) | localhost:5432 |
| **E-mail de teste** | Recebimento de e-mails (em desenvolvimento) | SMTP 1025 · API 8025 |

Há **duas formas** de rodar:

- **A. Só o frontend, em modo demonstração** — não precisa de banco nem backend.
  Todas as telas funcionam com dados simulados. Ideal para ver e testar a interface.
- **B. Projeto completo** — banco + FastAPI + PostgREST + frontend, com login real.

---

## 2. Pré-requisitos

| Ferramenta | Versão | Usada em |
|---|---|---|
| Node.js | 20.19+ ou 22.12+ (testado com Node 26) | Frontend |
| npm | 10+ | Frontend |
| Python | 3 (o ambiente do projeto usou 3.15) | FastAPI e scripts de e-mail |
| PostgreSQL | com o banco que contém o schema `lufus` | Forma B |
| Docker Desktop | qualquer versão recente | PostgREST (forma B) |
| DBeaver (ou outro cliente SQL) | — | Executar o script SQL (forma B) |

---

## 3. Forma A — Só o frontend (modo demonstração)

```powershell
cd frontend
npm install
npm run dev
```

1. Abra http://localhost:5173.
2. A tela de login usa **autenticação real** por padrão. Sem backend, o login não funciona —
   use o modo demonstração:
3. Clique no botão **DEV** (canto inferior esquerdo) → **Modo demonstração (sem JWT)**.
4. No mesmo painel DEV, escolha um **Usuário simulado** (Administrador, Gerente, Supervisor,
   Atendente Técnico, Atendente de Triagem ou Usuário não alocado).

Observações:

- O botão DEV só existe em `npm run dev` (não aparece no build de produção).
- No painel DEV também é possível simular sessão expirada e **restaurar os dados simulados**.
- Os dados simulados ficam na aba do navegador; fechar a aba descarta as alterações.
- Para voltar ao login real: DEV → **Voltar à autenticação real**.

---

## 4. Forma B — Projeto completo

### 4.1 Banco de dados

No DBeaver, conectado ao banco que contém o schema `lufus`, execute **somente**:

```
backend/infra/01_autenticacao.sql
```

> ⚠️ **Não execute** os dumps (`dump-*.sql`) nem o `lufus_helpdesk_demo.sql` sobre um banco
> existente. Os dumps podem conter dados privados e devem permanecer locais.

Depois, confira se existe o perfil usado no cadastro:

```sql
SELECT id_operacao, id_perfil_acesso, nome, ativo
FROM lufus.perfil_acesso WHERE nome = 'Não Atribuído';
```

Se a role `authenticator` acabou de ser criada, defina uma senha forte para ela:

```sql
ALTER ROLE authenticator PASSWORD 'SUA_SENHA_FORTE';
```

### 4.2 FastAPI (autenticação)

```powershell
cd backend
Copy-Item .env.example .env
python -c "import secrets; print(secrets.token_hex(32))"
```

Edite o `backend/.env`:

| Variável | O que colocar |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Dados reais do seu banco |
| `JWT_SECRET` | O segredo gerado pelo comando acima |
| `CADASTRO_OPERACAO_ID` | ID da operação correta (consulta do item 4.1) |
| `CORS_ORIGINS` | Manter `http://localhost:5173,http://127.0.0.1:5173` |

> Se você já tem um `.env` válido, **preserve-o** e só acrescente as variáveis que faltarem.

Instale e rode:

```powershell
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

Teste: http://localhost:8000/docs (Swagger) e http://localhost:8000/saude.

### 4.3 PostgREST (Docker Desktop)

Configure o container do PostgREST com estas variáveis:

| Variável | Valor |
|---|---|
| `PGRST_DB_URI` | URI do banco com o usuário `authenticator` (se o PostgreSQL roda no Windows, use o host `host.docker.internal`) |
| `PGRST_DB_SCHEMAS` | `lufus` |
| `PGRST_DB_ANON_ROLE` | `web_anon` |
| `PGRST_JWT_SECRET` | **o mesmo** valor de `JWT_SECRET` do FastAPI |
| `PGRST_JWT_ROLE_CLAIM_KEY` | `.role` |
| `PGRST_DB_PRE_REQUEST` | `lufus.verificar_sessao_jwt` |
| `PGRST_SERVER_PORT` | `3000` |

**Porta:** o frontend procura o PostgREST em **http://localhost:3001**. Mapeie a porta
`3001` do computador para a `3000` do container — ou, se preferir manter `3000:3000`,
ajuste `VITE_POSTGREST_URL` no frontend (item 4.4).

> O `backend/compose.yaml` sobe um PostgreSQL **e** um PostgREST. Não use o compose completo
> se você já tem um PostgreSQL na porta 5432.

### 4.4 Frontend

```powershell
cd frontend
npm install
npm run dev
```

Abra http://localhost:5173/login e entre com uma conta real do banco.

O frontend funciona com os valores padrão abaixo. Só crie um arquivo `frontend/.env.local`
se precisar mudar algum deles (o arquivo não vai para o Git):

```ini
VITE_AUTH_URL=http://localhost:8000
VITE_POSTGREST_URL=http://localhost:3001
VITE_API_MOCK=true
```

> Não coloque senhas nem o segredo JWT em variáveis `VITE_` — elas ficam visíveis no navegador.

**Importante — o que é real e o que é simulado hoje:**

- **Real:** login, sessão, logout, alteração de senha, Meu Perfil e o teste de conexão com o PostgREST.
- **Simulado:** os módulos de negócio (Triagem, Demandas, Gerenciamento, Administração) ainda
  usam dados simulados e não gravam no PostgreSQL. Mantenha `VITE_API_MOCK=true`.
- Uma conta real só acessa esses módulos se coincidir com uma conta da demonstração
  (mesmo username, perfil e função). Caso contrário, vê apenas a Visão Geral e o Meu Perfil.

---

## 5. Testes e verificações

**Frontend** (na pasta `frontend`):

```powershell
npm test               # testes automatizados (Vitest)
npm run lint           # ESLint
npm run format:check   # formatação (Prettier)
npm run build          # build de produção em dist/
```

**Backend** (na pasta `backend`):

```powershell
python -m unittest discover -s tests -v
```

---

## 6. E-mail (em desenvolvimento)

A pasta `email/` tem scripts iniciais de recebimento de e-mails. Eles usam um servidor de
e-mail de teste local com **SMTP na porta 1025** e **API na porta 8025**
(o formato da API é o do Mailpit).

```powershell
python -m pip install requests
cd email
python enviar_teste.py    # envia um e-mail de teste
python teste_email.py     # lista os e-mails recebidos
```

---

## 7. Problemas comuns

| Sintoma | O que verificar |
|---|---|
| "Modo simulado: utilize o seletor DEV…" ao entrar | Você está no modo demonstração. Use o seletor DEV ou **Voltar à autenticação real**. |
| Login real não funciona | FastAPI rodando na porta 8000? `.env` com os dados corretos do banco? |
| Erro de CORS no navegador | `CORS_ORIGINS` do FastAPI deve incluir `http://localhost:5173`. |
| HTTP 401 no PostgREST | `JWT_SECRET` e `PGRST_JWT_SECRET` iguais? Sessão expirada (30 min)? Faça login de novo. |
| HTTP 403 / erro 42501 | Permissões (GRANTs) no banco. Não remova a função `verificar_sessao_jwt` para contornar. |
| Indicador do PostgREST com erro de rede | Container rodando? Porta mapeada para 3001 (ou `VITE_POSTGREST_URL` ajustado)? |
| Porta 5173 ocupada | Outro `npm run dev` aberto. Feche-o ou use a porta indicada pelo Vite. |
| Conta real só vê Visão Geral e Meu Perfil | Comportamento esperado: os módulos de negócio ainda são simulados (item 4.4). |

---

## 8. Cuidados

- **Nunca** faça commit de arquivos `.env` (eles contêm senhas e o segredo JWT).
- Não execute os dumps do banco sobre um banco existente.
- Esta configuração é para estudo/desenvolvimento: o PostgREST **não tem autorização granular
  por perfil (RLS)**. Não publique em produção assim.
