# Especificação de Implementação do Frontend — Lufus Helpdesk

LUFUS

# Especificação de   Implementação do Frontend

Lufus Helpdesk

Versão 1.1  |  04 de dezembro de 2026  
Projeto acadêmico • Programador Web — Senac

> FINALIDADE: Orientar o Claude Code na implementação do frontend: define escopo, fontes, limites, entregas e critérios de aceite. Não substitui o Documento de Regras de Negócio.

> REGRA CENTRAL: Desenvolva o frontend de forma incremental, entregando telas e fluxos funcionais. Siga as Regras de Negócio e os protótipos. Não invente decisões, mas também não paralise o projeto por dúvidas que não afetem a etapa atual.

## Controle e uso deste documento

| Campo | Descrição |
| --- | --- |
| Projeto | Lufus Helpdesk |
| Documento | Especificação de Implementação do Frontend |
| Versão / data | 1.1 / 04-12-2026 |
| Escopo | Frontend exclusivamente |
| Estado | Diretrizes atualizadas para desenvolvimento incremental |

### Como utilizar esta especificação

- Ler este documento integralmente antes de propor alterações.

- Ler integralmente Lufus_Regras_de_Negocio_Consolidadas_2026-12-04.md e consultar a documentação de requisitos disponível.

- Examinar os 47 HTMLs e suas capturas correspondentes do Stitch, relacionando cada par à tela correta.

- Não tratar o banco de dados como fonte de requisitos nem como limite funcional do frontend.

- Não transformar todas as pendências documentais em pré-requisitos para começar. Resolver uma dúvida quando ela afetar diretamente a tela ou o fluxo em desenvolvimento.
- Se a dúvida não impedir a implementação segura da etapa atual, registrar no documento de pendências e continuar com o trabalho que já estiver definido.
- Não presumir regras de negócio. Quando uma decisão for indispensável para concluir uma funcionalidade, interromper somente aquele ponto e apresentar uma pergunta objetiva.

## 1. Objetivo

Implementar o frontend do Lufus Helpdesk como aplicação web navegável, consistente e funcional, reproduzindo com alta fidelidade os protótipos aprovados no Stitch e respeitando as regras de negócio consolidadas. Nesta etapa, a aplicação deve operar com dados simulados (mocks), sem integração real com backend.

O resultado não deve ser uma coleção de telas estáticas: navegação, formulários, filtros, abas, modais, ações e fluxos previstos devem funcionar no escopo de uma demonstração frontend.

## 2. Escopo e limites

### 2.1 Incluído

- Criar a aplicação em frontend/ na raiz do repositório, separada do backend.

- Implementar as telas identificadas nos 47 protótipos, após inventário e mapeamento.

- Implementar navegação, layouts, componentes reutilizáveis e variações por perfil/função.

- Implementar interações com dados simulados, validações e estados de interface.

- Preparar camada de serviços desacoplada para futura API, sem integração real agora.

- Implementar responsividade e acessibilidade básica, preservando desktop como referência principal.

- Documentar instalação, execução, estrutura, mocks e limitações.

### 2.2 Fora do escopo e proibido

- Não alterar backend/, arquivos, dependências, rotas, configurações ou documentação técnica existente.

- Não alterar banco de dados, tabelas, relacionamentos, registros, seeds, scripts SQL, dumps, migrações, permissões ou configurações.

- Não executar containers, restauração de dump, migrações ou comandos que modifiquem o banco.

- Não implementar endpoints, autenticação real, envio real de e-mails, notificações reais ou integrações externas.

- Não criar, remover ou redefinir regras, perfis, status, permissões, fluxos ou funcionalidades sem autorização.

- Não apagar, renomear ou mover referências do Stitch ou documentos do projeto.

- Não fazer commit, push, merge, trocar de branch ou publicar sem solicitação explícita.

- Não sobrescrever arquivos existentes fora de frontend/ sem autorização expressa.

> PROTEÇÃO DO PROJETO: Trabalhar na branch casa. Antes de cada etapa, conferir branch e estado do Git. Se a branch não for casa ou houver alterações inesperadas, parar e avisar.

## 3. Hierarquia das fontes de referência

| Prioridade | Fonte | Uso / autoridade |
| --- | --- | --- |
| 1 | Esta Especificação | Define trabalho, limites, entregas e critérios de aceite do frontend. |
| 2 | Documento de Regras de Negócio consolidado | Fonte funcional principal: comportamentos, fluxos, permissões, restrições e pendências. |
| 3 | Levantamento de Requisitos e documentos aprovados | Define funcionalidades e requisitos, respeitando decisões mais recentes. |
| 4 | HTMLs exportados do Stitch | Referência de estrutura, conteúdo, hierarquia, componentes, classes e estilos. |
| 5 | Capturas de tela do Stitch | Referência visual principal para aparência final e comparação. |
| 6 | Logo e assets | Referência de identidade visual e recursos gráficos. |
| 7 | Banco de dados existente | Consulta técnica somente leitura; não define nem limita o escopo funcional. |

Os HTMLs e capturas representam os mesmos protótipos e devem ser analisados em conjunto. O HTML ajuda a compreender a estrutura; a captura representa a aparência pretendida.

### Diretriz sobre banco de dados e frontend

- **Referência funcional:** Documento de Regras de Negócio consolidado.
- **Referência técnica:** banco de dados atual, exclusivamente para consulta e compreensão da modelagem.
- O banco, os arquivos SQL e os dumps não serão alterados durante o desenvolvimento do frontend.
- Quando uma funcionalidade prevista nas Regras de Negócio ainda não possuir estrutura correspondente no banco, representá-la por dados simulados.
- Incompatibilidades entre as Regras de Negócio e a modelagem atual devem ser registradas para a futura fase de evolução do banco e integração com a API.
- Os mocks podem aproveitar nomes de campos do banco quando os conceitos forem equivalentes. Para conceitos novos ou diferentes, usar nomes coerentes com as Regras de Negócio e registrar a diferença.
- A camada de dados deve permanecer desacoplada do esquema físico do banco. Componentes e regras de interface não devem depender diretamente de detalhes específicos da modelagem atual.
- Criar `frontend/docs/incompatibilidades-modelagem.md` na Etapa 1. O registro deve ser objetivo e atualizado quando uma incompatibilidade relevante for encontrada, sem se tornar uma etapa de análise que bloqueie o desenvolvimento.

> CONFLITO ENTRE FONTES: Identificar e registrar a divergência. Se ela não impedir a tela ou o fluxo atual, continuar o desenvolvimento sem assumir comportamento controverso. Se impedir uma decisão necessária para a funcionalidade em andamento, apresentar apenas a pergunta específica e aguardar essa definição.

## 4. Stack e diretrizes técnicas

- React com Vite; JavaScript (ES6+), sem TypeScript nesta etapa.

- Tailwind CSS v4, convertendo cuidadosamente os tokens dos protótipos.

- React Router para rotas e layouts aninhados.

- MSW para simular respostas de API; TanStack Query se necessário à arquitetura aprovada.

- React Hook Form e Zod para formulários quando trouxerem benefício real.

- Material Symbols conforme os protótipos; não substituir por outra linguagem visual sem aprovação.

- Manter código simples, coeso e reutilizável; evitar abstrações prematuras.

Antes de instalar dependências, apresentar a lista proposta e sua finalidade. Instalar apenas o necessário para o frontend.

## 5. Inventário obrigatório das telas

Antes de implementar, produzir inventário das 47 telas. Para cada uma, informar: arquivo HTML, captura correspondente, nome funcional, módulo, perfil/função com acesso, rota proposta, regra relacionada e observações.

- Autenticação e recuperação de acesso.

- Páginas de sistema (acesso negado, não encontrado e sessão expirada).

- Conta e Meu Perfil.

- Visão Geral / dashboards por perfil.

- Triagem e acompanhamento de Tickets.

- Demandas e filas de atendimento.

- Gerenciamento: consulta operacional, cadastros e configurações gerenciais.

- Administração: usuários, estrutura, perfis, permissões, status e auditoria.

> NÃO PRESUMIR DUPLICIDADE: Não descartar telas por nomes parecidos ou menus diferentes. Comparar objetivo, conteúdo, ações e público. Não criar telas além das referências e necessidades aprovadas.

Se o propósito de uma tela não estiver claro, mantê-la no inventário e solicitar esclarecimento; não descartar nem inventar sua função.

## 6. Regras funcionais essenciais

O Documento de Regras de Negócio é a referência detalhada. Os pontos abaixo são lembretes críticos, não substituem aquele documento.

### 6.1 Conceitos

- Solicitantes externos não acessam a plataforma; a comunicação ocorre por e-mail.

- Ticket representa a solicitação principal; Demanda representa uma unidade específica de trabalho.

- Um Ticket pode possuir zero, uma ou várias Demandas.

- Cada Demanda possui classificação, prioridade, destino, responsável, status e SLA próprios.

- Perfil de acesso e função operacional são distintos. Um usuário pode estar sem função operacional.

- Permissões aparentes devem respeitar perfil, função, vínculo organizacional e escopo de supervisão.

### 6.2 Status

| Entidade | Status de referência |
| --- | --- |
| Ticket | Em análise; Analisado; Em acompanhamento; Encerrado; Cancelado. |
| Demanda | Pendente; Em atendimento; Aguardando validação; Em revisão; Encerrada. |
| Retirada pelo Supervisor | Pendente em atendimento — demanda que já teve trabalho iniciado e retornou à fila. |

Utilizar os nomes acima como referência funcional no frontend. Não copiar automaticamente nomes antigos do banco (por exemplo, Aberto ou Em triagem). A definição de transições completas deve ser tratada quando o fluxo correspondente estiver sendo implementado: se a ausência dessa definição impedir a funcionalidade, apresentar uma pergunta objetiva; caso contrário, registrar a pendência e continuar com as partes já definidas.

### 6.3 Regras operacionais críticas

- Triagem mantém o acompanhamento do Ticket após distribuir as Demandas.

- Ticket com Demandas só encerra após todas concluídas e validadas. Ticket sem Demandas pode encerrar com justificativa.

- Ticket encerrado ou cancelado não reabre. Cancelamento exige justificativa e é bloqueado após encaminhamento de qualquer Demanda.

- Assunção de Demanda respeita disponibilidade, permissão e limite simultâneo da Equipe.

- Supervisor pode assumir Demandas e não possui limite simultâneo.

- Supervisor pode retirar e redistribuir Demandas conforme escopo e regras documentadas; histórico e assentamentos são preservados.

- Redistribuição não reinicia SLA; novo responsável acessa registros e assentamentos anteriores.

- Assentamentos e histórico são preservados; não simular edição ou exclusão de registros imutáveis.

- SLA é por Demanda, calculado por Tipo de Serviço + Prioridade, em horas úteis, com alerta de aproximação em 80%.

- Limite simultâneo é configurado por Equipe e se aplica a Atendentes Técnicos, não ao Supervisor.

- Não existe exclusão definitiva de registros de negócio; quando aplicável, utilizar inativação.

### 6.4 Pendências

O documento de regras lista pendências, e outras dúvidas podem surgir durante a implementação. Elas não precisam ser todas resolvidas antes do início do frontend.

- Manter uma lista objetiva de pendências.
- Classificar ou tratar cada questão quando ela se tornar relevante para a tela ou fluxo em desenvolvimento.
- Se a questão não impedir a entrega atual, registrar e seguir com o restante.
- Se impedir uma funcionalidade, perguntar somente o necessário para concluir aquele ponto.
- Não reabrir decisões já consolidadas no histórico do projeto e não inventar respostas.

## 7. Perfis, permissões e navegação

- Contemplar as visões previstas para Administrador, Gerente, Supervisor, Atendente de Triagem, Atendente Técnico e usuário Não Atribuído.

- Administrador: administração, estrutura, perfis, permissões, status e auditoria; sem indicadores pessoais de desempenho.

- Gerente: visão geral da operação, desempenho pessoal e gestão gerencial dentro das atribuições.

- Supervisor: visão e operações limitadas ao escopo de Departamento/Equipe; também pode atender Demandas.

- Atendente de Triagem: operação da Central, Tickets e validação de Demandas.

- Atendente Técnico: Demandas próprias e informações autorizadas da Equipe.

- Não Atribuído: não executa operações que dependam de função ou vínculo ainda não atribuído.

- Administração pode permanecer visível e bloqueada para perfis sem autorização, conforme o padrão aprovado.

- Evitar duplicar operações de consulta e manutenção entre Gerenciamento e Administração.

## 8. Fidelidade visual e experiência

- Usar capturas do Stitch como referência visual principal e comparar em viewport equivalente.

- Reproduzir paleta, tipografia, espaçamentos, dimensões, raios, sombras, gradientes, ícones, tabelas, cards e hierarquia visual.

- Converter tokens de Tailwind v3 para v4 sem alterar o resultado visual pretendido.

- Manter a identidade Eclipse e os elementos de marca existentes; não redesenhar o logo.

- Não substituir Material Symbols por outra linguagem visual sem aprovação.

- Não usar captura como fundo ou imagem achatada da página: reconstruir a interface com componentes reais.

- Não inserir textos, indicadores, gráficos ou controles não previstos em telas, requisitos ou regras.

- Adaptar responsividade com cuidado; desktop é a referência principal quando não houver protótipo mobile.

Se o logo tiver fundo inadequado, registrar a limitação e solicitar asset apropriado. Não alterar o desenho para contornar o problema.

## 9. Comportamento e interações

As telas devem ser demonstráveis sem backend. Implementar, quando aplicável:

- Navegação entre páginas e retorno contextual.

- Busca, filtros, ordenação e paginação simulados.

- Abas, menus, dropdowns, modais, drawers e confirmações.

- Validação de campos e mensagens de feedback.

- Criação, edição, visualização e inativação simuladas; não oferecer exclusão definitiva quando proibida.

- Fluxos simulados de triagem, distribuição, assunção, atendimento, revisão, validação e encerramento.

- Se houver seletor de perfil para demonstração, deixá-lo restrito ao ambiente de desenvolvimento e não apresentá-lo como funcionalidade real.

- Dados coerentes entre páginas: alteração simulada deve refletir nas telas que exibem o mesmo registro.

> MOCKS: Dados simulados devem ser plausíveis e consistentes com as regras. Não apresentar integrações, envios ou persistência real como se fossem reais.

## 10. Arquitetura e organização

Adotar uma arquitetura simples e adequada ao escopo, registrando a estrutura escolhida no relatório da Etapa 1. Não prolongar a preparação com discussões arquiteturais que não alterem a execução. Considerar, como orientação inicial:

- app/: configuração, providers, router e guards.

- components/ui/: componentes visuais reutilizáveis.

- components/layout/: sidebar, topbar, layouts de autenticação e estrutura principal.

- features/: módulos funcionais separados por domínio.

- mocks/: dados e handlers simulados.

- services/ ou lib/: cliente HTTP e acesso a dados desacoplado.

- styles/: tokens, tema e estilos globais.

- Manter referências originais em references/; não misturá-las aos assets de produção.

Evitar arquitetura excessivamente complexa, arquivos gigantes, duplicação de lógica e componentes genéricos com condições difíceis de manter.

## 11. Processo de trabalho e aprovações

| Etapa | Entrega / condição |
| --- | --- |
| 0 — Auditoria (já realizada) | Aproveitar o inventário, a análise das referências e o plano já apresentados pelo Claude. Atualizar somente o que for necessário; não repetir a auditoria completa sem motivo. |
| 1 — Estrutura | Criar a base do frontend em `frontend/`, incluindo `docs/incompatibilidades-modelagem.md`; configurar Vite, React, JavaScript e Tailwind. Validar execução, build e lint. |
| 2 — Design system | Converter tokens; configurar fontes e ícones; implementar componentes base e uma página/catálogo visual funcional para validar a identidade. |
| 3 — Layout e navegação | Implementar layouts, sidebar, topbar, rotas e navegação; validar uma jornada navegável de ponta a ponta com dados simulados. |
| 4 — Mocks e estado | Dados simulados coerentes, camada de serviços desacoplada e estado compartilhado; manter as telas já criadas funcionando. |
| 5 — Autenticação e conta | Implementar telas e fluxos simulados de login, primeiro acesso, recuperação, redefinição, perfil e senha; testar cada jornada. |
| 6 — Visão Geral | Implementar dashboards e variações por perfil conforme inventário; cada visão deve apresentar dados coerentes e ações navegáveis. |
| 7 — Triagem | Implementar telas e fluxos de Tickets conforme regras e protótipos, com interações e dados simulados funcionais. |
| 8 — Demandas | Implementar filas, detalhes, atendimento, redistribuição, revisão e validação com comportamentos demonstráveis. |
| 9 — Gerenciamento | Implementar consulta operacional, cadastros e configurações gerenciais previstos, com operações simuladas funcionais. |
| 10 — Administração | Implementar usuários, estrutura, perfis, permissões, status e auditoria com operações simuladas funcionais. |
| 11 — Acabamento | Comparação visual tela a tela, responsividade, acessibilidade, testes integrados, correções e documentação. |
| 12 — Integração futura | Fora do escopo atual. Não iniciar sem autorização e API disponível. |

> PORTÃO DE APROVAÇÃO: Ao concluir cada etapa, parar e apresentar resumo, arquivos criados/alterados, comandos, testes, telas/fluxos funcionais, limitações e incompatibilidades relevantes. Aguardar autorização explícita antes de avançar. Não usar dúvidas de etapas futuras como motivo para bloquear a etapa atual.

## 12. Critérios de aceite

- Todas as telas do inventário aprovado estão implementadas e navegáveis; eventuais bloqueios devem ser específicos, justificados e limitados ao que realmente não pôde ser concluído.

- Cada tela corresponde ao HTML e à captura corretos.

- Fidelidade visual conferida em viewport comparável; diferenças relevantes registradas e corrigidas.

- Rotas, links, botões, formulários, filtros, abas, modais e ações previstas funcionam na demonstração.

- Dados simulados são consistentes entre telas e respeitam as regras de negócio, mesmo quando representam conceitos ainda ausentes no banco atual.

- Visões e permissões aparentes correspondem aos perfis e escopos definidos.

- Não há telas duplicadas, funcionalidades inventadas ou controles sem ação.

- A aplicação executa localmente com instruções documentadas.

- Build, lint e testes definidos para a etapa passam.

- Backend, banco, SQL, dumps e configurações existentes permanecem intactos.

- Git mostra claramente alterações limitadas ao frontend e documentos autorizados.

## 13. Relatório ao final de cada etapa

- Etapa concluída e objetivo atendido.

- Arquivos criados, editados e removidos (remoções somente se autorizadas).

- Dependências instaladas e justificativa.

- Comandos executados e resultados de build, lint e testes.

- Telas/fluxos implementados e instruções para testá-los.

- Comparação visual realizada e divergências conhecidas.

- Mocks e comportamentos simulados.

- Pendências, dúvidas e decisões necessárias.

- Confirmação de que backend e banco não foram alterados.

## 14. Primeira instrução ao Claude Code

> RETOME O TRABALHO A PARTIR DA AUDITORIA E DO PLANO JÁ APRESENTADOS. Não refaça toda a análise documental nem transforme as pendências futuras em pré-requisitos.

Leia esta especificação e o Documento de Regras de Negócio consolidado. Considere também a auditoria já realizada dos 47 HTMLs e suas capturas correspondentes.

Antes de iniciar a Etapa 1:
- Atualize o plano de execução de acordo com esta versão da especificação.
- Confirme a lista exata de arquivos que serão criados dentro de `frontend/`, incluindo `frontend/docs/incompatibilidades-modelagem.md`.
- Confirme que backend, banco, SQL, dumps e configurações existentes permanecerão intactos.
- Confirme a branch `casa` e o estado do Git.

Não é necessário responder previamente às Q-01 a Q-25 nem revisar todas as pendências para começar. Trate cada dúvida quando ela afetar diretamente uma tela ou fluxo em desenvolvimento. Dúvidas não bloqueantes devem ser registradas e não podem interromper o trabalho.

Aguarde autorização explícita para iniciar a Etapa 1. Não instale dependências nem crie/edite arquivos antes dessa autorização.

## 15. Checklist de aprovação

- Auditoria e inventário existentes considerados; lacunas relevantes não bloqueantes foram registradas.

- Arquitetura e dependências da Etapa 1 apresentadas de forma objetiva.

- Lista exata de arquivos da Etapa 1 aprovada, limitada a `frontend/`.

- Confirmação de que backend, banco, SQL, dumps e configurações existentes não serão alterados.

- Branch `casa` e estado do Git confirmados.

- Autorização explícita para iniciar a Etapa 1 concedida.

As Q-01 a Q-25 não são pré-requisito geral para esta aprovação. Só precisam ser decididas antes da etapa ou funcionalidade que efetivamente dependa delas.

## 16. Materiais relacionados

- Lufus_Regras_de_Negocio_Consolidadas_2026-12-04.md — fonte funcional consolidada.

- Documento de Levantamento de Requisitos — requisitos e escopo.

- references/html/ — HTMLs exportados do Stitch.

- references/imagens/ — capturas correspondentes.

- references/logo/ — recursos de marca.

- Demais documentos de modelagem e decisões aprovadas.

FIM DA ESPECIFICAÇÃO
