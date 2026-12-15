# Lufus Helpdesk — Regras Permanentes (Economia de Contexto)

- **Identidade Visual:** NUNCA alterar cores, fundos ou gradientes de `src/styles/theme.css`, `src/styles/eclipse.css` e `EclipseCanvas.jsx`.
- **Tipografia Oficial (3 fontes):** `Bebas Neue` (apenas na palavra `LUFUS`), `Plus Jakarta Sans` (toda a interface: títulos, KPIs em `#1E1A22` `tabular-nums`, corpo, inputs, botões peso 600, rótulos, badges e e-mails), `Red Hat Mono` (exclusivamente datas, horários/durações de SLA e códigos `DM-`/`TK-` peso 600). Sem `letter-spacing`/`word-spacing` extra. Escala em `docs/ARQUITETURA_SITEMAP_V1_1.md`.
- **Nomenclatura Obrigatória:** Menu `Visão Geral` (nunca "Dashboard"), `Triagem` / `Central` conforme alocação, `Serviços realizados` (nunca "Checklist"), `Não alocado`, `Sem responsável`, status de Demanda (`Pendente`, `Em atendimento`, `Para retomada`, `Em validação`, `Em revisão`, `Validada`). Não alterar enums internos de `src/mocks/domain/*`.
- **Economia de Tokens:** Ao consultar `referencias-ui/stitch-v2/**/code.html`, NUNCA leia o arquivo inteiro; extraia apenas `<main>` ou estrutura de layout via busca/seleção. Não exiba diffs longos no relatório final.
- **Arquitetura de Navegação:** Hierarquia de menus e rotas (PA-12) em `docs/ARQUITETURA_SITEMAP_V1_1.md`; mantê-lo atualizado ao mudar `paths.js`, `navigation.js` ou `access.js`.
