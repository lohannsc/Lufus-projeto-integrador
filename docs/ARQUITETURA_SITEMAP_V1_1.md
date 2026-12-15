# Lufus Helpdesk — Arquitetura do Sitemap v1.1 (PA-12)

Hierarquia oficial do menu lateral e das rotas do frontend. Fonte no código:
`frontend/src/app/paths.js`, `frontend/src/app/navigation.js`,
`frontend/src/app/router.jsx` e a regra de acesso `canAccessArea` em
`frontend/src/app/access.js`.

## Matriz de acesso (PA-12)

Fonte única: `AREAS_POR_PAPEL` em `frontend/src/app/access.js`, lida pelo menu
e pelos guards. Áreas sem permissão são omitidas do menu, sem cadeado, e a URL
direta leva a `/acesso-negado`.

| Papel | Visão Geral | Triagem | Atendimento | Consulta | Gerenciamento | Administração |
| --- | :-: | :-: | :-: | :-: | :-: | :-: |
| Administrador | ✓ | | | | | ✓ |
| Gerente | ✓ | ✓ (contingência) | ✓ | ✓ | ✓ | |
| Supervisor | ✓ | | ✓ | ✓ | ✓ (no seu escopo) | |
| Atendente de Triagem | ✓ | ✓ | ✓ (Minha Fila e Fila da equipe, sem assumir) | ✓ | | |
| Atendente Técnico | ✓ | | ✓ | ✓ | | |
| Usuário não alocado | ✓ | | | | | |

- Wiki, Ajuda e as páginas da conta ficam disponíveis a todos.
- O perfil Administrador prevalece sobre qualquer função operacional; em
  seguida, o perfil Gerente. Nos demais casos vale a função operacional.
- Supervisor e Atendente Técnico abrem os detalhes do Ticket em
  `/consulta/tickets/:id` (mesma página, somente leitura).

## 1. Navegação (topo do menu lateral)

| Item | Rota | Conteúdo |
| --- | --- | --- |
| **Visão Geral** | `/` | Painel por perfil, com saudação "Oi, {nome}". Nunca chamar de "Dashboard". |
| **Triagem** | `/triagem` | Triagem e Monitoramento (`/triagem`), Minha Fila de Tickets (`/triagem/minha-fila`), Validação de Demandas (`/triagem/validacao`), Fila Vencida (`/triagem/vencida`), Finalização (`/triagem/finalizacao`: tickets com todas as demandas Validadas, com `Encerrar ticket`). Detalhes do Ticket: `/triagem/tickets/:id`. |
| **Atendimento** | `/demandas` | Minha Fila de Demandas (`/demandas`) e Fila da equipe (`/demandas/equipe`), para o Supervisor e todos os atendentes; o Gerente vê só a Fila da equipe. Nos cards, um clique seleciona e o duplo clique abre o modal de detalhes. Detalhes da Demanda: `/demandas/:id`. |
| **Consulta** | `/consulta` | Abas Tickets, Demandas, Departamentos e Equipes (`?aba=tickets`, `demandas`, `departamentos`, `equipes`). Somente leitura. |

### Consulta (`/consulta`)

- **Layout:** as 4 abas usam a mesma grade de cards de 3 zonas (1, 2 ou 3 colunas).
- **Tickets:** busca, filtros de status (incluindo "Sem status") e
  prioridade. Cada card abre os detalhes do Ticket: `/triagem/tickets/:id` para
  quem tem a área Triagem, `/consulta/tickets/:id` para os demais.
- **Demandas:** busca e filtros de status, prioridade, departamento, equipe e
  situação do SLA. Cada card abre `/demandas/:id`. "+ Nova demanda" aparece só
  para Atendente de Triagem e Gerente (contingência). Não existe "+ Novo
  Ticket": os Tickets nascem apenas de e-mails recebidos (PA-3.1).
- **Departamentos:** cards de 3 zonas (cabeçalho, dados e rodapé) com a
  supervisão do departamento, as equipes vinculadas e as pessoas alocadas.
  Supervisor e Gerente veem o atalho "Gerenciar", que leva a
  `/gerenciamento/departamentos/:id`.
- **Equipes:** departamento, supervisor, limite simultâneo e membros. O card ou
  "Ver integrantes" abre o modal com a composição. Demandas ativas, SLA, carga
  por pessoa e "Abrir detalhes da equipe" (`/gerenciamento/equipes/:id`) só
  aparecem para a gestão, no próprio escopo.
- **Visibilidade:** todos com acesso à Consulta veem todos os Tickets e
  Demandas; só os filtros da tela reduzem a lista.
- **Acesso:** Gerente, Supervisor, Atendente de Triagem e Atendente Técnico.

## 2. Gestão (ancorada na base do menu lateral)

### Gerenciamento (`/gerenciamento`)

**Acesso:** Gerente e Supervisor (no seu escopo: Alocação, Departamentos,
Equipes, Limites e Relatórios). Fica **oculto** para os demais: a URL leva a "Acesso negado". A entrada padrão é Alocação de Usuários.

| Grupo | Página | Rota |
| --- | --- | --- |
| Estrutura e alocação | Alocação de Usuários | `/gerenciamento/alocacoes` |
| | Departamentos | `/gerenciamento/departamentos` e `/gerenciamento/departamentos/:id` |
| | Equipes | `/gerenciamento/equipes` e `/gerenciamento/equipes/:id` |
| Configurações gerenciais | Configurações de SLA | `/gerenciamento/configuracoes/sla` |
| | Calendário Operacional | `/gerenciamento/configuracoes/calendario` |
| | Limite de Demandas por Equipe | `/gerenciamento/configuracoes/limites` |
| | Classificação de Demandas (4 níveis em pílulas: Categorias, Subcategorias, Tipos de Serviço, Serviços) | `/gerenciamento/configuracoes/classificacao/{categorias,subcategorias,tipos-servico,servicos}` |
| | Catálogo de Serviços (Grupos de Serviços, Serviços, Pendentes de classificação) | `/gerenciamento/configuracoes/catalogo` |
| Relatórios (Gerente e Supervisor) | Relatórios operacionais | `/gerenciamento/relatorios` |

O SLA e o Calendário são duas telas da mesma configuração versionada
(`PUT /configuracoes/sla`). Só o Gerente edita; os demais perfis consultam.

As rotas anteriores (`/gerenciamento/consulta/*` e
`/gerenciamento/operacional/*`, entre outras) redirecionam para as novas, para
que links salvos continuem funcionando.

### Administração (`/administracao`)

**Acesso:** somente o perfil Administrador. Uma linha de abas:
Início (indicadores), Operação e Sistema. As páginas da aba aberta ficam no
`Menu rápido`, acima do card principal.

**Operação**

| Página | Rota | Conteúdo |
| --- | --- | --- |
| Usuários | `/administracao/usuarios`, `/:id` | Contas; detalhes com as abas Dados do Usuário, Histórico e Acessos (`?aba=`) |
| Departamentos | `/administracao/departamentos`, `/:id` | Cadastro estrutural |
| Equipes | `/administracao/equipes`, `/:id` | Cadastro estrutural |

**Sistema**

| Página | Rota | Conteúdo |
| --- | --- | --- |
| Perfis de Acesso | `/administracao/perfis` | Lista e matriz de permissões (`?perfil=ID`) |
| Status de Atendimento | `/administracao/status` | Status de Demanda e status de Ticket (leitura) |
| Auditoria e Registros | `/administracao/auditoria` | Pílulas `?aba=acessos`, `alteracoes` e `operacional` |

Regras da área:

- **Sem exclusão:** há apenas inativação e reativação.
- **Protegidos:** Central de Triagem e suas equipes Triagem, Validação e
  Vencimento; perfis Administrador, Gerente e Atendente de Triagem; os 6 status
  nativos de Demanda e os 2 automáticos (Cancelado e Vencida).
- **Dependências:** a inativação é recusada enquanto houver vínculos ativos, e
  a mensagem lista quais são.
- **Alocação:** função operacional e supervisão são definidas no Gerenciamento.
- **Matriz de permissões:** é um registro administrativo. O acesso às áreas
  continua decidido por `access.js`.
- **Registros de acesso:** ainda não existem; dependem da autenticação real.

A rota antiga `/administracao/perfis/:id/permissoes` redireciona para o perfil
na tela unificada.

## 3. Regras permanentes

- Wiki e Ajuda ficam no rodapé, fora do menu lateral.
- A barra superior mostra o nome da página e o subtítulo (H1). Com 2 níveis ou
  mais, mostra a trilha (`Administração › Usuários`, `Consulta › TK-2493`).
- Na Visão Geral, a barra mostra a saudação `Oi, {Nome}` com a função e o resumo
  abaixo, sem trilha.
- Nos detalhes e na Fila da equipe, a barra mostra só a trilha; o título abre o
  conteúdo. O título nunca aparece duas vezes.
- Use sempre a nomenclatura do `CLAUDE.md`: Visão Geral, Triagem/Central,
  Serviços realizados, Não alocado, Sem responsável e os status de Demanda.
- Admin e Gerente não têm "Meu desempenho", e não há ranking entre colegas.

## 4. Tipografia oficial

Fonte no código: variáveis `--type-*` em `frontend/src/styles/theme.css`;
exemplos em `/dev/design-system`.

| Uso | Família | Tamanho | Peso | Linha / letras |
| --- | --- | --- | --- | --- |
| Marca `LUFUS HELPDESK`: login e telas Eclipse (caixa alta) | Bebas Neue | 26px (37,6px no painel do login) | 400 | 1.0 / 0.05em |
| Marca na barra lateral: `Lufus` sobre `Helpdesk` | Mulish / Radio Canada Big | 17px / 13px | 600 / 500 | 23px / 17px |
| H1: título de tela e modal | Mulish | 22px (28px no login e nas telas de sistema) | 700 | 28px / -0.2px |
| Subtítulo da página (`#4A454E`) | Radio Canada Big | 15px | 400 | 21px |
| H2: card, seção e cabeçalho de detalhe | Mulish | 19px | 600 | 25px / -0.1px |
| H3: subtítulo de grupo | Mulish | 17px (15px em itens de lista) | 600 | 23px (21px) |
| KPI | Mulish | 28px (20px secundário) | 700 | `tabular-nums` |
| Corpo e inputs | Radio Canada Big | 15px | 400 | 21px |
| Apoio: células de tabela e descrições | Radio Canada Big | 13.5px | 400 | 19px |
| Botões, abas e links | Radio Canada Big | 13px a 14px | 600 | 1.0 nos botões, espaço de 8px até o ícone |
| Rótulos e badges | Radio Canada Big | 12px | 500/600 | 16px / 0.15px |
| Dados técnicos | Red Hat Mono | 12.5px | 500/600 | 17px |

Famílias e escala vêm de `references/html/login_eclipse_split/code.html`.
Red Hat Mono é exclusiva de datas, horários/durações de SLA e códigos
`TK-`/`DM-`. Contagens, percentuais, e-mails e nomes de usuário usam Mulish
ou Radio Canada Big. Os tamanhos valem antes do zoom de 0.85 da área de trabalho.

## 5. Superfícies e abas

- **Janela clara:** superfície única `#FAF8FB`, raio 22px, para cabeçalho,
  conteúdo e rodapé, separados só por linhas de 1px `#EAE4EE`. Sem faixa nem
  moldura bege.
- **Rolagem:** barra de 6px junto à borda direita (`.janela-clara` em `base.css`).
- **Cards:** `#FFFFFF`, raio 16px, borda `#EAE4EE` e sombra sutil. Listas e
  filtros ficam sempre dentro de um card.
- **Coluna lateral:** Atendimento e Detalhes usam a mesma grade (`GRADE_LATERAL`,
  30,5% à direita); os cards de cima e de baixo ficam alinhados.
- **Metadados:** rótulo `#7A7382` peso 500 e valor `#1E1A22` peso 600. A
  descrição fica na mesma linha do rótulo.
- **Abas:** componente `Tabs`, com divisória `#EAE4EE`, ícone de 16px, rótulo e
  contador. Ativa: `#9C2800`, peso 600, sublinhado de 2px. Inativa: `#4A454E`,
  peso 500.
- **Navegação por níveis:** 1º nível em uma única linha de abas sublinhadas (nunca
  duas empilhadas); 2º nível no `Menu rápido` (`MenuRapido`), acima do card
  principal, com a página atual em destaque; 3º nível em pílulas.
- **Botões (`Button`):** `md` 40px / padding 18px (cabeçalhos, cards e modais),
  `sm` 34px / 14px (tabelas, filtros e `Enviar`), `lg` 46px / 24px (login). Peso 600.
- **Badges (`PILULA` em `tones.js`):** 24px, padding 3px 11px, texto 12px peso
  600; `Red Hat Mono` só em códigos, datas e SLA.
- **Modais (`Modal`):** centralizados, fundo translúcido, raio 16px e padding 28px
  (20px em telas estreitas). Só a largura varia: `conta` 520px, `alocacao` 540px,
  `detalhe` 780px. Ações no `ModalRodape`, com filete acima, à direita.
- **Pílulas (`FilterChips`):** filtros de lista e 3º nível de navegação.
