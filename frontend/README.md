> Atualização Mailpit: veja [LEIA-PRIMEIRO.md](LEIA-PRIMEIRO.md) antes de seguir a documentação histórica abaixo.

> **Atualização JWT:** veja [README-INTEGRACAO-JWT.md](README-INTEGRACAO-JWT.md) para a configuração atual. As notas abaixo documentam a versão original.

# Lufus Helpdesk — Frontend

Interface web do Lufus Helpdesk. Nesta fase, a aplicação funciona apenas com dados simulados (MSW), sem integração com o backend. A integração com a API real é uma etapa posterior (Etapa 12) e ainda não foi iniciada.

## Requisitos

- Node.js 20.19+ ou 22.12+ (testado com Node 26)
- npm 10+

## Instalação e execução

```bash
cd frontend
npm install
npm run dev
```

A aplicação fica disponível em `http://localhost:5173`.

## Scripts

| Script                 | Finalidade                                |
| ---------------------- | ----------------------------------------- |
| `npm run dev`          | Servidor de desenvolvimento               |
| `npm run build`        | Build de produção em `dist/`              |
| `npm run preview`      | Visualiza o build de produção             |
| `npm run lint`         | Verificação com ESLint                    |
| `npm run format`       | Formata os arquivos com Prettier          |
| `npm run format:check` | Verifica a formatação sem alterar arquivo |
| `npm test`             | Testes automatizados (Vitest)             |
| `npm run test:watch`   | Testes em modo de observação              |

## Tecnologias

- React + Vite (JavaScript, sem TypeScript)
- Tailwind CSS v4 (plugin `@tailwindcss/vite`) e `@tailwindcss/forms` (estilo base de campos, como nos protótipos)
- Fontes Google (Mulish, Radio Canada Big, Red Hat Mono, Bebas Neue) e Material Symbols Outlined, carregadas pelo `index.html`
- React Router (rotas e layouts aninhados)
- MSW 3 (API simulada no navegador e nos testes) e TanStack Query (estado compartilhado dos dados da API)
- Vitest, jsdom e Testing Library (testes automatizados)
- ESLint e Prettier (com ordenação de classes Tailwind)

Não há biblioteca de formulários: os formulários usam estado do React e os componentes de `components/ui/`.

## Estrutura

```
frontend/
├─ docs/
│  ├─ incompatibilidades-modelagem.md   diferenças entre as regras de negócio e o banco atual
│  └─ documentacao-ui-lufus-helpdesk.pdf documento de interface (estado até a Etapa 6)
├─ src/
│  ├─ main.jsx                          inicia a API simulada (MSW) e monta a aplicação
│  ├─ App.jsx                           providers (cache de dados, sessão, notificações) e roteador
│  ├─ app/
│  │  ├─ router.jsx                     definição das rotas
│  │  ├─ paths.js                       caminhos (matriz de rastreabilidade da Etapa 0)
│  │  ├─ navigation.js                  itens do menu principal
│  │  ├─ access.js                      visão de navegação e acesso visual às áreas
│  │  ├─ queryClient.js                 configuração do cache compartilhado (TanStack Query)
│  │  ├─ session/                       sessão simulada integrada à API (sem autenticação real)
│  │  ├─ guards/                        exigência de sessão e de acesso à área
│  │  └─ dev/DevToolbar.jsx             ferramenta de demonstração (somente desenvolvimento)
│  ├─ services/                         acesso à API, desacoplado dos mocks
│  │  ├─ http.js                        cliente HTTP (base da API, sessão, erros)
│  │  ├─ sessao.js, organizacao.js, catalogo.js, tickets.js, demandas.js, configuracoes.js
│  │  └─ queries/                       hooks de consulta e alteração (cache compartilhado)
│  ├─ mocks/                            API simulada — o "servidor" da demonstração
│  │  ├─ data/                          tabelas de referência, estrutura, usuários, catálogo e configurações
│  │  ├─ domain/                        regras de negócio das operações e representações da API
│  │  ├─ handlers/                      rotas do MSW por domínio
│  │  ├─ seed.js                        carga inicial (Tickets e Demandas gerados pelas próprias operações)
│  │  ├─ db.js                          banco em memória e persistência na aba
│  │  └─ browser.js / node.js           MSW no navegador / nos testes
│  ├─ test/                             configuração e dados fixos dos testes
│  ├─ assets/brand/logo.png             cópia do logo de references/logo
│  ├─ lib/                              junção de classes, cálculo de SLA em horas úteis e preparo da foto de perfil
│  ├─ styles/
│  │  ├─ index.css                      entrada: Tailwind, plugin de formulários e camadas abaixo
│  │  ├─ theme.css                      tokens (@theme): cores, tipografia, espaçamento, raios, sombras, movimento
│  │  ├─ base.css                       estilos globais e Material Symbols
│  │  └─ eclipse.css                    utilitários da identidade Eclipse (superfícies, gradientes, escala 85%)
│  ├─ components/
│  │  ├─ ui/                            componentes reutilizáveis (botões, campos, badges, cards, tabela, abas, modal...)
│  │  ├─ brand/                         logo e ícones próprios da navegação
│  │  ├─ navigation/                    item da barra lateral e identificação do usuário
│  │  └─ layout/                        AppShell, barra lateral, cabeçalho e fundo Eclipse
│  └─ features/
│     ├─ auth/                          telas 1 a 4 (login, recuperação, redefinição, primeiro acesso) — somente interface
│     ├─ conta/                         telas 8 e 9 (Meu Perfil, alteração de senha)
│     ├─ sistema/                       telas 5, 6 e 7 (acesso negado, não encontrada, sessão expirada)
│     ├─ visao-geral/                   telas 10 a 16 (dashboards por função operacional) e cálculo dos indicadores
│     ├─ triagem/                       Triagem: fila geral, minha fila, validação e detalhes do Ticket
│     ├─ demandas/                      Demandas: minha fila, fila geral da equipe e detalhes da Demanda
│     ├─ gerenciamento/                 Gerenciamento: consultas, relatórios, estrutura operacional e configurações
│     ├─ administracao/                 Administração: usuários, estrutura, perfis, status e auditoria (consulta)
│     ├─ placeholder/                   página provisória de área (sem uso nas rotas atuais)
│     └─ design-system/                 catálogo (página de desenvolvimento) e suas seções
├─ public/mockServiceWorker.js         script do MSW (gerado por `npx msw init`)
├─ index.html
└─ vite.config.js                       alias "@" → src e configuração do Vitest
```

Cada módulo fica em `src/features/<módulo>/`, com `regras.js` (regras de exibição, sem componentes), `componentes.jsx` (peças compartilhadas do módulo), as páginas e os testes.

## Dados simulados e API

Não há backend nesta fase. Toda chamada a `/api` é respondida pelo MSW, no navegador (inclusive no build de produção) e nos testes. Nenhum dado sai do navegador: não há envio de e-mails, notificações ou integrações.

- **Camadas:** componentes → hooks de `services/queries` → serviços de `services/` → cliente HTTP → MSW → regras de `mocks/domain` → banco em memória. Os componentes não importam nada de `mocks/` (exceto a ferramenta DEV).
- **API real:** defina `VITE_API_MOCK=false` e `VITE_API_URL`. Os serviços e hooks não mudam; a sessão simulada (cabeçalho `X-Lufus-Usuario`) será trocada pelo mecanismo de autenticação quando ele for desenvolvido.
- **Persistência:** as alterações ficam no `sessionStorage` da aba (sobrevivem à troca de perfil e ao recarregar). Fechar a aba ou usar **Restaurar dados simulados** (botão DEV) volta à carga inicial.
- **Datas:** a carga inicial usa datas relativas ao momento em que é criada, então a situação do SLA de cada Demanda varia conforme o dia e o horário.
- **Campos:** nomes do banco quando o conceito é equivalente; conceitos novos ou diferentes estão registrados em `docs/incompatibilidades-modelagem.md`.

### Endpoints simulados

| Método e caminho                                                                                                      | Uso                                                                                             |
| --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `GET /sessao`, `PATCH /sessao/perfil`                                                                                 | Usuário da sessão; Meu Perfil (nome e foto)                                                     |
| `GET /usuarios`, `/usuarios/:id`, `/operacao`, `/departamentos[/:id]`, `/equipes[/:id]`                               | Usuários e estrutura organizacional                                                             |
| `GET /referencias`, `/catalogo`                                                                                       | Perfis, funções, status, prioridades; Categorias → Serviços                                     |
| `GET /tickets`, `/tickets/:id`                                                                                        | Consulta de Tickets (filtros: `status`, `responsavel`, `busca`)                                 |
| `POST /tickets/:id/demandas`, `/assentamentos`, `/encerrar`, `/cancelar`                                              | Criar e encaminhar Demanda; assentamento; encerrar; cancelar                                    |
| `GET /demandas`, `/demandas/:id`                                                                                      | Filas e detalhe (filtros: `status`, `equipe`, `departamento`, `ticket`, `responsavel`, `busca`) |
| `POST /demandas/:id/assumir`, `/retirar`, `/enviar-validacao`, `/validacao`, `/assentamentos`, `/servicos-executados` | Ciclo de atendimento e validação                                                                |
| `GET/PUT /configuracoes/sla`, `POST /configuracoes/sla/restaurar-padrao`                                              | SLA com versões e restauração do padrão                                                         |
| `GET /configuracoes/limites`, `PUT /configuracoes/limites/:idEquipe`                                                  | Limite de Demandas por Equipe e histórico                                                       |

Erros seguem o formato `{ codigo, mensagem }` com o status HTTP correspondente (401, 403, 404, 409, 422).

### Contas da demonstração

| Usuário                        | Perfil / função               | Vínculo                                     |
| ------------------------------ | ----------------------------- | ------------------------------------------- |
| Renata Almeida                 | Administrador                 | —                                           |
| Helena Oliveira                | Gerente                       | —                                           |
| Bruno Santos                   | Supervisor                    | Equipe Infraestrutura & Redes               |
| Carlos Menezes                 | Supervisor                    | Departamento Tecnologia da Informação       |
| Rafael Lima                    | Supervisor                    | Equipes ERP & Fiscal e Acessos e Permissões |
| Lucas Ferreira, Fernanda Alves | Atendente de Triagem          | Equipes Triagem e Validação                 |
| Camila Duarte                  | Atendente Técnico             | Infraestrutura & Redes (limite 5)           |
| Marina Costa                   | Atendente Técnico             | Suporte Interno (limite 4)                  |
| Paulo Henrique                 | Atendente Técnico             | ERP & Fiscal                                |
| Beatriz Costa                  | Atendente Técnico, sem função | Não Atribuído                               |
| Thiago Mendes                  | inativo                       | não acessa                                  |

## Rotas e navegação

| Rota                                                                                          | Conteúdo                                                                                 |
| --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `/login`                                                                                      | Tela 1 — Login (somente interface)                                                       |
| `/recuperar-senha`                                                                            | Tela 2 — Recuperação de senha (somente interface)                                        |
| `/redefinir-senha/:token`                                                                     | Tela 3 — Redefinição de senha (somente interface)                                        |
| `/primeiro-acesso/:token`                                                                     | Tela 4 — Primeiro acesso (somente interface)                                             |
| `/`                                                                                           | Telas 10 a 16 — Visão Geral conforme a função operacional                                |
| `/triagem`, `/triagem/minha-fila`, `/triagem/validacao`, `/triagem/tickets/:id`               | Triagem (Central de Triagem e Gerente)                                                   |
| `/demandas`, `/demandas/equipe`, `/demandas/:id`                                              | Demandas (atendentes técnicos, supervisores e Gerente)                                   |
| `/gerenciamento/consulta/*`, `/gerenciamento/operacional/*`, `/gerenciamento/configuracoes/*` | Gerenciamento; `/gerenciamento` → `/gerenciamento/consulta/tickets`                      |
| `/administracao/*`                                                                            | Administração (exclusiva do Administrador); `/administracao` → `/administracao/usuarios` |
| `/conta/perfil`                                                                               | Tela 8 — Meu Perfil (pelo chip do usuário)                                               |
| `/conta/senha`                                                                                | Tela 9 — Alteração de senha (pelo cartão Segurança de Meu Perfil)                        |
| `/acesso-negado`                                                                              | Tela 5                                                                                   |
| `/sessao-expirada`                                                                            | Tela 7, com retorno ao login                                                             |
| qualquer outra                                                                                | Tela 6 (não encontrada)                                                                  |
| `/dev/design-system`                                                                          | Catálogo — somente em desenvolvimento                                                    |

- Áreas bloqueadas aparecem com cadeado. Acessar a URL de uma área bloqueada leva ao Acesso negado.
- Sem autenticação implementada, a sessão simulada é iniciada pelo botão **DEV**.
- Em `npm run dev`, o botão **DEV** (canto inferior esquerdo) troca o usuário simulado, simula a expiração da sessão, restaura os dados simulados e abre o catálogo. Ele não existe no build de produção.

## Autenticação e conta (Etapa 5)

As telas de autenticação e conta foram construídas **somente como interface**. Autenticação, sessão real, armazenamento e validação de senhas, links de recuperação e de primeiro acesso não foram implementados: serão desenvolvidos durante o curso.

| Tela                          | O que funciona                                                                                                 | Ponto de integração                                  |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Login                         | Campos, mostrar/ocultar senha, "Lembrar de mim" (visual), aviso de campos vazios, link para a recuperação      | `submit` em `features/auth/LoginPage.jsx`            |
| Recuperação de senha          | Campo, aviso de usuário vazio, retorno ao login                                                                | `submit` em `features/auth/RecuperarSenhaPage.jsx`   |
| Redefinição e primeiro acesso | Campos, mostrar/ocultar, requisitos e barra de força (exibição), retorno ao login                              | `submit` em `features/auth/DefinirSenhaForm.jsx`     |
| Meu Perfil                    | Dados da conta (de `GET /sessao`), edição de nome e foto (`PATCH /sessao/perfil`), acesso à alteração de senha | Cartões de desempenho e histórico sem fonte de dados |
| Alteração de senha            | Campos, mostrar/ocultar, requisitos e política (exibição), Cancelar e breadcrumb                               | `submit` em `features/conta/AlterarSenhaPage.jsx`    |
| Sessão expirada               | Botão "Voltar para o login"                                                                                    | —                                                    |

Os indicadores de requisitos (`features/auth/PasswordRequirements.jsx`) não avaliam a senha: recebem o resultado por props (`checks` e `score`) e, sem ele, mostram todos os itens como pendentes.

## Visão Geral (Etapa 6)

O dashboard é escolhido pela **função operacional** do usuário (não pelo perfil de acesso; RN §8.1). Sem função, o usuário recebe a visão de Não Atribuído.

| Visão                                     | Escopo dos dados                           | Conteúdo                                                                                                       |
| ----------------------------------------- | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| Administrador (Renata)                    | Estrutura da organização                   | Contas, Departamentos, Equipes técnicas, perfis; contas por perfil; acesso rápido. Sem desempenho pessoal      |
| Gerente (Helena)                          | Todos os Departamentos                     | Tickets abertos, Demandas em andamento e em atraso, SLA global; distribuição por Departamento; atalhos         |
| Supervisor de Equipe (Bruno, Rafael)      | Equipes supervisionadas                    | Demandas da equipe, em atendimento, atenção de SLA, SLA da equipe; carga dos membros; requerem atenção         |
| Supervisor de Departamento (Carlos)       | Departamento e todas as suas Equipes       | Os mesmos indicadores do Departamento, mais a distribuição por Equipe                                          |
| Atendente de Triagem (Lucas, Fernanda)    | Central                                    | Tickets em análise, em acompanhamento, Demandas aguardando validação, encerrados em 7 dias; listas de trabalho |
| Atendente Técnico (Camila, Marina, Paulo) | Demandas próprias e fila da própria Equipe | Em atendimento (com o limite), aguardando validação, em revisão, SLA próprio; próximos prazos; fila da equipe  |
| Não Atribuído (Beatriz)                   | Própria conta                              | Aviso de função não atribuída, dados da conta e acesso a Meu Perfil                                            |

- Os indicadores são calculados no navegador (`features/visao-geral/indicadores.js`) a partir das consultas da Etapa 4: `/demandas`, `/tickets`, `/usuarios`, `/departamentos`, `/equipes`, `/configuracoes/limites` e `/referencias`. Nenhum serviço ou endpoint novo foi criado.
- **SLA no prazo**: percentual de Demandas do escopo (ativas e encerradas) que não venceram o prazo em horas úteis, conforme a situação de SLA calculada pela API.
- Um indicador sem fonte de dados mostra **"—" e "Sem dados disponíveis"**, nunca um valor estimado: desempenho pessoal do Gerente (aprovações no mês e SLA pessoal), tempo médio de triagem, aprovadas na 1ª vez e o SLA pessoal de quem não tem Demandas encerradas. A lista de registros recentes de auditoria do Administrador também fica vazia.
- As ações e os atalhos dos dashboards levam às telas específicas de Triagem, Demandas, Gerenciamento e Administração.

## Módulos operacionais (Etapas 7 a 10)

As telas usam apenas as consultas e operações da camada de dados simulada. Quando uma operação prevista nos protótipos não existe nessa camada, o botão aparece **desabilitado**, com a explicação "Operação ainda não disponível"; nenhuma operação ou dado é simulado na própria tela.

| Módulo        | Telas                                                                                                                       | O que funciona                                                                                             | Ainda não disponível                                                                                                              |
| ------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Triagem       | Triagem e Monitoramento, Minha Fila de Tickets, Validação de Demandas, Detalhes do Ticket                                   | Consultas e filtros; criar e encaminhar Demanda, assentamento, encerrar e cancelar Ticket; validar Demanda | Envio real de mensagens ao solicitante                                                                                            |
| Demandas      | Minha Fila, Fila Geral da Equipe, Detalhes da Demanda                                                                       | Assumir, retirar, enviar para validação, assentamentos e serviços executados                               | —                                                                                                                                 |
| Gerenciamento | Consultas (Tickets, Departamentos, Equipes), Relatórios, Alocação, Estrutura operacional, SLA, Limite de Demandas, Catálogo | Consultas e relatórios calculados no navegador; edição e restauração do SLA; limite de Demandas por Equipe | Alocação de usuários, cadastros do catálogo e da estrutura, exportação de relatórios                                              |
| Administração | Usuários, Departamentos, Equipes, Perfis de Acesso, Permissões, Status, Auditoria (com detalhes)                            | Consulta das contas, da estrutura, dos perfis e dos status                                                 | Criação, edição, inativação e reativação; redefinição de senha; matriz de permissões; auditoria e históricos (sem fonte de dados) |

O acesso às áreas segue `app/access.js`: áreas não permitidas aparecem com cadeado no menu e a URL direta leva ao Acesso negado.

## Design System

- Os tokens usam os mesmos nomes do `tailwind.config` dos protótipos (papéis do Material 3), então as classes das telas são portadas sem tradução (ex.: `bg-light-primary`, `text-title-lg`, `p-gutter-xl`).
- Não use cores ou medidas soltas nos componentes: prefira os tokens de `theme.css` e os tons de `components/ui/tones.js` e `statusTones.js`.
- O catálogo abre em `/dev/design-system` (somente em `npm run dev`). A opção "Escala da área de trabalho (85%)" reproduz o zoom aplicado às telas internas dos protótipos.

## Escopo e limitações

- Escopo exclusivamente frontend. O diretório `backend/`, o banco de dados e os scripts SQL não são alterados.
- As referências do Stitch ficam em `../references/` e não são misturadas aos assets de produção.
- O logo disponível tem fundo preto e não tem transparência; nos protótipos ele aparece sobre fundo claro. Aguarda-se um arquivo com fundo transparente.
- As fontes são carregadas do Google Fonts e exigem acesso à internet.
- Diferenças entre as regras de negócio e a modelagem atual do banco estão em `docs/incompatibilidades-modelagem.md`.
- Sem autenticação, o build de produção (`npm run preview`) não tem como iniciar uma sessão: a ferramenta DEV existe apenas em desenvolvimento.
- A integração com a API real (Etapa 12) ainda não foi feita: todos os dados vêm do MSW e as alterações valem apenas para a aba do navegador.
- O build exibe um aviso de pacote JavaScript acima de 500 kB (todas as rotas estão no pacote principal).
- Ao recarregar a página, o navegador pode registrar no console "Failed to update a ServiceWorker ... Not found". É uma condição de corrida do próprio MSW (o worker se desregistra quando a aba anterior fecha) e não afeta o funcionamento.
