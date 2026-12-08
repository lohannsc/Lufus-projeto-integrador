# LUFUS HELPDESK
# Documento Mestre — Consolidação de Decisões, Escopo e Diretrizes

**Data de consolidação:** 08/12/2026  
**Projeto:** Lufus Helpdesk  
**Finalidade:** reunir decisões funcionais, técnicas, nomenclaturas, restrições e pendências para orientar o desenvolvimento e as próximas atividades com Claude Code.

---

# 1. Como utilizar este documento

Este documento é a referência central de decisões do projeto.

As informações são classificadas em:

- **Confirmado:** decisão aprovada.
- **Substituído:** regra antiga que não deve mais orientar o desenvolvimento.
- **Pendente:** questão ainda não decidida.
- **Fora do escopo:** atividade que não deve ser implementada nesta entrega.
- **Proposta técnica:** solução discutida, mas que ainda não recebeu autorização de implementação.

## 1.1. Precedência das decisões

Quando houver divergência:

1. Uma decisão posterior que substitua expressamente uma anterior prevalece.
2. Uma decisão explicitamente aprovada prevalece sobre sugestões e exemplos.
3. Uma proposta técnica não deve ser tratada como autorização.
4. Quando duas especificações tratam de funcionalidades diferentes, suas regras devem permanecer separadas.
5. Se não houver decisão suficiente, registrar a pendência em vez de inventar uma regra.

**Importante:** decisões funcionais aprovadas não autorizam automaticamente alterações no banco, migrations, backend ou arquitetura.

---

# 2. Estado geral do projeto

## 2.1. Etapas concluídas

| Etapa | Conteúdo | Situação |
|---|---|---|
| 1 | Estrutura inicial do frontend | Concluída |
| 2 | Design System | Concluída |
| 3 | Layout e navegação | Concluída |
| 4 | Mocks e gerenciamento de estado | Concluída |
| 5 | Interfaces de acesso e conta | Concluída, sem autenticação real |
| 6 | Dashboards | Concluída |
| 7 | Triagem | Concluída |
| 8 | Demandas | Concluída |
| 9 | Gerenciamento | Concluída |
| 10 | Administração | Concluída |
| 11 | Finalização e QA | Concluída |

As etapas foram aprovadas. Os relatórios anteriores registraram testes, lint, formatação e build aprovados.

## 2.2. Próxima etapa

**Etapa 12 — Integração com API e planejamento do backend.**

A análise inicial e a revisão do planejamento foram realizadas. A próxima atividade é concluir as decisões de modelagem e escopo antes de autorizar alterações técnicas.

O trabalho está pausado na revisão dos itens M-16/M-17 e M-01.

---

# 3. Arquitetura e tecnologias

## 3.1. Tecnologias

| Camada | Tecnologia |
|---|---|
| Frontend | React |
| Build e desenvolvimento | Vite |
| Linguagem do frontend | JavaScript |
| Estilização | Tailwind CSS 4 e CSS |
| Estado e consultas | TanStack Query |
| Roteamento | React Router |
| Testes | Vitest e ferramentas associadas |
| Backend | Python |
| Framework do backend | FastAPI |
| Banco de dados | PostgreSQL |
| PostgREST | Componente disponível na estrutura, mas não definido como API principal do frontend |

## 3.2. Arquitetura atual do frontend

A estrutura de integração existente segue:

**Componente → Hook → Service → HTTP → MSW → Regras de domínio → Banco em memória**

O frontend possui serviços, hooks, mocks e operações desenvolvidos na Etapa 4.

A integração real deverá reaproveitar essa estrutura.

## 3.3. Diretrizes obrigatórias

- Reutilizar os serviços e hooks existentes.
- Não criar novos serviços, hooks, handlers ou endpoints no frontend sem autorização expressa.
- Não inventar contratos de API.
- Não implementar regras de negócio duplicadas no frontend.
- Preservar os mocks para demonstração e testes.
- Não modificar funcionalidades fora do escopo autorizado.
- Não confundir a implementação visual com a implementação de regras de backend.

---

# 4. Restrições de desenvolvimento

Estas restrições devem acompanhar os prompts enviados ao Claude.

## 4.1. Autenticação

A autenticação é conteúdo que será desenvolvido no curso e não deve ser antecipada pelo Claude.

As telas de login, recuperação, redefinição de senha, primeiro acesso e alteração de senha permanecem demonstrativas.

Não implementar:
- Login real.
- Senhas ou hashes.
- Tokens.
- Recuperação real de senha.
- Controle real de sessão autenticada.
- Fluxos de primeiro acesso.
- Serviços de autenticação.

A identificação de usuário utilizada para demonstração na integração pode seguir o mecanismo já planejado com `X-Lufus-Usuario` e `GET /api/sessao`. Isso não representa autenticação.

## 4.2. Alterações técnicas

Não realizar sem autorização específica:

- Alterações no banco de dados.
- Migrations.
- Alterações no backend.
- Alterações em SQL ou dumps.
- Criação de novos endpoints.
- Alterações em contratos de API.
- Criação de novos serviços ou hooks no frontend.
- Instalação de dependências.
- Alterações em configurações da raiz do projeto.

## 4.3. Git

- Trabalhar na branch `casa`.
- Preservar a branch `main`.
- Não realizar commits sem solicitação expressa.
- Não descartar alterações existentes.
- Não realizar resets ou operações destrutivas sem autorização.

---

# 5. Organização e nomenclatura

## 5.1. Situação dos usuários

| Contexto | Termo aprovado |
|---|---|
| Usuário sem função operacional | Não alocado |
| Categoria de perfil | Sem perfil de acesso |
| Departamento/equipe ausente | Sem vínculo |
| Ticket ou demanda sem responsável | Não atribuído |
| Código interno da situação | `nao-alocado` |

**Distinção:** Não alocado representa a situação organizacional do usuário. Não atribuído representa a ausência de responsável por um Ticket ou uma Demanda.

## 5.2. Vínculos organizacionais

| Termo | Utilização |
|---|---|
| Supervisor | Pessoa responsável pela supervisão de uma equipe |
| Supervisor de departamento | Pessoa responsável pela supervisão de um departamento |
| Membros | Atendentes Técnicos e Supervisores de uma equipe |
| Técnicos | Exclusivamente Atendentes Técnicos |
| Usuários vinculados | Gerenciamento e Administração de Departamentos |
| Usuários associados (n) | Detalhes do Departamento, com listagem individual |

Não existe um vínculo administrativo separado do vínculo operacional. O usuário começa como Não alocado e passa a integrar a estrutura quando o Gerente realiza a alocação.

## 5.3. Descrições da coluna Departamento / Equipe

Local de referência: `frontend/src/features/gerenciamento/regras.js`.

| Situação | Descrição aprovada |
|---|---|
| Atendente Técnico sem equipe | Sem Equipe vinculada (obrigatória) |
| Atendente Técnico com vínculo | Equipe correspondente (obrigatório) |
| Atendente de Triagem sem Central | Sem vínculo com a Central (obrigatório) |
| Atendente Técnico alocado | Departamento $ · Equipe $ |
| Atendente de Triagem alocado | Central |
| Supervisor com escopo de departamento | Supervisão: Departamento $ |
| Supervisor com escopo de equipe | Supervisão: Equipe $ |
| Supervisor sem escopo | Sem escopo de supervisão |
| Gerente e Administrador | Toda a operação |

O Supervisor possui um único escopo por alocação: departamento ou equipe, de forma mutuamente exclusiva.

**Detalhamento — PA-4 (08/12/2026, P10, Q1 e R1):**
- "Único escopo por alocação" significa um único **nível**: o Supervisor pode ter vários vínculos de equipe **ou** vários vínculos de departamento, mas não mistura os dois níveis na mesma alocação.
- O escopo é a soma dos vínculos do nível. O Supervisor de Equipe atua em todas as equipes do próprio escopo; o Supervisor de Departamento, em todas as equipes do departamento.
- Redistribuições e envios para fila ocorrem sempre dentro do mesmo departamento da Demanda, ainda que o Supervisor tenha vínculos em vários departamentos.

## 5.4. Ações de alocação

| Situação | Ação |
|---|---|
| Usuário Não alocado | Alocar função |
| Usuário com função operacional | Editar alocação |

Editar alocação concentra:
- Alteração da função operacional.
- Movimentação entre departamentos e equipes.
- Alteração do escopo de supervisão.
- Conclusão de vínculos obrigatórios pendentes.

Não criar botões separados para cada tipo de alteração.

---

# 6. Estrutura organizacional e permissões

## 6.1. Hierarquia

**Operação → Departamento → Equipe**

A Central de Atendimento é o departamento responsável pela triagem e validação.

## 6.2. Estrutura protegida

Departamento:
- Central de Atendimento.

Equipes padrão e protegidas:
- Triagem.
- Validação.

## 6.3. Funções e perfis

As funções operacionais e os perfis de acesso são conceitos distintos.

Funções e escopos mencionados no projeto:
- Administrador.
- Gerente.
- Supervisor.
- Atendente de Triagem.
- Atendente Técnico.
- Não alocado como situação organizacional, não como perfil.

**Pendente:** a proposta de limitar cada usuário a um perfil de acesso e uma função operacional ainda não foi confirmada na revisão M-16/M-17.

## 6.4. Capacidade das equipes

- Existe limite de demandas simultâneas por equipe.
- O limite se aplica aos Atendentes Técnicos da equipe.
- Não existe limite individual por atendente.
- Supervisores são isentos do limite.
- Supervisores não entram na contagem da capacidade técnica da equipe.

A inclusão de um campo de capacidade na tabela de equipe foi aprovada como necessidade futura de modelagem, mas não está autorizada para implementação ainda.

---

# 7. Tickets

## 7.1. Conceito

O Ticket representa a solicitação principal recebida pelo sistema.

Os solicitantes não acessam a plataforma. As solicitações são recebidas por e-mail e convertidas em Tickets.

A Central de Atendimento acompanha o Ticket durante todo o ciclo de vida.

Um Ticket pode possuir zero, uma ou várias Demandas.

## 7.2. Status aprovados

| Status | Significado |
|---|---|
| Na fila | Ticket recebido e aguardando análise da Central |
| Em triagem | Central iniciou a análise |
| Demandas geradas | Demandas criadas, mas ainda não encaminhadas |
| Distribuído | Demandas encaminhadas aos departamentos/equipes |
| Em andamento | Trabalho técnico em andamento |
| Em validação | Demandas aguardando validação da Central |
| Encerrado | Ticket encerrado pela Triagem após todas as Demandas finalizadas |
| Cancelado | Fluxo encerrado sem conclusão do serviço solicitado |

A nomenclatura Na fila foi escolhida em vez de Em espera.

Revisão de 08/12/2026: o significado anterior de Encerrado ("Todas as Demandas concluídas e validadas", com encerramento automático) foi substituído pelo encerramento manual da Triagem (§7.7).

## 7.3. Ausência de status inicial

- Um Ticket recém-criado pode permanecer com status `NULL`.
- A interface deve mostrar Sem status, em cinza.
- Quando o Ticket entrar efetivamente na fila da Central, seu status passa a Na fila.
- `NULL` não é um status e não deve gerar um registro fictício.

## 7.4. Atualização automática

O status do Ticket representa o andamento geral das Demandas e não deve ser confundido com o status individual delas.

Regras confirmadas:

1. Se pelo menos uma Demanda estiver Em atendimento, o Ticket fica Em andamento.
2. Se todas as Demandas estiverem aguardando validação, o Ticket fica Em validação.
3. Se uma Demanda retornar da validação para Em revisão, o Ticket volta para Em andamento.
4. ~~Se todas as Demandas estiverem concluídas e validadas, o Ticket fica Encerrado.~~ **Substituída em 08/12/2026:** com todas as Demandas finalizadas e ao menos uma encerrada normalmente, o Ticket permanece Em andamento até a Triagem executar Encerrar ticket (§7.7).
5. Se todas as Demandas forem canceladas e validadas, o Ticket fica Cancelado.

Ainda falta consolidar a precedência completa para todas as combinações possíveis.

## 7.5. Responsabilidade pelo Ticket

- A fila da Triagem é compartilhada.
- Todos os atendentes de Triagem visualizam os Tickets.
- Um atendente pode assumir um Ticket.
- Outro atendente pode assumir um Ticket já atribuído.
- O Ticket permanece visível para a equipe, com indicação do responsável atual.
- O Ticket permanece na Central; somente as Demandas são encaminhadas para as equipes técnicas.
- O responsável permanece associado ao Ticket até que outro atendente de Triagem assuma.
- O histórico de responsáveis deve ser preservado.

Nomenclatura:
- Ação: Assumir Ticket.
- Relação: Responsável pelo Ticket.
- Indicador na fila: Em atendimento.

A estrutura de responsável atual e histórico foi aprovada conceitualmente, mas deve ser conferida antes de qualquer alteração para evitar duplicação. 

## 7.6. Cancelamento

- Cancelamento exige justificativa.
- A Central pode cancelar antes de qualquer Demanda ser encaminhada.
- Após a distribuição, a Central não pode cancelar o Ticket por esse caminho.
- Se o solicitante desistir após o início do serviço, o atendente registra a justificativa e encaminha a Demanda para validação.
- A Demanda recebe Cancelado somente após aprovação da Central.
- Se todas as Demandas forem canceladas e validadas, o Ticket passa a Cancelado.
- Encerrado e Cancelado representam resultados diferentes.
- Tickets encerrados ou cancelados não são reabertos.

A justificativa deve ser preservada no histórico.

## 7.7. Encerramento e cancelamento do Ticket — revisão do Lote 1 (08/12/2026)

Substitui a regra anterior de encerramento automático ("todas as Demandas concluídas e validadas → Ticket Encerrado").

**Encerramento normal**
- Demandas encerradas normalmente **não** encerram o Ticket automaticamente.
- Com todas as Demandas finalizadas (encerradas, ou parte encerrada e parte cancelada), o Ticket permanece **Em andamento** até a Triagem executar **Encerrar ticket**.
- A ação **Encerrar ticket** permanece visível para a Triagem e fica desabilitada enquanto houver Demanda não finalizada.
- O Ticket encerrado não pode ser reaberto.
- **Em andamento** é a nomenclatura aprovada para o status do Ticket; "Em atendimento" não é utilizado como status de Ticket (é status de Demanda e indicador de responsável na fila).

**Duas situações levam o Ticket a Cancelado**
- **Situação A — cancelamento direto do Ticket:** a Central cancela o Ticket antes de qualquer Demanda ser distribuída, com motivo registrado.
- **Situação B — cancelamento de todas as Demandas:** a Central cancela as Demandas que não serão mais atendidas, cada uma com justificativa. Registros, assentamentos, Checklists e históricos das Demandas são preservados. Quando todas as Demandas do Ticket estiverem canceladas e validadas, o Ticket assume automaticamente o status **Cancelado**.
- **Aviso antes do último cancelamento (PA-4, S1 — 08/12/2026):** quando o cancelamento pela Central deixar o Ticket sem nenhuma Demanda não finalizada, o sistema apresenta, antes da confirmação: "Esta é a última Demanda não finalizada deste Ticket. Ao cancelá-la, o Ticket passará automaticamente para Cancelado. Deseja continuar?". O cancelamento não é bloqueado e a Situação B continua valendo.
- **Substituição de Demanda (PA-4, Q2 e R4):** não existe operação de substituição automática. Para trocar uma Demanda por outra no mesmo Ticket, a orientação operacional é criar a nova Demanda primeiro e só depois cancelar a anterior. É orientação, sem bloqueio técnico.

**Cancelamento de Demanda: atendente × Central**
- *Solicitado pelo atendente:* o atendente registra a justificativa e envia a Demanda para validação; a Demanda recebe Cancelado somente após aprovação da Central.
- *Realizado diretamente pela Central:* a Central cancela uma Demanda não finalizada (nos Detalhes do Ticket ou na fila Vencida), com justificativa obrigatória; a Demanda passa a Cancelado, e o evento fica no histórico. Os dois fluxos coexistem.

---

# 8. Demandas

## 8.1. Conceito

A Demanda representa uma unidade individual de trabalho vinculada a um Ticket.

Cada Demanda possui seu próprio ciclo de atendimento, responsável, equipe, prioridade, SLA e histórico.

## 8.2. Status

Referências confirmadas no projeto:

| Status | Significado |
|---|---|
| Pendente | Aguardando início ou reconhecimento do atendimento |
| Pendente em atendimento | Retirada de um atendente e devolvida à fila da equipe; também após transferência pelo Técnico, envio para a fila pelo Supervisor e mudança de função (PA-4, §8.4) |
| Em atendimento | Sob responsabilidade de um atendente |
| Aguardando validação | Trabalho enviado à Central |
| Em revisão | Retornada pela Central para correção |
| Encerrada | Resolução validada |
| Cancelado | Desistência validada pela Central ou cancelamento direto pela Central |
| Vencida | SLA expirado; Demanda na fila Vencida da Central (não finalizadora) — 08/12/2026 |

`Pendente em atendimento` é um status distinto e foi aprovado.

A lista de status e as transições administrativas precisam respeitar as regras operacionais. Não presumir que a proposta de CRUD de status pelo Administrador esteja aprovada.

## 8.3. Encerramento e validação

- O atendente finaliza o trabalho e envia a Demanda para validação.
- A Central pode aprovar ou devolver para revisão.
- A aprovação encerra a Demanda.
- A devolução exige opinião/justificativa.
- A conclusão de um checklist não encerra automaticamente a Demanda.

## 8.4. Redistribuição

- O histórico é preservado.
- O novo responsável pode consultar os registros anteriores.
- O SLA continua correndo, sem reiniciar.
- A equipe e o departamento são atualizados conforme o destino.
- A capacidade da equipe de destino deve ser validada. (PA-4, P7: somente quando há um atendente de destino; ver abaixo.)
- Não existe limite individual por atendente.
- O Supervisor é isento do limite de equipe.

O Supervisor pode encaminhar para um atendente específico ou para a fila da equipe, respeitando o escopo e a capacidade.

O Atendente Técnico pode transferir para outra equipe sem aprovação do Supervisor, mas não pode indicar um atendente específico no destino. A Demanda entra na fila da equipe de destino.

### Redistribuição, transferência e mudança de responsável — PA-4 (08/12/2026)

Legenda: **[Existente]** regra aprovada antes da PA-4 · **[PA-4]** decisão aprovada na PA-4 (08/12/2026; respostas P, Q, R e S) · **[Conclusão]** decorre das regras existentes, sem decisão nova.

**Regras comuns a todas as operações**
- [Existente] O SLA não reinicia.
- [Existente] Histórico de atribuições, assentamentos e registros do Checklist são preservados; o novo responsável consulta os registros anteriores.
- [Existente] Toda operação é registrada no histórico e na auditoria (RN §13).
- [Existente] O responsável anterior deixa de contar a Demanda no limite simultâneo. O Supervisor é isento do limite.
- [PA-4] A capacidade só é validada quando há um atendente de destino (limite da equipe de destino). O envio para uma fila não valida capacidade; o limite é aplicado quando um Técnico assume a Demanda (P7).
- [PA-4] Quando a operação encerra a participação do responsável, aplica-se o modal Confirmar encaminhamento e a finalização do registro individual do Checklist (§12.7).

**1. Retirada pelo Supervisor** — [Existente] RN §5.2
- Supervisor com escopo sobre a equipe; Demanda Em atendimento ou Em revisão.
- A Demanda fica sem responsável, na fila da mesma equipe, com status Pendente em atendimento.
- [PA-4] Modal confirmado pelo Supervisor; o registro do responsável é finalizado.

**2. Redistribuição pelo Supervisor para um atendente** — [Existente] RN §5.3, detalhada pela PA-4
- [PA-4] Quem: Supervisor de Departamento, entre as equipes do departamento; Supervisor de Equipe, entre as equipes do próprio escopo (P1, Q1).
- [PA-4] Sempre no mesmo departamento da Demanda: nenhum Supervisor redistribui para outro departamento (P2).
- [PA-4] Status de origem permitidos: Pendente, Pendente em atendimento, Em atendimento e Em revisão (P4, Q5).
- [PA-4] Destino: Atendente Técnico da equipe de destino, respeitando o limite dessa equipe; ou Supervisor com escopo sobre a equipe de destino, sem limite (Q9).
- [Existente] A Demanda passa a pertencer à equipe do novo responsável; o departamento não muda (RN §5.3; M-26).
- [PA-4] Uma Demanda Em revisão permanece Em revisão com o novo responsável, preservando o parecer da Central (R2).
- [Conclusão] Nos demais status de origem, a Demanda passa a Em atendimento (significado oficial do status).
- [PA-4] Modal confirmado pelo Supervisor quando a Demanda tem responsável.

**3. Envio para a fila de outra equipe pelo Supervisor** — [PA-4] P3 e R1
- Supervisor de Departamento, entre as equipes do departamento; Supervisor de Equipe, entre as equipes do próprio escopo, no mesmo departamento.
- Não é atribuição a atendente: a Demanda fica sem responsável na equipe de destino, com status Pendente em atendimento.
- Sem validação de capacidade (P7). Modal confirmado pelo Supervisor quando a Demanda tem responsável.
- [Conclusão] Uma Demanda Em revisão enviada para a fila passa a Pendente em atendimento, pois somente Demandas pendentes podem ser assumidas.

**4. Transferência pelo Técnico** — [Existente] DM §8.4, detalhada pela PA-4
- [Existente] Não exige aprovação do Supervisor; o Técnico não indica atendente; a Demanda entra na fila da equipe de destino.
- [PA-4] Somente o Técnico responsável pela Demanda, com status Em atendimento ou Em revisão (P6).
- [PA-4] O Supervisor não usa esta operação; utiliza as operações do próprio perfil (Q4).
- [PA-4] Destino: qualquer equipe técnica ativa, inclusive de outro departamento, exceto as equipes do departamento Central de Atendimento e a própria equipe (P5).
- [PA-4] Assimetria aceita: o Técnico pode enviar para outro departamento; o Supervisor permanece limitado ao próprio escopo de gestão (Q3).
- [Conclusão] Status Pendente em atendimento; equipe e departamento passam a ser os do destino; o limite do Técnico é liberado.
- [PA-4] Sem validação de capacidade (P7). Modal confirmado pelo Técnico.

**5. Atribuição direta pela Triagem** — [PA-4] P9
- Não há atribuição direta geral pela Triagem: o encaminhamento normal continua sendo para a fila da equipe. A pendência RN P-10 está encerrada.
- Exceção mantida: o encaminhamento da Central a um atendente específico na fila Vencida (§8.5).

**6. Demanda que precisa ir para outro departamento** — [PA-4] Q2, R4 e S1
- Não há operação adicional da Central para isso. O caminho é a transferência pelo Técnico ou o cancelamento pela Central com a criação de uma nova Demanda no Ticket.
- Orientação operacional, sem bloqueio técnico: criar a nova Demanda antes de cancelar a anterior. O aviso do último cancelamento está em §7.7.

**7. Mudança de função com Demandas ativas** — [Existente] RN §5.5, detalhada pela PA-4 (R5, S2 e S3)
- Aplica-se ao Atendente Técnico e ao Supervisor que tenha assumido Demandas, **somente** quando a nova função retira a capacidade de atender Demandas. Se a mudança mantiver essa capacidade, nada é desatribuído.
- Todas as Demandas não finalizadas do usuário são desatribuídas, inclusive as Aguardando validação.
- As Demandas retornam sem responsável à fila de origem, com status Pendente em atendimento.
- Se a Central devolver para revisão uma Demanda que estava Aguardando validação, ela estará na fila, sem responsável.
- [Conclusão — a confirmar na IS-6] Como a Central ainda pode decidir a validação, a Demanda Aguardando validação permanece na validação, sem responsável, até a decisão; se for devolvida, vai para a fila como Pendente em atendimento.
- Os registros de Checklist ainda abertos são finalizados automaticamente, sem modal: itens PENDENTE passam a ABANDONADO e é registrado o evento Encerramento.
- As Demandas não são encerradas nem excluídas; SLA, histórico e assentamentos são preservados.
- [Existente] RN §5.1: a transferência organizacional do atendente entre equipes não é mudança de função; as Demandas o acompanham e nenhum registro é finalizado.

## 8.5. Fila Vencida da Central — revisão do Lote 1 (08/12/2026)

- O SLA das Demandas é monitorado automaticamente.
- Quando o SLA de uma Demanda que está com a Equipe expira, a Demanda recebe o status **Vencida** e é encaminhada automaticamente à **fila Vencida** da Central.
- O responsável anterior e todo o histórico são preservados. O vencimento não cancela, não encerra e não apaga a Demanda.
- Demandas Aguardando validação já estão com a Central e não entram na fila Vencida.
- Não há notificação nem cobrança automática. A cobrança do responsável é feita manualmente pela Triagem, fora do sistema.
- A Central consulta os detalhes e o Checklist da Demanda e pode:
  - reencaminhar à fila da Equipe;
  - encaminhar a um atendente específico, respeitando as regras de atribuição existentes (capacidade da equipe; Supervisor isento);
  - cancelar, com justificativa (cancelamento direto pela Central).
- Esse fluxo é distinto da solicitação de cancelamento pelo atendente; os dois são preservados.
- Não há identificação manual de Demandas abandonadas.
- A fila Vencida é uma fila da Central, não uma equipe.
- [PA-4, P9] O encaminhamento a um atendente específico nesta fila é a única atribuição direta pela Central; não há atribuição direta geral pela Triagem (§8.4).
- [PA-4, Q6] O vencimento finaliza automaticamente, sem modal, o registro de Checklist ainda aberto do responsável (§12.7).
- **Limitação conhecida:** cada Demanda entra na fila Vencida uma única vez. Como o SLA não reinicia na redistribuição, uma Demanda reencaminhada continua com o prazo vencido. Regra de reinserção ou de reinício do SLA ainda não definida.

---

# 9. Prioridades

Prioridades oficiais das Demandas:

1. Crítica.
2. Alta.
3. Média.
4. Baixa.

A prioridade da Demanda é independente da prioridade do serviço do catálogo.

A prioridade do Ticket é derivada automaticamente da maior prioridade entre suas Demandas.

Se a prioridade de uma Demanda mudar, a prioridade do Ticket deve ser recalculada.

Ticket sem Demanda possui prioridade `NULL`, apresentada como Sem prioridade.

A prioridade do serviço no Catálogo é utilizada somente para ordenar serviços dentro do Checklist de Serviços Realizados.

---

# 10. SLA

## 10.1. Regras confirmadas

- SLA somente para resolução.
- Não existe SLA de primeira resposta nesta entrega.
- O cálculo é feito por tipo de serviço e prioridade.
- A versão ativa na criação da Demanda é a referência para seu cálculo.
- O SLA começa na data de criação da Demanda, respeitando o horário de funcionamento.
- Horário de funcionamento: segunda a sexta, das 08h às 18h.
- Não há desconto de feriados.
- Demanda criada fora do horário começa a contar no próximo período de funcionamento.
- Redistribuição e revisão não reiniciam o SLA.

## 10.1.1. Indicadores de tempo — revisão do Lote 1 (08/12/2026)

| Local | Informação |
|---|---|
| Lista de Tickets | Dias corridos desde a criação do Ticket (formato de lista mantido) |
| Card e listagem de Demandas | Dias corridos desde a criação da Demanda |
| Detalhes do Ticket | Prazo restante do SLA de cada Demanda, individualmente |
| Card da Demanda | Prazo restante do SLA |
| Fila Vencida | Tempo fora do SLA desde o vencimento |

- Distinguir **idade** (dias corridos), **prazo restante** e **tempo fora do SLA** (ambos em horas úteis, pelo cálculo de SLA existente).
- Não existe prazo geral do Ticket: cada Demanda possui seu próprio prazo.
- O calendário de SLA não foi alterado.

## 10.2. Informações obrigatórias

Acompanhar:
- Início.
- Prazo final.
- Tempo consumido.
- Situação.
- Aviso de 80%.
- Vencimento.

Indicadores:

| Indicador | Significado |
|---|---|
| Dentro do prazo | SLA dentro do limite |
| Próximo do vencimento | 80% do prazo consumido |
| Vencido | Prazo ultrapassado |

## 10.3. Configuração avançada

A configuração avançada de prazos, calendário, autoria de versão e restauração de padrão é demonstrativa ou fora da implementação obrigatória atual.

Não importar feriados automaticamente.

## 10.4. Campos antigos

`prazo_primeira_resposta` é considerado defasado. Não utilizar, não copiar o prazo de resolução e não criar SLA de primeira resposta.

---

# 11. Histórico e auditoria

## 11.1. Justificativas e opiniões

Justificativas e opiniões de validação devem ser armazenadas em `historico_fluxo.descricao`, identificadas pelo tipo de evento.

Preservar:
- Autor.
- Data e hora.
- Relação com Ticket ou Demanda.

## 11.2. Mudanças de status

O histórico de alteração de status deve ser registrado em `historico_fluxo.descricao`, com padrão textual consistente.

Exemplo:

`Status alterado: Pendente → Em atendimento`

Não criar novos campos de status anterior e novo status nesta revisão.

## 11.3. Atribuições

O registro mais recente em `atribuicao_demanda` indica a equipe, departamento e responsável atuais.

Os registros anteriores permanecem preservados.

## 11.4. Identificadores

O banco mantém IDs numéricos.

A apresentação formatada fica na API/interface:
- Ticket: `TK-0042`.
- Demanda: `DM-0042`.

Não criar coluna duplicada apenas para armazenar a versão formatada.

Códigos de referência podem ser gerados pela API a partir do nome. Não são identificadores persistentes nem substituem IDs reais.

## 11.5. Horários

Para esta entrega, utilizar a convenção de horário local brasileiro nos registros de data e hora, documentando a limitação do banco sem timezone.

---

# 12. Checklist da Demanda

**Existe uma única funcionalidade: Checklist. Serviços Realizados é um tipo de item dentro dessa funcionalidade, não um módulo ou funcionalidade independente.**

O Checklist complementa os assentamentos e o histórico da Demanda. Não substitui esses registros e não encerra automaticamente a Demanda.

## 12.1. Regra estrutural atual

A decisão antiga de um único checklist compartilhado por Demanda foi substituída.

Regra atual:

**Uma Demanda → vários checklists independentes → um por responsável que assumir o atendimento.**

Cada responsável possui seu próprio checklist. Os registros de pessoas diferentes não são misturados.

## 12.2. Regras de responsabilidade e redistribuição

- Cada responsável possui seu próprio checklist independente.
- A redistribuição preserva o checklist do responsável anterior.
- O novo responsável pode criar seu próprio checklist.
- Os itens anteriores não são copiados automaticamente.
- Itens concluídos permanecem no checklist original.
- O novo responsável decide quais atividades pendentes deseja continuar.
- Para continuar uma atividade, cria um novo item equivalente no próprio checklist.
- ~~Quando a continuidade de um item pendente é substituída por novo registro, o item anterior passa a `ABANDONADO`.~~ **Substituída em 08/12/2026 (PA-4, Q7):** ao finalizar o registro individual, os itens ainda `PENDENTE` passam a `ABANDONADO` (§12.7).
- Descrições iguais não tornam dois itens o mesmo registro.
- A autoria original e o histórico devem ser preservados.
- O identificador do checklist não pode depender exclusivamente do ID da Demanda.
- Seeder e testes devem respeitar múltiplos checklists por Demanda.
- O checklist não encerra automaticamente a Demanda.

## 12.3. Tipos de itens

O Checklist pode conter atividades e registros de acompanhamento. **Serviços Realizados é um tipo de item do Checklist**, com regras específicas de catálogo, marcação, exclusão e contabilização descritas nesta seção.

Não criar uma funcionalidade independente chamada Serviços Realizados nem duplicar o Checklist em duas estruturas conceituais.

## 12.4. Estados dos itens do Checklist

| Estado | Significado |
|---|---|
| `PENDENTE` | Atividade ainda não concluída |
| `CONCLUIDO` | Atividade concluída |
| `ABANDONADO` | Atividade pendente no momento da finalização do registro individual (PA-4, 08/12/2026; redação anterior: "Atividade não finalizada pelo responsável anterior") |

Para os itens do tipo Serviço Realizado, a interface operacional utiliza marcador visual marcado/desmarcado, conforme as regras específicas abaixo. Não exibir um status textual adicional para itens não concluídos.

## 12.5. Pontos pendentes do Checklist

1. ~~Criação automática quando o atendente assume ou criação manual.~~ **Resolvido:** o registro é criado ao incluir o primeiro serviço (§12.7; confirmado na revisão do Lote 1).
2. ~~Comportamento quando o mesmo atendente assume novamente a Demanda.~~ **Resolvido (PA-4, Q8):** novo registro independente; o anterior permanece finalizado.
3. ~~Permissão de consulta dos checklists anteriores.~~ **Resolvido:** consulta em modo somente leitura (§12.7).
4. ~~Permissão de edição de checklists anteriores.~~ **Resolvido:** registros finalizados são permanentemente somente leitura, inclusive para a Gestão (§12.7; PA-4).
5. Associação técnica do checklist ao registro de atribuição da Demanda. **Pendente.**

Esses pontos não devem ser inventados pelo Claude.

## 12.6. Estrutura técnica

O modelo antigo considerava apenas um checklist por Demanda e não deve ser utilizado.

A proposta de duas tabelas (`checklist` e `item_checklist`) apareceu em discussões anteriores, mas a estrutura definitiva deve ser examinada antes de qualquer alteração. A estrutura precisa permitir vários checklists independentes por Demanda e preservar os registros existentes.

A origem `ATENDENTE` e `IA` pode permanecer prevista como possibilidade estrutural, mas a criação por IA não será implementada agora.

## 12.7. Serviços Realizados — tipo de item do Checklist

### Apresentação na interface

- Nome da seção: Serviços realizados.
- Local: Detalhes da Demanda, dentro do Checklist.
- Seção recolhível e inicialmente recolhida.
- Aparência semelhante a uma checklist.
- Registros agrupados pelo responsável.
- Registro atual identificado como Registro atual.
- Registros anteriores identificados como Somente leitura.
- Registro atual aparece primeiro; anteriores do mais recente para o mais antigo.
- Perfis com permissão de visualizar detalhes da Demanda podem visualizar a seção.
- O responsável atual interage somente com seu próprio registro.
- O responsável atual não altera registros anteriores.

### Inclusão de serviços

- Origem: Catálogo de serviços.
- Pesquisa com placeholder `Buscar serviço...`.
- Sugestões dinâmicas.
- Seleção de um serviço por vez.
- Enter adiciona o serviço e abre nova linha.
- Perda de foco salva conteúdo não vazio como nova ação.
- Não há botão separado para pesquisar, criar registro ou confirmar o registro inteiro.
- Serviços são salvos automaticamente.
- Não permitir serviços ativos duplicados no mesmo registro.
- Serviço excluído pode ser adicionado novamente como nova ação.

### Cadastro de serviços não encontrados

Quando não houver correspondência:

- Mostrar `Cadastrar novo serviço: [nome]`.
- Cadastro imediato, sem aprovação.
- Serviço fica disponível no catálogo.
- Começa como Pendente de classificação.
- Supervisor classifica posteriormente.

### Marcação

Cada serviço possui dois estados operacionais:
- Marcado.
- Desmarcado.

Na interface do atendente, utilizar marcador visual sem texto de status.

Terminologia documental:
- Realizado.
- Não realizado.

O responsável atual pode marcar e desmarcar os serviços do próprio registro enquanto estiver responsável pela Demanda.

O Supervisor, quando assumir a Demanda, segue as mesmas regras.

A Gestão visualiza os registros, mas não desmarca serviços.

Autoria e data/hora de marcação e desmarcação são registradas automaticamente. Detalhes ficam disponíveis para Gestão e auditoria, não na lista operacional do atendente.

### Exclusão

- Exclusão lógica, nunca física.
- Responsável atual pode excluir os próprios serviços enquanto estiver responsável.
- Serviços marcados também podem ser excluídos antes do encaminhamento ou redistribuição.
- Gestão não exclui serviços.
- Serviço excluído desaparece da visualização operacional.
- Registrar autor e data/hora.
- Apresentar temporariamente Desfazer.
- Desfazer restaura o serviço.
- Sem desfazer, a exclusão permanece na auditoria.
- Se todos os itens forem excluídos, o registro deixa de aparecer operacionalmente, mas seus eventos permanecem na auditoria.

### Encaminhamento e redistribuição

Sempre apresentar modal de confirmação antes de encaminhar ou redistribuir, inclusive dentro da mesma equipe e mesmo sem serviços registrados.

**Título:** `Confirmar encaminhamento`.

Conteúdo:
- Resumo dos Serviços realizados.
- Itens marcados e desmarcados.
- Se vazio, informar que nenhum serviço foi registrado.

Ações:
- Voltar.
- Confirmar.

Ao confirmar:
- Finalizar o registro do responsável atual.
- Torná-lo permanentemente somente leitura.
- Impedir alterações posteriores, inclusive pela Gestão.
- Prosseguir com o fluxo normal de encaminhamento ou redistribuição.

Marcar serviço não é confirmação definitiva. A confirmação acontece no encaminhamento ou redistribuição.

#### Aplicação do modal e finalização do registro — PA-4 (08/12/2026)

Legenda: **[Existente]** regra aprovada antes da PA-4 · **[PA-4]** decisão aprovada na PA-4 (08/12/2026; respostas P, Q, R e S) · **[Conclusão]** decorre das regras existentes, sem decisão nova.

O modal aparece em toda operação manual que encerra a participação do responsável e ainda tem um registro aberto, mesmo sem serviços registrados (Q6 e R3).

| Operação | Quem executa e confirma | Modal |
|---|---|---|
| Transferência pelo Técnico | Técnico responsável | Sim |
| Concluir para validação | Responsável | Sim (R3) |
| Solicitar cancelamento | Responsável | Sim (R3) |
| Retirada | Supervisor | Sim |
| Redistribuição para atendente | Supervisor | Sim, se a Demanda tiver responsável |
| Envio para a fila de outra equipe | Supervisor | Sim, se a Demanda tiver responsável |
| Cancelamento pela Central | Central | Sim, se o registro do responsável ainda estiver aberto [Conclusão] |
| Vencimento automático do SLA | Sistema | Não; finalização automática (Q6) |
| Mudança de função que retira a capacidade de atender | Sistema, a partir da ação do Gerente | Não; finalização automática (R5, S2 e S3) |

- [Existente] Voltar não finaliza nada. Confirmar finaliza o registro e o torna permanentemente somente leitura, inclusive para a Gestão.
- [PA-4] Na finalização, os itens PENDENTE passam a ABANDONADO; os CONCLUIDO permanecem (Q7).
- [Existente] A finalização registra o evento Encerramento na auditoria do Checklist.
- [Conclusão] Aprovar ou devolver na Validação e encaminhar na fila Vencida não abrem o modal: nesses casos o registro já foi finalizado.
- [PA-4] Consequência de R3: se a Demanda voltar para revisão, o mesmo responsável continua responsável, mas o registro anterior já está finalizado; ao incluir o próximo serviço, cria um novo registro (Q8). A mesma pessoa pode ter vários registros finalizados na Demanda, um por ciclo.

### Novo responsável

- Consulta todos os registros anteriores.
- Registros anteriores somente leitura.
- Novo responsável tem registro independente.
- [PA-4, Q8] Inclui o mesmo atendente ao reassumir a Demanda ou ao voltar a trabalhar após a revisão: cria um novo registro independente. Nenhum registro anterior é reaberto ou copiado.
- Novo registro só é criado quando adicionar o primeiro serviço.
- Serviços anteriores não são copiados.
- Serviços marcados continuam visíveis no histórico.
- Serviços desmarcados também permanecem no registro anterior.
- Concluídos mantêm aparência visual de conclusão.
- Não concluídos aparecem dessaturados e sem sublinhado.
- Não criar status textual adicional para serviços não concluídos.

### Catálogo de serviços

Nomenclatura:
- Catálogo de serviços.
- Categorias chamadas Grupos de serviços.

Grupos de serviços são independentes da classificação das Demandas.

Supervisor:
- Cria grupos.
- Classifica e reclassifica serviços.
- Corrige nomes.
- Unifica duplicados.
- Inativa e reativa serviços e grupos.

Novo serviço gera notificação ao Supervisor responsável pelo departamento da Demanda:
- Evento: Novo serviço cadastrado.
- Pode indicar Serviço pendente de classificação.
- Acesso ao catálogo é link dentro da notificação.
- Após classificar, a pendência é resolvida.

Classificação é retroativa, preservando autoria, datas e histórico.

Unificação:
- Um serviço permanece como principal.
- Registros históricos passam a apresentar o nome principal.
- Preservar autoria, datas e histórico.

Inativação:
- Serviços inativos não aparecem em novas buscas.
- Permanecem nos registros e relatórios antigos.
- Grupos inativos tornam seus serviços indisponíveis para novas inclusões.
- Reativação do grupo respeita o estado individual de cada serviço.
- Não excluir grupo com serviços associados.
- Reclassificar serviços antes de excluir um grupo; grupo vazio pode ser excluído.

### Relatórios e produtividade

A Gestão acompanha produtividade:
- Por profissional.
- Por grupo de serviços.
- Quantidade de serviços concluídos.
- Quais serviços cada profissional concluiu.
- Frequência de cada serviço por profissional.
- Total por grupo.
- Serviços mais frequentes.
- Distribuição entre grupos.

O crédito pertence à pessoa que marcou o serviço como concluído.

Só contam serviços marcados como concluídos e preservados no registro no momento do encaminhamento ou redistribuição.

Serviços excluídos antes da confirmação não entram nos relatórios.

Filtros:
- Hoje.
- Últimos 7 dias.
- Este mês.
- Mês anterior.
- Período personalizado.

Exportação em PDF e Excel foi aprovada para os relatórios de produtividade de Serviços Realizados. Isso não amplia automaticamente a exportação para relatórios gerais do sistema.

Relatórios utilizam a classificação atual do Catálogo, refletindo reclassificações e unificações retroativamente.

### Auditoria

Registrar:
- Inclusão.
- Marcação.
- Desmarcação.
- Exclusão.
- Restauração.
- Encerramento.

Preservar autoria, data/hora e histórico.

Registros permanecem armazenados após encerramento da Demanda. Gestão pode consultar registros históricos e utilizá-los em relatórios.

Não realizar exclusão física.

## 12.8. Restrições técnicas e pontos adiados

A especificação funcional de Serviços Realizados orienta o comportamento do tipo de item no Checklist. Sua implementação deve respeitar as restrições gerais deste Documento Mestre.

- Não alterar banco ou migrations sem autorização específica.
- Não alterar backend ou regras do servidor sem autorização específica.
- Analisar o projeto antes de modificar arquivos.
- Reutilizar componentes, estilos e tokens.
- Preservar identidade visual e responsividade.
- Garantir acessibilidade.
- Não inventar endpoints ou contratos de API.
- Não apresentar botões sem ações reais.
- Identificar limitações que dependam do backend.
- Não alterar funcionalidades não relacionadas.
- Relatar arquivos, funcionalidades, testes e pendências.

Pontos adiados:
- Local de acesso ao Catálogo na navegação do Supervisor.
- Possível página inicial do Supervisor semelhante à da Gestão.
- Localização definitiva das telas administrativas do catálogo.

Não tratar esses pontos como requisitos aprovados nem permitir que atrasem a funcionalidade principal.

---

# 13. Convenção global de valores nulos

`NULL` pode representar ausência válida de informação. A interface deve apresentar uma indicação contextual.

| Contexto | Representação |
|---|---|
| Status ausente | Sem status |
| Categoria ausente | Não categorizado |
| Informação ainda não confirmada | Não confirmado |
| Responsável ausente | Não atribuído |
| Prioridade ausente | Sem prioridade |

Regras:
- Não criar valores artificiais para preencher campos.
- Não converter automaticamente ausência de confirmação em positivo ou negativo.
- A apresentação depende do significado do campo.
- A interface deve usar representação neutra, geralmente em cinza.
- Respeitar os dados armazenados.
- Não presumir que um `NULL` indica erro no banco.

---

# 13. Incompatibilidades de modelagem registradas

A documentação `frontend/src/docs/incompatibilidades-modelagem.md` contém os itens M-01 a M-31.

Decisões já aprovadas:

| Item | Decisão |
|---|---|
| M-02 | `Pendente em atendimento` como status distinto |
| M-04 | Prioridades Crítica, Alta, Média e Baixa |
| M-05 | Segunda a sexta, 08h–18h, sem desconto de feriados |
| M-06 | Preservar tabelas atuais de SLA; não ampliar estrutura para autoria/default |
| M-08 | Limite por equipe, sem limite individual; Supervisor isento |
| M-09 | Serviços Realizados como tipo de item do Checklist; estrutura técnica deve respeitar múltiplos checklists por Demanda |
| M-10 | IDs numéricos formatados pela API/interface |
| M-11 | Responsável atual do Ticket e histórico; conferir antes de adicionar |
| M-12 | Justificativas em `historico_fluxo.descricao` |
| M-21 | Central de Atendimento; equipes Triagem e Validação |
| M-22 | Opiniões de validação em `historico_fluxo.descricao` |
| M-23 | Convenção de horário local brasileiro |
| M-25 | Código de referência gerado pela API a partir do nome |
| M-26 | Atribuição mais recente determina equipe/departamento/responsável |
| M-27 | SLA conforme data de criação e versão ativa na criação |
| M-28 | Não utilizar SLA de primeira resposta |
| M-29 | Prioridade do serviço apenas para ordenação no Checklist de Serviços Realizados |
| M-30 | Mudança de status textual em `historico_fluxo.descricao` |

Itens ainda pausados:
- M-01: abordagem de armazenamento dos status de Ticket.
- M-16/M-17: perfil de acesso e função operacional únicos por usuário.

A aprovação conceitual dos itens não autoriza executar alterações no banco.

---

# 13. Integração com API — planejamento

## 16.1. Escopo principal previsto

O fluxo principal a integrar é:

**Ticket → Triagem → Criação e encaminhamento de Demandas → Atendimento → Validação → Encerramento.**

Operações previstas:
- Identificação de usuário para demonstração.
- Consulta de referências e catálogo.
- Consulta de departamentos e equipes.
- Consulta de Tickets e detalhes.
- Criação e encaminhamento de Demandas.
- Assentamentos de Ticket e Demanda.
- Encerramento e cancelamento de Ticket.
- Assumir e retirar Demanda.
- Enviar para validação.
- Validar ou devolver Demanda.
- Registrar e consultar itens do Checklist, incluindo Serviços Realizados.
- Consultar histórico.
- Aplicar permissões por função e escopo.
- Consultar SLA.

Dashboards e relatórios podem ser derivados dos dados existentes, sem inventar operações de backend.

## 16.2. Fora do escopo da integração atual

- Autenticação real.
- Recuperação e primeiro acesso.
- Alteração real de senha.
- E-mails de entrada e saída.
- Notificações por e-mail.
- Importação de feriados.
- CRUD administrativo de estrutura, perfis e permissões.
- CRUD do catálogo.
- Exportação PDF/Excel fora da especificação específica de Serviços Realizados.
- Meu Desempenho.

> **Atualização de 08/12/2026:** a versão anterior desta lista também excluía "CRUD administrativo de contas", "Alocação administrativa de usuários" e "Auditoria geral". Essas três exclusões foram substituídas por decisão posterior: Administração de usuários, Alocação de usuários pelo Gerente e Área de Auditoria passaram a ser obrigatórias nesta entrega. Ver a seção "Atualização de escopo — 08/12/2026".

## 16.3. Pendências de decisão

- Ciclo completo de status do Ticket.
- Confirmação da estrutura do responsável pelo Ticket.
- Limite por equipe e sua modelagem.
- Estrutura técnica do Checklist e dos itens do tipo Serviços Realizados.
- ~~Regras de redistribuição ainda não especificadas.~~ Definidas em 08/12/2026 (PA-4, §8.4).
- ~~Atribuição direta de Demanda pela Triagem.~~ Encerrada em 08/12/2026 (PA-4, P9: não haverá atribuição direta geral).
- Escopo de exportação de relatórios gerais.
- Autorização de seed.
- Procedimento de alterações no banco.

---

# 13. Manual Técnico

Arquivo solicitado:

`MANUAL_TECNICO.md`

Local: raiz do projeto.

## 17.1. Capítulos obrigatórios

1. Visão geral.
2. Tecnologias.
3. Arquitetura.
4. Estrutura de pastas.
5. Localização do código.
6. Instalação.
7. Configuração.
8. Execução.
9. Inicialização do banco.
10. Verificação da execução.
11. Banco de dados.
12. Manutenção do banco.
13. Funcionamento do sistema.
14. Regras de negócio.
15. Leitura do código.
16. Criação de funcionalidades.
17. Alteração de funcionalidades.
18. Manutenção geral.
19. Diagnóstico.
20. Investigação de erros.
21. Git e versionamento.
22. Boas práticas.
23. Glossário.
24. Checklists.

## 17.2. Requisitos de elaboração

- Analisar o código real antes de escrever.
- Não inventar funcionalidades, comandos, configurações, classes ou tabelas.
- Distinguir implementado, parcialmente implementado e não implementado.
- Explicar o que fazer, como fazer, por que fazer e o que acontece tecnicamente.
- Utilizar exemplos reais.
- Informar caminhos e comandos completos.
- Registrar inconsistências sem corrigi-las.
- Revisar comandos, caminhos e contradições.

## 17.3. Restrições

A única alteração permitida nessa tarefa é criar o arquivo de documentação.

Não modificar:
- Código-fonte.
- Configurações.
- Dependências.
- Banco de dados.
- Backend.

A documentação sobre autenticação deve refletir o estado real do projeto: as interfaces existem, mas a autenticação real não foi implementada.

Entrega:
- Manual completo.
- Resumo do conteúdo.
- Caminho do arquivo.
- Registro de informações não confirmadas.

---

# 13. Pacote de tarefas e prompts

As atividades devem ser separadas. Não criar um único prompt enorme para executar tudo.

## 18.1. Atividades identificadas

| Atividade | Objetivo | Orientação |
|---|---|---|
| Conferência final da auditoria de nomenclatura | Conferir decisões, inventário e código | Manter uma versão consolidada dos prompts duplicados |
| Checklist (incluindo Serviços Realizados) | Analisar e implementar a funcionalidade | Primeiro auditoria e plano; implementação somente após autorização |
| Atualização documental de status de Ticket | Atualizar documentação | Apenas regras confirmadas |
| Análise da lógica automática de Ticket | Auditar implementação e propor precedência | Não alterar código na fase de análise |
| Implementação de status automático | Aplicar regra aprovada | Depende da decisão final da matriz |
| Manual Técnico | Criar `MANUAL_TECNICO.md` | Somente documentação |

A tarefa **Auditoria de nomenclatura do frontend — Lufus Helpdesk** foi descartada por solicitação expressa. Não deve entrar no pacote de execução.

Os prompts duplicados de conferência final e atualização documental devem ser consolidados, evitando executar a mesma atividade duas vezes.

## 18.2. Ordem de trabalho sugerida

1. Conferência final de nomenclatura.
2. Conferência das decisões com a implementação atual.
3. Atualização documental dos status de Ticket.
4. Auditoria técnica da lógica automática de Ticket.
5. Definição e aprovação da matriz de precedência.
6. Implementação da lógica automática, após aprovação.
7. Auditoria e plano de Serviços Realizados.
8. Implementação de Serviços Realizados, após autorização.
9. Manual Técnico, com base no estado real atualizado do projeto.

A sequência poderá ser ajustada conforme dependências e decisões.

---

# 13. Referências visuais e identidade

A identidade visual do Lufus deve ser preservada.

A referência Zendesk foi escolhida exclusivamente para avaliar:
- Hierarquia tipográfica.
- Tamanhos e pesos de fonte.
- Dimensões e proporções.
- Espaçamentos.
- Larguras e alturas.
- Proporções de cards, campos e tabelas.

Não copiar a identidade visual do Zendesk.

Preservar:
- Paleta.
- Cores.
- Gradientes.
- Logo.
- Estilo dos componentes.
- Bordas.
- Sombras.
- Personalidade visual do Lufus.

Observações visuais já registradas para revisão posterior:
- Tipografia dos dashboards parece pequena.
- A coluna lateral pode precisar de ajuste de largura.
- Cards de desenvolvimento pessoal devem permanecer empilhados verticalmente.

Esses pontos não estão autorizados para alteração imediata. (Atualização de 08/12/2026: a tipografia foi tratada pelo padrão tipográfico global abaixo.)

## Padrão tipográfico global (08/12/2026)

Aplicado à aplicação inteira, com tokens centralizados em variáveis CSS no `:root` (famílias, tamanhos, pesos, alturas de linha e letter-spacing). Os tamanhos receberam aumento aproximado de 3% sobre a base.

Famílias:
- `--font-display`: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif — títulos e destaques.
- `--font-sans`: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif — corpo, formulários e UI.
- `--font-mono`: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace — IDs, códigos e protocolos.

| Elemento | Base | Ajustado | Peso | Altura de linha | Letter-spacing |
|---|---|---|---|---|---|
| KPI / números de destaque | 28px | 28,8px | 700 | 1.2 | -0.02em |
| H1 | 22px | 22,7px | 700 | 1.3 | -0.015em |
| H2 | 18px | 18,5px | 600 | 1.35 | -0.01em |
| H3 | 16px | 16,5px | 600 | 1.4 | -0.005em |
| H4 | 14px | 14,4px | 600 | 1.4 | — |
| Corpo / inputs | 13,5px | 13,9px | 400 | 1.5 | — |
| Tabelas / menus / botões | 13px | 13,4px | 400 ou 500 | 1.45 | — |
| Labels | 12px | 12,4px | 600 | 1.3 | 0.01em |
| Badges / metadados / datas | 11px | 11,3px | 600 | 1.2 | 0.03em |

- `font-variant-numeric: tabular-nums` em IDs, protocolos, datas e horários, contadores, valores de SLA, indicadores e células de tabela.
- A identidade visual (paleta, gradientes, logo, componentes, bordas, sombras) e a estrutura das telas são preservadas; os espaçamentos não foram aumentados.
- A fonte da marca (Bebas Neue) não faz parte desta escala e foi mantida.

---

# 13. Pendências consolidadas

| Código/assunto | Situação |
|---|---|
| M-01 — armazenamento dos status de Ticket | Pausado |
| M-16/M-17 — perfil e função únicos | Pausado |
| Matriz completa de precedência dos Tickets | Pendente |
| Comportamento de Ticket sem Demandas | Pendente de consolidação técnica |
| Associação técnica do Checklist de Demandas à atribuição | Pendente |
| Seed de dados | Sem autorização |
| Alterações estruturais no banco | Sem autorização |
| Exportação de relatórios gerais | Fora do escopo atual |
| Local de acesso ao catálogo na navegação do Supervisor | Adiado |
| Página inicial do Supervisor | Adiada |
| Localização definitiva das telas administrativas do catálogo | Adiada |
| Responsável por definir o perfil de acesso no cadastro (Administrador ou Gerente — RN P-01) | Pendente |
| Campos cadastrais editáveis pelo Administrador | Pendente |
| Movimentação de atendente entre equipes pela Alocação do Gerente versus regra do Supervisor da equipe de origem | Pendente |
| Área de Auditoria — itens listados na seção "Atualização de escopo — 08/12/2026" | Pendente |
| Canais de contato reais do suporte (página Ajuda) | Pendente — dados não fornecidos |
| Nova equipe da Central de Atendimento (autorizada em 08/12/2026) | Pendente — dados não fornecidos: nome, se é protegida como Triagem e Validação, atendentes, Supervisor e relação organizacional com a fila Vencida |
| Reinserção na fila Vencida / reinício do SLA após reencaminhamento | Pendente — não definido (§8.5) |

Resolvidos e retirados desta tabela em 08/12/2026 (PA-4): atribuição direta pela Triagem (encerrada, §8.4); redistribuição e transferência (definidas, §8.4); criação do registro do Checklist, reassunção pelo mesmo atendente e consulta e edição de registros anteriores (§12.5 e §12.7).

Resolvido e retirado desta tabela em 08/12/2026 (PA-12): localização de Wiki e Ajuda na navegação e perfis com acesso (ver "Navegação, Recursos e Configurações").

---

# Atualização de escopo — 08/12/2026

Decisões posteriores à consolidação deste documento. Prevalecem sobre a lista "Fora do escopo da integração atual" na versão anterior. Decisão funcional não autoriza, por si só, alterações no banco, migrations ou backend.

## Administração de usuários — obrigatória (Administrador)

Escopo:
- Criar usuários.
- Consultar usuários.
- Editar dados cadastrais.
- Inativar e reativar usuários.

Regras já documentadas que se aplicam (RN §8.3 e §8.5; seções 5.1 e 5.2 deste documento):
- Nome de usuário gerado automaticamente no padrão `nomeSobrenomeNNN`, com numeração sequencial global; o número de conta inativada fica reservado e nunca é reutilizado.
- Perfil de acesso obrigatório no cadastro; a função operacional pode começar vazia.
- O usuário começa como Não alocado.
- Não é possível inativar usuário com Demandas ativas atribuídas; elas precisam ser resolvidas ou transferidas antes.
- Na reativação, o usuário volta sem função operacional, os vínculos anteriores não são restaurados, o perfil anterior é mantido e o identificador não é reutilizado.
- Não existe exclusão definitiva; utiliza-se inativação.

Permanecem fora do escopo (seção 4.1): senha, redefinição de senha, primeiro acesso e o e-mail automático de primeiro acesso previsto na RN §8.3.

## Alocação de usuários — obrigatória (Gerente)

- Separada do cadastro administrativo.
- Ações: Alocar função (usuário Não alocado) e Editar alocação (usuário com função), conforme a seção 5.4.
- Descrições da coluna Departamento / Equipe conforme a seção 5.3.
- Respeitar as regras já aprovadas de departamento, equipe, função operacional e escopo de supervisão (RN §5.5, §7, §8.6, §8.7 e §9.1; seções 6.3 e 6.4).

## Área de Auditoria — obrigatória (Administrador)

Requisitos documentados:
- Acesso exclusivo do Administrador; Gerente e Supervisor não acessam a área geral de auditoria (RN §10.2 e §13).
- Conteúdo: registros de acesso, histórico de alterações e auditoria operacional (RN §10.2).
- Cada registro identifica responsável, data, horário, operação, entidade afetada e, quando aplicável, valores anteriores e novos (RN §10.2 e §13).
- Filtros previstos: período, usuário, tipo de evento e módulo (RN §10.2).
- Devem ser registradas: alterações de perfil, função e alocação; operações administrativas e operacionais; atribuições, transferências, desatribuições, mudanças de status, justificativas e validações (RN §13); redistribuições (RN §5.3); mudança de função com as Demandas desatribuídas (RN §5.5); inclusão, marcação, desmarcação, exclusão, restauração e encerramento de Serviços Realizados (seção 12.7).
- Registros não são editados nem excluídos (RN §14; seção 12.7).
- Referência visual: protótipo `administra_o_auditoria_e_registros`, com busca, filtro de módulo, colunas Data e hora, Usuário, Evento, Módulo / Registro e Inspeção, e painel de detalhes do evento.

Pendências da Área de Auditoria:
1. Lista fechada de tipos de evento e de módulos do filtro (as fontes definem categorias, não uma lista; o protótipo mostra apenas Usuários, Perfis de Acesso e Configurações de SLA).
2. Registros de acesso dependem de autenticação, que está fora do escopo: definir o que será registrado nesta entrega.
3. Se a auditoria geral reúne também os eventos de Tickets e Demandas (`historico_fluxo`, `atribuicao_demanda`) ou apenas eventos administrativos.
4. Conteúdo do campo Metadados do painel de detalhes.
5. Origem técnica dos registros na API e no banco (sem autorização de alteração estrutural).

## Wiki — nova solicitação de escopo

- Página Wiki com apenas um estado vazio exibindo "Em breve".
- Localização e acesso definidos pela PA-12 (08/12/2026): grupo Recursos da barra lateral, para os seis perfis autenticados.

## Ajuda — nova solicitação de escopo

- Página de Ajuda com os canais de contato do suporte.
- Os dados reais de contato não estão documentados no projeto. Os endereços existentes são fictícios (`suporte@empresa.com.br` nos dados simulados e `suporte@demo.local` no banco de demonstração) e não devem ser apresentados como canais reais.
- O horário "Seg–Sex, 08h às 18h" refere-se ao cálculo do SLA e não foi definido como horário de atendimento.
- Localização e acesso definidos pela PA-12 (08/12/2026): grupo Recursos da barra lateral, para os seis perfis autenticados, somente após o login.
- Pendente (PA-11): e-mail, telefone, horário de atendimento e demais canais.

## Navegação, Recursos e Configurações — PA-12 (08/12/2026)

- Menu lateral: exibe somente as áreas que o usuário pode acessar, sem itens bloqueados com cadeado. A regra é a mesma dos controles de acesso das rotas, que continuam impedindo o acesso direto pela URL. Ocultar uma área não autoriza nem bloqueia funcionalidades.
- Grupo **Recursos** na barra lateral, abaixo da navegação principal e acima do painel de SLA, com **Wiki** (`/wiki`, ícone `menu_book`) e **Ajuda** (`/ajuda`, ícone `help_outline`). Não são áreas operacionais.
- Wiki e Ajuda: disponíveis aos seis perfis autenticados (Administrador, Gerente, Supervisor, Atendente Técnico, Atendente de Triagem e Usuário não alocado). A Ajuda exige autenticação; não há acesso público antes do login.
- **Configurações** pessoais (`/conta/configuracoes`): acesso pelo ícone de engrenagem no canto inferior direito, para todo usuário autenticado. Categorias: Conta e segurança, Aparência, Acessibilidade, Notificações e Preferências de navegação. Cada usuário altera somente as próprias preferências. Meu Perfil continua sendo a consulta dos dados pessoais e profissionais; a Administração mantém o gerenciamento do sistema.

## Conflitos documentais

| Conflito | Situação |
|---|---|
| Lista "Fora do escopo da integração atual" excluía CRUD de contas, alocação administrativa e auditoria geral | Resolvido em 08/12/2026: as três funcionalidades são obrigatórias |
| CRUD de departamentos, equipes, perfis e permissões | Mantido fora do escopo, conforme a lista atual |
| RN §8.3 prevê e-mail automático de primeiro acesso no cadastro; e-mails e primeiro acesso estão fora do escopo | Resolvido pelas exclusões já documentadas: o cadastro não envia e-mail nesta entrega |
| Quem define o perfil de acesso no cadastro: Administrador (Documento Mestre original, Parte 4) ou Gerente (decisão posterior) — RN P-01 | Pendente |
| Seção 5.4 inclui movimentação entre departamentos e equipes em Editar alocação; RN §9.1 diz que o Gerente não retira atendentes de equipes e que somente o Supervisor da equipe de origem movimenta o atendente para fora dela | Pendente |
| Especificação v1.1 §8 não admite telas não previstas; Wiki e Ajuda não constam das referências | Registrado: Wiki e Ajuda são novas solicitações de escopo |
| RN §12.1 (Administração visível e bloqueada) e tela 16 (áreas bloqueadas para o usuário não alocado) | Resolvido em 08/12/2026 (PA-12): o menu exibe somente as áreas acessíveis; o acesso continua protegido nas rotas |
| Registros de acesso (RN §10.2) dependem de autenticação, fora do escopo | Pendente |

---

# 13. Diretriz final para Claude Code

Antes de qualquer tarefa, Claude deve:

1. Ler este documento e as especificações diretamente relacionadas à tarefa.
2. Examinar a implementação atual.
3. Identificar o que já existe.
4. Identificar divergências entre código e decisão aprovada.
5. Não duplicar estruturas ou funcionalidades existentes.
6. Não presumir que uma regra aprovada já esteja implementada.
7. Não tratar propostas como decisões.
8. Não alterar partes fora do escopo.
9. Apresentar diagnóstico e plano antes de executar tarefas com impacto estrutural.
10. Relatar arquivos alterados, testes, limitações e pendências.

**A autorização de uma análise não significa autorização de implementação.**

**A autorização de uma implementação frontend não significa autorização para alterar backend, banco de dados ou migrations.**

---

# 13. Encerramento

Este documento reúne as decisões consolidadas até 08/12/2026 e deve ser utilizado como referência central para as próximas atividades do Lufus Helpdesk.

As especificações individuais continuam importantes e devem acompanhar os prompts das tarefas correspondentes.

O objetivo é preservar as decisões, impedir regressões de regras já definidas, evitar duplicidade de implementação e permitir que o desenvolvimento avance por etapas controladas.