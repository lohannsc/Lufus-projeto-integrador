# Incompatibilidades entre o frontend e a modelagem atual do banco

Registro objetivo das diferenças entre as **Regras de Negócio consolidadas** (referência funcional) e a **modelagem atual do banco** (referência técnica, somente leitura). Os itens serão tratados na futura fase de evolução do banco e integração com a API.

- Base consultada: `backend/infra/lufus_helpdesk_demo.sql` (o dump em `backend/infra/` contém o mesmo esquema `lufus`).
- Regras: `references/regras-de-negocio/Lufus_Regras_de_Negocio_Consolidadas_2026-12-04.md` (RN).
- Especificação: `references/Especificacao_de_Implementacao_Frontend_Lufus_Helpdesk_v1.1.md` (Espec.).
- O banco, os scripts SQL e o backend **não são alterados** durante o desenvolvimento do frontend. Os conceitos ausentes são representados por dados simulados.

Última atualização: Etapa 4 (camada de dados simulados).

## Incompatibilidades

| ID   | Tema                                 | Regras de Negócio / Frontend                                                                                                                  | Modelagem atual                                                                                                     |
| ---- | ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| M-01 | Status de Ticket                     | Em análise, Analisado, Em acompanhamento, Encerrado, Cancelado (Espec. §6.2)                                                                  | `status_ticket`: Aberto, Em triagem, Aguardando atendimento, Encerrado, Cancelado                                   |
| M-02 | Status de Demanda                    | Inclui "Pendente em atendimento" (Espec. §6.2; RN §4.4)                                                                                       | Não existe em `status_demanda`                                                                                      |
| M-03 | Transições de status                 | Transições controladas pelo fluxo (RN §14)                                                                                                    | Sem modelo de transições; status apenas com `nome`, `ativo` e `finalizador`, sem descrição                          |
| M-04 | Prioridades                          | Baixa, Média, Alta, Crítica (RN §6)                                                                                                           | Baixa, Normal, Alta, Urgente                                                                                        |
| M-05 | Calendário do SLA                    | Dias da semana, horários, intervalos e feriados importados (RN §6)                                                                            | Não existe                                                                                                          |
| M-06 | Versões do SLA                       | Autor da alteração e restauração do padrão (RN §6)                                                                                            | `versao_sla` sem autor e sem conceito de configuração padrão                                                        |
| M-07 | SLA por Tipo de Serviço + Prioridade | Prazo por combinação (RN §6)                                                                                                                  | Indireto: `tipo_servico_sla` → `configuracao_sla` → `parametro_sla` por prioridade. Confirmar se atende             |
| M-08 | Limite simultâneo                    | Por Equipe, com histórico de alterações (RN §7)                                                                                               | Não existe                                                                                                          |
| M-09 | Serviços executados                  | Vários por Demanda, com data e autor                                                                                                          | `demanda.id_servico` único                                                                                          |
| M-10 | Número da Demanda                    | Identificação `DM-xxxx` nas telas                                                                                                             | Apenas `id_demanda`; somente o Ticket possui `numero_ticket`                                                        |
| M-11 | Responsável da Triagem pelo Ticket   | Necessário para "Minha Fila de Tickets" (RN §3.4)                                                                                             | Sem campo correspondente em `ticket`                                                                                |
| M-12 | Justificativas                       | Cancelamento, encerramento sem Demandas e parecer de devolução (RN §3.4, §3.6, §4.3)                                                          | Sem campos próprios; possível uso de `historico_fluxo.descricao` ou `assentamento` a definir                        |
| M-13 | Aviso à Central                      | Nova mensagem em Ticket encerrado/cancelado notifica a Central (RN §3.6)                                                                      | Não existe                                                                                                          |
| M-14 | Identificador `nomeSobrenomeNNN`     | Numeração sequencial global, nunca reutilizada (RN §8.3)                                                                                      | Apenas `usuario.username UNIQUE`                                                                                    |
| M-15 | Primeiro acesso e recuperação        | Links com prazo de validade (RN §8.4)                                                                                                         | Sem tabela de tokens; existe apenas `alteracao_senha_obrigatoria`                                                   |
| M-16 | Usuário sem função                   | "Não Atribuído" é ausência de função operacional (RN §8.1)                                                                                    | Existe também como perfil de acesso "Não Atribuído"                                                                 |
| M-17 | Acúmulo Administrador + Gerente      | Permitido (RN §8.1)                                                                                                                           | `usuario.id_perfil_acesso` é único                                                                                  |
| M-18 | Perfis protegidos                    | Não inativáveis; permissões de Administrador e Gerente não editáveis (RN §10.2)                                                               | Apenas o booleano `perfil_acesso.protegido`, sem distinguir os dois efeitos                                         |
| M-19 | Histórico de perfil e função         | Valor anterior/novo, responsável, data e horário (RN §8.7, §13)                                                                               | Não existe (há apenas vínculos de equipe e supervisão com período)                                                  |
| M-20 | Auditoria geral                      | Operação, entidade, valores anterior/novo e módulo (RN §10.2)                                                                                 | Apenas `registro_acesso` e `historico_fluxo` (Ticket/Demanda)                                                       |
| M-21 | Estrutura padrão protegida           | Central/Triagem e equipes Triagem e Validação protegidas (RN §9)                                                                              | Sem indicação de registro padrão ou protegido                                                                       |
| M-22 | Validação de Demanda                 | Decisão e parecer registrados (RN §4.3)                                                                                                       | Sem registro próprio de validação                                                                                   |
| M-23 | Datas                                | Exibição no horário local                                                                                                                     | Colunas `TIMESTAMP` sem fuso horário                                                                                |
| M-24 | Integração                           | API consumida pelo frontend                                                                                                                   | PostgREST configurado para o schema `public`, mas as tabelas estão em `lufus`; FastAPI possui apenas rotas de saúde |
| M-25 | Identificador estável de referências | Perfis, funções, status e prioridades com `codigo` (ex.: `em-atendimento`) usado pela interface                                               | Registros identificados apenas por `id` e `nome`                                                                    |
| M-26 | Destino atual da Demanda             | `demanda.id_departamento`, `id_equipe` e `id_usuario_responsavel`, mantidos junto com o histórico de atribuições                              | Destino obtido apenas da última linha de `atribuicao_demanda`                                                       |
| M-27 | SLA atribuído à Demanda              | `demanda.sla_prazo_horas`, `sla_inicio` e `sla_vencimento` calculados na classificação; nova configuração vale só para novas Demandas (RN §6) | Sem campos de SLA em `demanda`                                                                                      |
| M-28 | Prazo de primeira resposta           | RN define apenas o prazo de resolução                                                                                                         | `parametro_sla.prazo_primeira_resposta` obrigatório                                                                 |
| M-29 | Prioridade do Serviço                | Prioridade definida por Demanda pela Central (RN §6)                                                                                          | `servico.id_prioridade` obrigatório                                                                                 |
| M-30 | Status no Histórico do Fluxo         | Cada alteração registra status anterior e novo (RN §4.2)                                                                                      | `historico_fluxo` apenas com `evento` e `descricao`                                                                 |
| M-31 | Configuração vigente do SLA          | Calendário, alerta de 80% e prazos por Tipo de Serviço + Prioridade em uma configuração versionada                                            | Prazos por prioridade em `parametro_sla`, ligados ao tipo por `tipo_servico_sla`; sem calendário e alerta           |

## Representação nos dados simulados

- M-08: `equipe.limite_demandas_simultaneas` e coleção `historicoLimites`.
- M-10: `demanda.numero_demanda` (exibido como `DM-xxxx`).
- M-11: `ticket.id_usuario_responsavel_triagem`.
- M-12/M-22: justificativas e pareceres ficam no `descricao` do Histórico do Fluxo; a comunicação final é uma mensagem `SAIDA` (não enviada).
- M-09: coleção `servicosExecutados` (Serviço opcional, descrição, autor e data).
- M-16/M-17: `usuario.ids_perfil_acesso` (lista) e `id_funcao_operacional` nulo para Não Atribuído.
- M-21: `padrao` em Departamento e Equipe.
- M-05/M-06: `configuracaoSla.calendario`, `feriados` importados e `versoesSla` com `id_usuario_autor`.

## Pontos já compatíveis

- Categoria vinculada ao Departamento (`categoria.id_departamento`).
- Subcategoria vinculada a uma única Equipe (`subcategoria.id_equipe`).
- Novo Ticket vinculado ao anterior (`ticket.id_ticket_anterior`).
- Comunicação com o solicitante (`mensagem.direcao` = `SAIDA`).
- Vínculos de supervisão de Departamento e Equipe com período de vigência.
- Histórico de atribuições de Demanda (`atribuicao_demanda`).
- Assentamentos internos (`assentamento.interno`).
- Foto do usuário (`usuario.avatar`).
