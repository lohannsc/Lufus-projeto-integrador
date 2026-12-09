# Lufus Helpdesk — integração JWT

## Executar

1. Execute o script `infra/01_autenticacao.sql` do backend no banco `lohanne`.
2. Inicie a FastAPI em `http://localhost:8000` e mantenha o PostgREST em `http://localhost:3001` (porta interna 3000). Ambos devem usar o mesmo segredo JWT, mantido exclusivamente no backend e no container.
3. O `.env` do frontend já contém `VITE_AUTH_URL=http://localhost:8000`, `VITE_POSTGREST_URL=http://localhost:3001` e `VITE_API_MOCK=true`. Não coloque senhas ou segredos JWT no Vite.
4. Use uma versão do Node compatível com o `package-lock.json` original. Na pasta do frontend, execute `npm ci` (ou `npm install`) e `npm run dev`. Acesse `http://localhost:5173/login`.
5. Entre com uma conta existente. O cadastro público foi removido do frontend; a criação de contas deve ocorrer na administração interna. O endpoint de cadastro do backend não foi alterado nesta versão.

## Endpoints reais

- POST `/auth/register`: nome_completo, username, email, senha.
- POST `/auth/login`: login, senha. Guarda access_token até sua expiração; sessão da aba por padrão, localStorage se Lembrar de mim for escolhido. Não há refresh token.
- GET `/auth/me`: valida o token e recupera a identidade real.
- POST `/auth/logout`: revoga a sessão; se falhar, a aplicação limpa a sessão local e avisa.
- POST `/auth/alterar-senha`: senha_atual, nova_senha; força novo login.
- GET `http://localhost:3001/ticket?select=id_ticket&limit=1`: testa o JWT e a permissão de leitura. Uma lista vazia é sucesso. Erros HTTP, rede e CORS são exibidos. O indicador aparece nas páginas internas e há um teste manual no DEV.

## Ferramenta DEV

- Modo real (padrão): selecione uma sugestão ou digite um username/e-mail e informe a senha real. Depois de autenticar, o seletor tenta consultar as contas ativas pelo PostgREST (somente colunas públicas concedidas pelo SQL). A lista inicial de demonstração não cria contas nem garante que elas existem no banco real.
- Simular sessão expirada: encerra localmente e tenta revogar o JWT. Retomar exige senha novamente, sem guardar senhas.
- Restaurar dados simulados: restaura apenas o MSW da aba; não apaga o banco PostgreSQL.
- Catálogo Design System preservado.
- Modo demonstração explícito: preserva a troca de usuários fictícios sem senha e os módulos simulados. Não emite JWT e não acessa o PostgREST autenticado. Voltar à autenticação real encerra a demonstração. Disponível somente em desenvolvimento, com mocks ligados.

## Limites desta entrega

Os serviços operacionais originais (`/api/tickets`, `/api/demandas` etc.) ainda têm o contrato MSW, diferente das tabelas do PostgREST. Não foram migrados para CRUD real nesta etapa. No modo real, módulos fictícios ficam disponíveis apenas se a conta coincidir com ID, username, perfil e função da conta simulada; caso contrário, são bloqueados para evitar representar outra identidade. Contas novas podem entrar, ver seu perfil e testar o PostgREST. O modo demonstração conserva as funcionalidades originais. Os vínculos exibidos em módulos simulados não vêm do PostgreSQL. A edição de perfil, recuperação de senha por e-mail e ativação por link permanecem indisponíveis no modo real porque o backend entregue não possui esses endpoints. As permissões do backend continuam sendo a autoridade; os menus não substituem RLS ou regras do servidor.

CORS: permita `http://localhost:5173` na FastAPI e no PostgREST. Se houver HTTP 401, verifique o segredo, validade da sessão e configuração `.role`/`$.role` compatível com sua versão. Para HTTP 403/42501, revise GRANTs. Não remova a função de pré-requisição para contornar erros.

## Validação

Sintaxe JS/JSX verificada com parser TypeScript; contratos HTTP exercitados com fetch simulado. Não foi possível instalar todas as dependências a partir do cache local (ENOTCACHED) e o Node do ambiente é anterior ao mínimo de algumas dependências do projeto. Build, testes React/Vitest e integração com as instâncias locais do usuário não foram executados. Execute `npm run build`, `npm run test` e `npm run lint` em sua máquina.
