# LUFUS HELPDESK
# Registro das Decisões — Revisão de Consistência

**Data de consolidação:** 08/12/2026  
**Projeto:** Lufus Helpdesk  
**Finalidade:** registrar decisões específicas, correções, substituições e pendências identificadas durante a revisão de consistência do projeto.

Este registro complementa o Documento Mestre. O Documento Mestre reúne a especificação consolidada; este arquivo mantém o histórico das decisões que corrigem, detalham ou substituem definições anteriores.

## 1. Critérios de leitura

- **Confirmada:** decisão expressamente aprovada.
- **Substituída:** definição anterior que não deve mais orientar o projeto.
- **Pendente:** questão ainda sem decisão.
- **Proposta técnica:** alternativa discutida, sem autorização de implementação.

Uma decisão funcional não representa, por si só, autorização para alterar código, banco de dados, migrations ou backend.

---

## 2. Situação dos usuários e nomenclatura organizacional

### 2.1. Termos confirmados

| Contexto | Termo |
|---|---|
| Usuário sem função operacional | Não alocado |
| Categoria de perfil | Sem perfil de acesso |
| Ausência de vínculo organizacional | Sem vínculo |
| Ticket ou Demanda sem responsável | Não atribuído |
| Código interno da situação de usuário | `nao-alocado` |

**Distinção confirmada:** “Não alocado” descreve a situação organizacional de um usuário. “Não atribuído” descreve a ausência de responsável por um Ticket ou uma Demanda.

### 2.2. Vocabulário organizacional

| Termo | Uso confirmado |
|---|---|
| Supervisor | Responsável pela supervisão de uma equipe, conforme seu escopo |
| Supervisor de departamento | Supervisor com escopo de departamento |
| Membros | Atendentes Técnicos e Supervisores de uma equipe |
| Técnicos | Exclusivamente Atendentes Técnicos |
| Usuários vinculados | Gerenciamento e Administração de Departamentos |
| Usuários associados (n) | Detalhes do Departamento, com listagem individual |

Não existe vínculo administrativo separado do vínculo operacional. O usuário começa como Não alocado e passa a integrar a estrutura quando o Gerente realiza a alocação.

### 2.3. Descrições de vínculo

| Situação | Descrição |
|---|---|
| Atendente Técnico sem equipe | Sem Equipe vinculada (obrigatória) |
| Atendente Técnico com vínculo obrigatório | Nome da equipe correspondente (obrigatório) |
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

### 2.4. Ações de alocação

- Usuário Não alocado: ação **Alocar função**.
- Usuário com função operacional: ação **Editar alocação**.
- Editar alocação concentra mudança de função, movimentação entre departamentos/equipes, alteração do escopo de supervisão e conclusão de vínculos obrigatórios.
- Não criar botões separados para cada tipo de alteração.

---

## 3. Estrutura organizacional

### 3.1. Hierarquia confirmada

**Operação → Departamento → Equipe**

Departamento protegido:
- Central de Atendimento.

Equipes padrão e protegidas:
- Triagem.
- Validação.

### 3.2. Perfis e funções

Função operacional e perfil de acesso são conceitos distintos.

Funções consideradas:
- Administrador.
- Gerente.
- Supervisor.
- Atendente de Triagem.
- Atendente Técnico.

“Não alocado” é uma situação organizacional, não um perfil.

**Pendente:** a proposta de limitar cada usuário a um perfil de acesso e uma função operacional ainda não foi confirmada (M-16/M-17).

### 3.3. Capacidade das equipes

Decisões confirmadas:
- Existe limite de demandas simultâneas por equipe.
- O limite se aplica aos Atendentes Técnicos da equipe.
- Não existe limite individual por atendente.
- Supervisores são isentos do limite.
- Supervisores não entram na contagem da capacidade técnica.

A necessidade futura de um campo de capacidade na tabela de equipe foi aprovada conceitualmente, mas não há autorização para implementar alteração estrutural.

---

## 4. Tickets

### 4.1. Conceito e responsabilidade

- Ticket representa a solicitação principal recebida pelo sistema.
- Solicitantes não acessam a plataforma; solicitações chegam por e-mail.
- A Central de Atendimento acompanha o Ticket durante todo o ciclo de vida.
- Um Ticket pode possuir zero, uma ou várias Demandas.
- A fila da Triagem é compartilhada; todos os atendentes de Triagem visualizam os Tickets.
- Um atendente pode assumir um Ticket, inclusive quando ele já estiver atribuído a outro atendente.
- O Ticket continua visível para a equipe, com indicação do responsável atual.
- O Ticket permanece na Central; somente as Demandas são encaminhadas às equipes técnicas.
- O responsável permanece associado ao Ticket até que outro atendente de Triagem assuma.
- O histórico de responsáveis deve ser preservado.

Nomenclatura:
- Ação: **Assumir Ticket**.
- Relação: **Responsável pelo Ticket**.
- Indicador na fila: **Em atendimento**.

A estrutura de responsável atual e histórico foi aprovada conceitualmente. Antes de qualquer alteração técnica, deve-se conferir se já existe implementação equivalente para evitar duplicidade.

### 4.2. Status aprovados

| Status | Significado |
|---|---|
| Na fila | Ticket recebido e aguardando análise da Central |
| Em triagem | Central iniciou a análise |
| Demandas geradas | Demandas criadas, mas ainda não encaminhadas |
| Distribuído | Demandas encaminhadas aos departamentos/equipes |
| Em andamento | Trabalho técnico em andamento |
| Em validação | Demandas aguardando validação da Central |
| Encerrado | Ticket encerrado pela Triagem após todas as Demandas finalizadas (08/12/2026) |
| Cancelado | Fluxo encerrado sem conclusão do serviço solicitado |

“Na fila” foi escolhido em vez de “Em espera”. “Demandas geradas” foi escolhido em vez de “Desmembrado” ou “Subdividido”.

### 4.3. Status inicial nulo

Decisão confirmada:
1. Ticket recém-criado pode permanecer com status `NULL`.
2. A interface apresenta **Sem status**, em cinza.
3. Quando o Ticket entra efetivamente na fila da Central, passa a **Na fila**.
4. `NULL` representa ausência de valor; não é um status e não deve gerar registro fictício.

### 4.4. Regras automáticas confirmadas

- Se pelo menos uma Demanda estiver **Em atendimento**, o Ticket fica **Em andamento**, mesmo que outras estejam aguardando validação.
- Se todas as Demandas estiverem aguardando validação, o Ticket fica **Em validação**.
- Se uma Demanda retornar da validação para **Em revisão**, o Ticket volta para **Em andamento**.
- ~~Se todas as Demandas estiverem concluídas e validadas, o Ticket fica **Encerrado**.~~ **Substituída em 08/12/2026** (ver 4.6 e seção 14): o Ticket permanece **Em andamento** até a Triagem executar **Encerrar ticket**.
- Se todas as Demandas forem canceladas e validadas, o Ticket fica **Cancelado**.

**Pendente:** precedência completa para todas as combinações possíveis de status e comportamento de Tickets sem Demandas. Não inferir regras ausentes.

### 4.5. Cancelamento

- Cancelamento exige justificativa.
- A Central pode cancelar antes de qualquer Demanda ser encaminhada.
- Após a distribuição, a Central não pode cancelar o Ticket por esse caminho.
- Se o solicitante desistir após o início do serviço, o atendente registra a justificativa e encaminha a Demanda para validação.
- A Demanda recebe status **Cancelado** somente após aprovação da Central.
- Se todas as Demandas forem canceladas e validadas, o Ticket passa a **Cancelado**.
- **Encerrado** significa serviço concluído; **Cancelado** significa fluxo encerrado sem conclusão do serviço solicitado.
- Tickets encerrados ou cancelados não são reabertos.
- Justificativas permanecem no histórico.

### 4.6. Encerramento e cancelamento do Ticket — revisão do Lote 1 (08/12/2026)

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

## 5. Demandas

### 5.1. Status confirmados

| Status | Significado |
|---|---|
| Pendente | Aguardando início ou reconhecimento do atendimento |
| Pendente em atendimento | Retirada de um atendente e devolvida à fila da equipe; também após transferência pelo Técnico, envio para a fila pelo Supervisor e mudança de função (PA-4, 5.3) |
| Em atendimento | Sob responsabilidade de um atendente |
| Aguardando validação | Trabalho enviado à Central |
| Em revisão | Retornada pela Central para correção |
| Encerrada | Resolução validada |
| Cancelado | Desistência validada pela Central ou cancelamento direto pela Central |
| Vencida | SLA expirado; Demanda na fila Vencida da Central (não finalizadora) — 08/12/2026 |

`Pendente em atendimento` é um status distinto, aprovado para diferenciar uma Demanda que já teve trabalho iniciado e retornou à fila de uma Demanda nova.

### 5.2. Validação

- O atendente finaliza o trabalho e envia a Demanda para validação.
- A Central pode aprovar ou devolver para revisão.
- A aprovação encerra a Demanda.
- A devolução exige opinião/justificativa.
- A conclusão de itens do Checklist não encerra automaticamente a Demanda.

### 5.3. Redistribuição e transferência

- O histórico é preservado.
- O novo responsável pode consultar os registros anteriores.
- O SLA continua correndo, sem reiniciar.
- Equipe e departamento são atualizados conforme o destino.
- A capacidade da equipe de destino deve ser validada. (PA-4, P7: somente quando há um atendente de destino; ver abaixo.)
- Não existe limite individual por atendente.
- Supervisor é isento do limite da equipe.
- Supervisor pode encaminhar para um atendente específico ou para a fila da equipe, respeitando escopo e capacidade.
- Atendente Técnico pode transferir para outra equipe sem aprovação do Supervisor, mas não pode indicar um atendente específico no destino; a Demanda entra na fila da equipe de destino.

#### Redistribuição, transferência e mudança de responsável — PA-4 (08/12/2026)

Legenda: **[Existente]** regra aprovada antes da PA-4 · **[PA-4]** decisão aprovada na PA-4 (08/12/2026; respostas P, Q, R e S) · **[Conclusão]** decorre das regras existentes, sem decisão nova.

**Regras comuns a todas as operações**
- [Existente] O SLA não reinicia.
- [Existente] Histórico de atribuições, assentamentos e registros do Checklist são preservados; o novo responsável consulta os registros anteriores.
- [Existente] Toda operação é registrada no histórico e na auditoria (RN §13).
- [Existente] O responsável anterior deixa de contar a Demanda no limite simultâneo. O Supervisor é isento do limite.
- [PA-4] A capacidade só é validada quando há um atendente de destino (limite da equipe de destino). O envio para uma fila não valida capacidade; o limite é aplicado quando um Técnico assume a Demanda (P7).
- [PA-4] Quando a operação encerra a participação do responsável, aplica-se o modal Confirmar encaminhamento e a finalização do registro individual do Checklist (9.4).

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
- Exceção mantida: o encaminhamento da Central a um atendente específico na fila Vencida (5.4).

**6. Demanda que precisa ir para outro departamento** — [PA-4] Q2, R4 e S1
- Não há operação adicional da Central para isso. O caminho é a transferência pelo Técnico ou o cancelamento pela Central com a criação de uma nova Demanda no Ticket.
- Orientação operacional, sem bloqueio técnico: criar a nova Demanda antes de cancelar a anterior. O aviso do último cancelamento está em 4.6.

**7. Mudança de função com Demandas ativas** — [Existente] RN §5.5, detalhada pela PA-4 (R5, S2 e S3)
- Aplica-se ao Atendente Técnico e ao Supervisor que tenha assumido Demandas, **somente** quando a nova função retira a capacidade de atender Demandas. Se a mudança mantiver essa capacidade, nada é desatribuído.
- Todas as Demandas não finalizadas do usuário são desatribuídas, inclusive as Aguardando validação.
- As Demandas retornam sem responsável à fila de origem, com status Pendente em atendimento.
- Se a Central devolver para revisão uma Demanda que estava Aguardando validação, ela estará na fila, sem responsável.
- [Conclusão — a confirmar na IS-6] Como a Central ainda pode decidir a validação, a Demanda Aguardando validação permanece na validação, sem responsável, até a decisão; se for devolvida, vai para a fila como Pendente em atendimento.
- Os registros de Checklist ainda abertos são finalizados automaticamente, sem modal: itens PENDENTE passam a ABANDONADO e é registrado o evento Encerramento.
- As Demandas não são encerradas nem excluídas; SLA, histórico e assentamentos são preservados.
- [Existente] RN §5.1: a transferência organizacional do atendente entre equipes não é mudança de função; as Demandas o acompanham e nenhum registro é finalizado.

### 5.4. Fila Vencida da Central — revisão do Lote 1 (08/12/2026)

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
- [PA-4, P9] O encaminhamento a um atendente específico nesta fila é a única atribuição direta pela Central; não há atribuição direta geral pela Triagem (5.3).
- [PA-4, Q6] O vencimento finaliza automaticamente, sem modal, o registro de Checklist ainda aberto do responsável (9.4).
- **Limitação conhecida:** cada Demanda entra na fila Vencida uma única vez. Como o SLA não reinicia na redistribuição, uma Demanda reencaminhada continua com o prazo vencido. Regra de reinserção ou de reinício do SLA ainda não definida.

---

## 6. Prioridades

Prioridades oficiais das Demandas:
1. Crítica.
2. Alta.
3. Média.
4. Baixa.

- A prioridade da Demanda é independente da prioridade do serviço no Catálogo.
- A prioridade do Ticket é derivada automaticamente da maior prioridade entre suas Demandas.
- Se a prioridade de uma Demanda mudar, a prioridade do Ticket deve ser recalculada.
- Ticket sem Demanda possui prioridade `NULL`, apresentada como **Sem prioridade**.
- A prioridade do serviço no Catálogo é utilizada somente para ordenar serviços dentro do Checklist.

---

## 7. SLA

Decisões confirmadas:
- SLA somente para resolução; não há SLA de primeira resposta nesta entrega.
- Cálculo por tipo de serviço e prioridade.
- A versão ativa na criação da Demanda é a referência para seu cálculo.
- O SLA começa na data de criação, respeitando o horário de funcionamento.
- Horário: segunda a sexta, das 08h às 18h.
- Não há desconto de feriados.
- Demanda criada fora do horário começa no próximo período de funcionamento.
- Redistribuição e revisão não reiniciam o SLA.
- Acompanhar início, prazo final, tempo consumido, situação, aviso de 80% e vencimento.
- Indicadores: Dentro do prazo, Próximo do vencimento e Vencido.
- Configuração avançada de prazos, calendário, autoria de versão e restauração de padrão é demonstrativa ou fora da implementação obrigatória atual.
- Não importar feriados automaticamente.
- `prazo_primeira_resposta` está defasado: não utilizar, não copiar o prazo de resolução e não criar SLA de primeira resposta.

### 7.1. Indicadores de tempo — revisão do Lote 1 (08/12/2026)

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

---

## 8. Histórico, justificativas e identificadores

- Justificativas e opiniões de validação são armazenadas em `historico_fluxo.descricao`, identificadas pelo tipo de evento.
- Preservar autor, data/hora e relação com Ticket ou Demanda.
- Alterações de status são registradas em `historico_fluxo.descricao` com padrão textual, por exemplo: `Status alterado: Pendente → Em atendimento`.
- Não criar campos separados para status anterior e novo status nesta revisão.
- O registro mais recente em `atribuicao_demanda` indica equipe, departamento e responsável atuais; registros anteriores permanecem.
- Banco mantém IDs numéricos.
- Apresentação formatada: Ticket `TK-0042`; Demanda `DM-0042`.
- Não criar coluna duplicada para armazenar a versão formatada.
- Códigos de referência podem ser gerados pela API a partir do nome; não são identificadores persistentes.
- Para esta entrega, utilizar convenção de horário local brasileiro, documentando a limitação do banco sem timezone.

---

## 9. Checklist e Serviços Realizados

### 9.1. Correção conceitual fundamental

**Há uma única funcionalidade chamada Checklist. Serviços Realizados é um tipo de item dentro do Checklist.**

A formulação anterior que separava “Checklist de Demandas” e “Serviços Realizados” como funcionalidades distintas está substituída.

### 9.2. Estrutura confirmada

**Uma Demanda → vários checklists independentes → um por responsável que assumir o atendimento.**

- Cada responsável possui seu próprio checklist.
- A redistribuição preserva o checklist anterior.
- O novo responsável pode criar seu próprio checklist.
- Itens anteriores não são copiados automaticamente.
- Itens concluídos permanecem no checklist original.
- O novo responsável decide quais atividades pendentes deseja continuar.
- Para continuar uma atividade, cria novo item equivalente no próprio checklist.
- ~~Quando a continuidade de item pendente é substituída por novo registro, o item anterior passa a `ABANDONADO`.~~ **Substituída em 08/12/2026 (PA-4, Q7):** ao finalizar o registro individual, os itens ainda `PENDENTE` passam a `ABANDONADO` (9.4).
- Descrições iguais podem ocorrer em registros independentes.
- Autoria e histórico são preservados.
- O identificador do checklist não pode depender exclusivamente do ID da Demanda.
- Seeder e testes devem aceitar vários checklists por Demanda.
- Checklist não encerra automaticamente a Demanda.

### 9.3. Estados dos itens

| Estado | Significado |
|---|---|
| `PENDENTE` | Atividade ainda não concluída |
| `CONCLUIDO` | Atividade concluída |
| `ABANDONADO` | Atividade pendente no momento da finalização do registro individual (PA-4, 08/12/2026; redação anterior: "Atividade não finalizada pelo responsável anterior") |

### 9.4. Serviços Realizados como tipo de item

- A seção aparece nos Detalhes da Demanda, dentro do Checklist.
- A seção é recolhível e inicialmente recolhida.
- Registros são agrupados pelo responsável.
- Registro atual é identificado como Registro atual.
- Registros anteriores são identificados como Somente leitura.
- Registro atual aparece primeiro; anteriores do mais recente para o mais antigo.
- Perfis com permissão de visualizar detalhes da Demanda podem visualizar a seção.
- O responsável atual interage somente com seu próprio registro.

Inclusão:
- Origem: Catálogo de serviços.
- Busca `Buscar serviço...`, sugestões dinâmicas e seleção de um serviço por vez.
- Enter adiciona o serviço e abre nova linha.
- Perda de foco salva conteúdo não vazio como nova ação.
- Serviços são salvos automaticamente.
- Não permitir serviços ativos duplicados no mesmo registro.
- Serviço excluído pode ser adicionado novamente como nova ação.

Cadastro de serviço não encontrado:
- Mostrar `Cadastrar novo serviço: [nome]`.
- Cadastro imediato, sem aprovação.
- Serviço fica disponível no catálogo.
- Começa como Pendente de classificação.
- Supervisor classifica posteriormente.

Marcação:
- Dois estados operacionais: marcado e desmarcado.
- Interface do atendente utiliza marcador visual sem texto de status.
- Terminologia documental: Realizado e Não realizado.
- Responsável atual pode marcar/desmarcar os serviços do próprio registro enquanto estiver responsável.
- Supervisor, quando assumir a Demanda, segue as mesmas regras.
- Gestão visualiza, mas não desmarca.
- Autoria e data/hora de marcação/desmarcação são registradas automaticamente.

Exclusão:
- Exclusão lógica, nunca física.
- Responsável atual pode excluir os próprios serviços enquanto estiver responsável.
- Serviços marcados também podem ser excluídos antes do encaminhamento ou redistribuição.
- Gestão não exclui.
- Registrar autor e data/hora.
- Mostrar temporariamente Desfazer; desfazer restaura.
- Sem desfazer, exclusão permanece na auditoria.
- Se todos os itens forem excluídos, o registro deixa de aparecer operacionalmente, mas eventos permanecem na auditoria.

Encaminhamento/redistribuição:
- Modal de confirmação obrigatório, inclusive dentro da mesma equipe e sem serviços registrados.
- Título: `Confirmar encaminhamento`.
- Mostrar resumo dos serviços, itens marcados/desmarcados ou aviso de que nenhum serviço foi registrado.
- Ações: Voltar e Confirmar.
- Confirmar finaliza o registro atual, torna-o permanentemente somente leitura e prossegue com o fluxo normal.
- Marcar serviço não é confirmação definitiva; a confirmação ocorre no encaminhamento/redistribuição.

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

Novo responsável:
- Consulta registros anteriores em modo somente leitura.
- Novo registro independente só é criado ao adicionar o primeiro serviço.
- [PA-4, Q8] Inclui o mesmo atendente ao reassumir a Demanda ou ao voltar a trabalhar após a revisão: cria um novo registro independente. Nenhum registro anterior é reaberto ou copiado.
- Serviços anteriores não são copiados.
- Serviços marcados e desmarcados permanecem no histórico.
- Concluídos mantêm aparência visual de conclusão; não concluídos aparecem dessaturados e sem sublinhado.
- Não criar status textual adicional para serviços não concluídos.

Catálogo:
- Nome: Catálogo de serviços.
- Categorias são chamadas Grupos de serviços.
- Grupos de serviços são independentes da classificação das Demandas.
- Supervisor cria grupos, classifica/reclassifica serviços, corrige nomes, unifica duplicados, inativa e reativa serviços/grupos.
- Novo serviço gera notificação ao Supervisor responsável pelo departamento da Demanda; pode indicar Serviço pendente de classificação; acesso ao catálogo é link dentro da notificação.
- Classificação retroativa preserva autoria, datas e histórico.
- Na unificação, um serviço permanece como principal; registros históricos passam a apresentar o nome principal, preservando autoria, datas e histórico.
- Serviços inativos não aparecem em novas buscas, mas permanecem em registros e relatórios antigos.
- Grupo inativo torna serviços indisponíveis para novas inclusões.
- Reativação do grupo respeita o estado individual de cada serviço.
- Não excluir grupo com serviços associados; reclassificar serviços antes; grupo vazio pode ser excluído.

Produtividade:
- Gestão acompanha produtividade por profissional e grupo de serviços, quantidade e identificação de serviços concluídos, frequência por profissional, totais por grupo, serviços mais frequentes e distribuição entre grupos.
- Crédito pertence à pessoa que marcou o serviço como concluído.
- Só contam serviços concluídos e preservados no registro no momento do encaminhamento/redistribuição.
- Serviços excluídos antes da confirmação não entram nos relatórios.
- Filtros: Hoje, Últimos 7 dias, Este mês, Mês anterior e Período personalizado.
- Exportação PDF e Excel foi aprovada para os relatórios de produtividade de Serviços Realizados; não amplia a exportação para relatórios gerais.
- Relatórios utilizam a classificação atual do Catálogo, refletindo reclassificações e unificações retroativamente.

Auditoria:
- Registrar inclusão, marcação, desmarcação, exclusão, restauração e encerramento.
- Preservar autoria, data/hora e histórico.
- Registros permanecem após encerramento da Demanda.
- Gestão pode consultar registros históricos e utilizá-los em relatórios.
- Não realizar exclusão física.

### 9.5. Pontos pendentes do Checklist

1. ~~Criação automática quando o atendente assume ou criação manual.~~ **Resolvido:** o registro é criado ao incluir o primeiro serviço (9.4; confirmado na revisão do Lote 1).
2. ~~Comportamento quando o mesmo atendente assume novamente a Demanda.~~ **Resolvido (PA-4, Q8):** novo registro independente; o anterior permanece finalizado.
3. ~~Permissão de consulta dos checklists anteriores.~~ **Resolvido:** consulta em modo somente leitura (9.4).
4. ~~Permissão de edição de checklists anteriores.~~ **Resolvido:** registros finalizados são permanentemente somente leitura, inclusive para a Gestão (9.4; PA-4).
5. Associação técnica do checklist ao registro de atribuição da Demanda. **Pendente.**

### 9.6. Propostas técnicas não confirmadas

- Campos específicos de checklist/item, além dos que já existem.
- Estrutura definitiva de tabelas e relacionamentos.
- Uso de `ATENDENTE` e `IA` como valores de origem no banco.
- Estratégia de exclusão lógica e triggers.
- Qualquer migration ou alteração de schema.

A criação por IA não será implementada agora.

---

## 10. Convenção global de valores nulos

`NULL` pode representar ausência válida. A interface deve usar indicação contextual e neutra, geralmente em cinza.

| Contexto | Representação |
|---|---|
| Status ausente | Sem status |
| Categoria ausente | Não categorizado |
| Informação ainda não confirmada | Não confirmado |
| Responsável ausente | Não atribuído |
| Prioridade ausente | Sem prioridade |

Não criar valores artificiais, não converter ausência de confirmação em positivo/negativo e não presumir que todo `NULL` seja erro.

---

## 11. Decisões de modelagem (M-01 a M-31)

| Item | Decisão / situação |
|---|---|
| M-01 | Pausado: abordagem de armazenamento dos status de Ticket |
| M-02 | Confirmado: `Pendente em atendimento` como status distinto |
| M-04 | Confirmado: prioridades Crítica, Alta, Média e Baixa |
| M-05 | Confirmado: segunda a sexta, 08h–18h, sem desconto de feriados |
| M-06 | Confirmado: preservar tabelas atuais de SLA; não ampliar estrutura para autoria/default |
| M-08 | Confirmado: limite por equipe, sem limite individual; Supervisor isento |
| M-09 | Corrigido: Serviços Realizados é tipo de item do Checklist; não tratar como funcionalidade independente. A estrutura técnica deve respeitar múltiplos checklists por Demanda |
| M-10 | Confirmado: IDs numéricos formatados pela API/interface |
| M-11 | Confirmado conceitualmente: responsável atual do Ticket e histórico; conferir implementação antes de adicionar |
| M-12 | Confirmado: justificativas em `historico_fluxo.descricao` |
| M-16/M-17 | Pausado: perfil e função únicos por usuário |
| M-21 | Confirmado: Central de Atendimento; equipes Triagem e Validação |
| M-22 | Confirmado: opiniões de validação em `historico_fluxo.descricao` |
| M-23 | Confirmado: convenção de horário local brasileiro |
| M-25 | Confirmado: código de referência gerado pela API a partir do nome |
| M-26 | Confirmado: atribuição mais recente determina equipe/departamento/responsável |
| M-27 | Confirmado: SLA conforme data de criação e versão ativa na criação |
| M-28 | Confirmado: não utilizar SLA de primeira resposta |
| M-29 | Confirmado: prioridade do serviço apenas para ordenação dos serviços no Checklist |
| M-30 | Confirmado: mudança de status textual em `historico_fluxo.descricao` |

A aprovação conceitual não autoriza executar alterações no banco.

---

## 12. Escopo e restrições técnicas

- Autenticação real, recuperação, primeiro acesso, alteração real de senha, tokens e sessão autenticada não serão implementados nesta entrega; são conteúdo do curso.
- A identificação `X-Lufus-Usuario` e `GET /api/sessao` é mecanismo de demonstração, não autenticação.
- Reutilizar serviços e hooks existentes no frontend.
- Não criar novos serviços, hooks, handlers ou endpoints no frontend sem autorização expressa.
- Não inventar contratos de API nem duplicar regras de negócio no frontend.
- Preservar mocks para demonstração e testes.
- Não alterar banco, migrations, SQL, dumps, backend, dependências ou configurações sem autorização específica.
- Trabalhar na branch `casa`; preservar `main`; não realizar commits sem solicitação; não descartar alterações existentes.

---

## 13. Pendências registradas

| Assunto | Situação |
|---|---|
| M-01 — armazenamento dos status de Ticket | Pausado |
| M-16/M-17 — perfil e função únicos | Pausado |
| Matriz completa de precedência dos Tickets | Pendente |
| Comportamento de Ticket sem Demandas | Pendente de consolidação técnica |
| Associação técnica do Checklist à atribuição | Pendente |
| Seed de dados | Sem autorização |
| Alterações estruturais no banco | Sem autorização |
| Exportação de relatórios gerais | Fora do escopo atual |
| Local de acesso ao Catálogo na navegação do Supervisor | Adiado |
| Página inicial do Supervisor | Adiada |
| Localização definitiva das telas administrativas do Catálogo | Adiada |
| Responsável por definir o perfil de acesso no cadastro (RN P-01) | Pendente |
| Campos cadastrais editáveis pelo Administrador | Pendente |
| Movimentação de atendente pela Alocação do Gerente versus RN §9.1 | Pendente |
| Área de Auditoria: tipos de evento e módulos, registros de acesso, abrangência, metadados e origem técnica | Pendente (ver seção 16.3) |
| Canais de contato reais do suporte | Pendente — dados não fornecidos |
| Nova equipe da Central de Atendimento (autorizada em 08/12/2026) | Pendente — dados não fornecidos: nome, se é protegida como Triagem e Validação, atendentes, Supervisor e relação organizacional com a fila Vencida |
| Reinserção na fila Vencida / reinício do SLA após reencaminhamento | Pendente — não definido (5.4) |

Resolvidos e retirados desta tabela em 08/12/2026 (PA-4): atribuição direta pela Triagem (encerrada, 5.3); redistribuição e transferência (definidas, 5.3); criação do registro do Checklist, reassunção pelo mesmo atendente e consulta e edição de registros anteriores (9.4 e 9.5). Ver seção 14.

Resolvido e retirado desta tabela em 08/12/2026 (PA-12): localização de Wiki e Ajuda na navegação e perfis com acesso. Ver seção 16.8.

---

## 14. Registro de decisões substituídas e correções

| Definição anterior | Decisão atual | Efeito |
|---|---|---|
| Um único Checklist compartilhado por Demanda | Vários checklists independentes por responsável | Revisar modelo técnico, seed e testes antes de alterações |
| Checklist e Serviços Realizados como funcionalidades distintas | Serviços Realizados é tipo de item dentro do Checklist | Unificar a especificação funcional; evitar duplicidade |
| Tabela própria de Serviços Realizados como funcionalidade separada (M-09, proposta anterior) | Serviços Realizados integra os itens do Checklist | Revisar a proposta de armazenamento sem antecipar schema |
| “Em espera” como status inicial de Ticket | “Na fila” | Usar a nomenclatura aprovada |
| “Desmembrado” ou “Subdividido” | “Demandas geradas” | Usar a nomenclatura aprovada |
| Ticket sem status preenchido tratado como estado positivo/implícito | `NULL` apresentado como “Sem status” | Não criar status fictício |
| Cancelamento genericamente proibido após início do fluxo | Central pode cancelar antes da distribuição; após distribuição, desistência segue validação da Demanda | Aplicar a regra condicional mais recente |
| SLA de primeira resposta | Sem SLA de primeira resposta nesta entrega | Não utilizar `prazo_primeira_resposta` |
| CRUD administrativo de contas fora do escopo da integração (Documento Mestre, lista de exclusões) | Administração de usuários obrigatória nesta entrega (08/12/2026) | Implementar criação, consulta, edição cadastral, inativação e reativação |
| Alocação administrativa de usuários fora do escopo da integração | Alocação de usuários pelo Gerente obrigatória e separada do cadastro (08/12/2026) | Implementar Alocar função e Editar alocação |
| Auditoria geral fora do escopo da integração | Área de Auditoria obrigatória (08/12/2026) | Implementar conforme os requisitos documentados; pendências na seção 16.3 |
| Todas as Demandas concluídas e validadas → Ticket **Encerrado** automaticamente | Ticket permanece **Em andamento**; encerramento manual pela Triagem, habilitado com todas as Demandas finalizadas (08/12/2026) | Substituída. Regra "todas canceladas → Cancelado" mantida. Revisados domínio, interface e testes |
| Cancelamento de Demanda somente por solicitação do atendente com validação | Mantido, e acrescentado o cancelamento direto pela Central com justificativa (08/12/2026) | Os dois fluxos coexistem |
| Sem tratamento de Demanda com SLA vencido | Status **Vencida** e fila Vencida da Central, com entrada automática (08/12/2026) | Novo status de Demanda; sem notificação ou cobrança automática |
| Tipografia dos protótipos (Mulish, Radio Canada Big, Red Hat Mono) | Padrão tipográfico global: Plus Jakarta Sans, Inter e mono do sistema, escala +~3% centralizada no `:root` (08/12/2026) | Aplicado a toda a aplicação; ver 16.7 |
| RN §5.3: o Supervisor, sem distinção, redistribui para atendente de qualquer equipe do mesmo departamento | Supervisor de Departamento entre as equipes do departamento; Supervisor de Equipe entre as equipes do próprio escopo; sempre no mesmo departamento (PA-4, P1, P2, Q1 e R1 — 08/12/2026) | Detalha e restringe a RN §5.3; ver 5.3 |
| RN §9.1: Supervisor de Equipe altera atribuições somente na própria Equipe | Atua em todas as equipes do próprio escopo, no mesmo departamento (PA-4, Q1 e R1 — 08/12/2026) | Detalha a RN §9.1 para Supervisores com vários vínculos |
| "Único escopo por alocação" sem detalhamento | Único nível por alocação, com vários vínculos possíveis nesse nível, sem misturar departamento e equipe (PA-4, P10 — 08/12/2026) | Ver 2.3 |
| Redistribuição permitida para Demandas "pendentes ou em atendimento" (RN §5.3) | Também Em revisão, que permanece Em revisão com o novo responsável (PA-4, P4, Q5 e R2 — 08/12/2026) | Ver 5.3 |
| Atribuição direta pela Central pendente (RN P-10) | Encerrada: não há atribuição direta geral pela Triagem; exceção da fila Vencida (PA-4, P9 — 08/12/2026) | Retirada das pendências |
| `ABANDONADO` quando a continuidade de item pendente é substituída por novo registro | `ABANDONADO` na finalização do registro individual (PA-4, Q7 — 08/12/2026) | Ver 9.2, 9.3 e 9.4 |
| Modal Confirmar encaminhamento sem definição das operações e de quem confirma | Tabela de operações, executor e confirmação; finalização automática no vencimento e na mudança de função (PA-4, Q6, R3, R5, S2 e S3 — 08/12/2026) | Ver 9.4 |
| Checklist: criação do registro, reassunção e consulta/edição de anteriores pendentes | Registro no primeiro serviço; novo registro na reassunção; anteriores somente leitura (revisão do Lote 1 e PA-4, Q8 — 08/12/2026) | Itens 1 a 4 de 9.5 resolvidos |
| RN §5.5: mudança de função do Atendente Técnico desatribui as Demandas ativas | Aplica-se também ao Supervisor; somente quando a nova função retira a capacidade de atender; inclui Aguardando validação; finaliza os registros abertos sem modal (PA-4, R5, S2 e S3 — 08/12/2026) | Ver 5.3 |

---

## 15. Diretriz de manutenção

Sempre que uma decisão for alterada:
1. Registrar data.
2. Identificar o assunto.
3. Registrar a definição anterior.
4. Registrar a nova decisão.
5. Indicar se a anterior foi substituída.
6. Identificar documentos, diagramas, código ou estruturas que precisam ser revisados.
7. Distinguir decisão funcional de autorização técnica.

Este registro deve ser atualizado quando houver novas decisões expressamente aprovadas. Não transformar hipóteses ou propostas em decisões confirmadas.

---

## 16. Atualização de escopo — 08/12/2026

Decisões posteriores à consolidação. Prevalecem sobre a lista de exclusões da integração no Documento Mestre. Não autorizam, por si só, alterações no banco, migrations ou backend.

### 16.1. Administração de usuários — Confirmada (obrigatória)

- Responsável: Administrador.
- Escopo: criar, consultar, editar dados cadastrais, inativar e reativar usuários.
- Regras aplicáveis já documentadas: nome de usuário `nomeSobrenomeNNN` com numeração global e sem reutilização; perfil de acesso obrigatório; usuário inicia como Não alocado; inativação bloqueada com Demandas ativas atribuídas; reativação sem função, sem restaurar vínculos e mantendo o perfil; sem exclusão definitiva (RN §8.3 e §8.5).
- Fora do escopo: senha, redefinição de senha, primeiro acesso e e-mail automático de primeiro acesso.
- Pendente: quem define o perfil no cadastro (RN P-01; M-16/M-17 pausados) e quais campos cadastrais são editáveis.

### 16.2. Alocação de usuários — Confirmada (obrigatória)

- Responsável: Gerente.
- Separada do cadastro administrativo.
- Ações Alocar função e Editar alocação (seção 2.4); descrições conforme a seção 2.3.
- Respeitar as regras aprovadas de departamento, equipe, função e escopo de supervisão.
- Pendente: a seção 2.4 inclui movimentação entre departamentos e equipes em Editar alocação, enquanto a RN §9.1 determina que o Gerente não retira atendentes de equipes e que somente o Supervisor da equipe de origem movimenta o atendente para fora dela.

### 16.3. Área de Auditoria — Confirmada (obrigatória)

Requisitos documentados:
- Acesso exclusivo do Administrador (RN §10.2 e §13).
- Registros de acesso, histórico de alterações e auditoria operacional (RN §10.2).
- Responsável, data, horário, operação, entidade afetada e valores anteriores/novos quando aplicável (RN §10.2 e §13).
- Filtros: período, usuário, tipo de evento e módulo (RN §10.2).
- Eventos: alterações de perfil, função e alocação; operações administrativas e operacionais; atribuições, transferências, desatribuições, mudanças de status, justificativas e validações (RN §13); redistribuições (RN §5.3); mudança de função com Demandas desatribuídas (RN §5.5); eventos de Serviços Realizados (seção 9.4).
- Sem edição ou exclusão de registros.

Pendentes:
1. Lista fechada de tipos de evento e de módulos.
2. Tratamento de registros de acesso enquanto a autenticação estiver fora do escopo.
3. Inclusão ou não dos eventos de Tickets e Demandas na auditoria geral.
4. Conteúdo do campo Metadados do detalhe do evento (protótipo).
5. Origem técnica dos registros na API e no banco.

### 16.4. Wiki — Nova solicitação de escopo

- Página com apenas o estado vazio "Em breve".
- Localização e acesso: definidos na seção 16.8 (PA-12).

### 16.5. Ajuda — Nova solicitação de escopo

- Página com os canais de contato do suporte.
- Dados reais de contato não fornecidos; os endereços existentes no projeto são fictícios. Não apresentar dados inventados.
- Localização e acesso: definidos na seção 16.8 (PA-12).
- Pendente (PA-11): canais de contato e horário de atendimento.

### 16.6. Mantido sem alteração

- CRUD de departamentos, equipes, perfis e permissões permanece fora do escopo da integração atual, salvo decisão expressa em contrário.
- Autenticação real, recuperação de senha e primeiro acesso permanecem fora do escopo.

### 16.7. Padrão tipográfico global (08/12/2026)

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

### 16.8. Navegação, Recursos e Configurações — PA-12 (08/12/2026)

- Menu lateral: exibe somente as áreas que o usuário pode acessar, sem itens bloqueados com cadeado. A regra é a mesma dos controles de acesso das rotas, que continuam impedindo o acesso direto pela URL. Ocultar uma área não autoriza nem bloqueia funcionalidades.
- Grupo **Recursos** na barra lateral, abaixo da navegação principal e acima do painel de SLA, com **Wiki** (`/wiki`, ícone `menu_book`) e **Ajuda** (`/ajuda`, ícone `help_outline`). Não são áreas operacionais.
- Wiki e Ajuda: disponíveis aos seis perfis autenticados (Administrador, Gerente, Supervisor, Atendente Técnico, Atendente de Triagem e Usuário não alocado). A Ajuda exige autenticação; não há acesso público antes do login.
- **Configurações** pessoais (`/conta/configuracoes`): acesso pelo ícone de engrenagem no canto inferior direito, para todo usuário autenticado. Categorias: Conta e segurança, Aparência, Acessibilidade, Notificações e Preferências de navegação. Cada usuário altera somente as próprias preferências. Meu Perfil continua sendo a consulta dos dados pessoais e profissionais; a Administração mantém o gerenciamento do sistema.
- Substitui, quanto à apresentação do menu, a regra de manter a Administração visível e bloqueada (RN §12.1) e as áreas bloqueadas do protótipo da tela 16.
