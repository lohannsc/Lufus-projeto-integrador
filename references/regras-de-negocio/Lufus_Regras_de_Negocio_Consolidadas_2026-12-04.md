# Regras de Negócio — Lufus Helpdesk

LUFUS

# Regras de Negócio

Documento consolidado do projeto Lufus Helpdesk

Versão 1.0  |  04 de dezembro de 2026

Projeto acadêmico • Programador Web — Senac

> Critério de consolidação: foram priorizadas as decisões mais recentes registradas no histórico do projeto. Propostas visuais e sugestões não confirmadas não foram convertidas automaticamente em regras. Conflitos ou lacunas identificados foram mantidos na seção de pendências.

## Controle do documento

| Campo | Descrição |
| --- | --- |
| Projeto | Lufus Helpdesk |
| Documento | Regras de Negócio — versão consolidada |
| Data de referência | 04/12/2026 |
| Base consultada | Auditoria.txt; 11. telas.txt; Proposta painel demo.txt; registros de modelagem e decisões deste chat. |
| Finalidade | Centralizar as regras vigentes para orientar requisitos, diagramas, banco de dados, interface e implementação. |
| Status | Consolidação de trabalho. Os itens listados como pendentes precisam de validação antes de serem tratados como definitivos. |

## Como interpretar este documento

- Regra definida: decisão confirmada em fonte do projeto ou no histórico mais recente.

- Regra operacional: descreve comportamento esperado do sistema, não apenas aparência de tela.

- Pendente: há lacuna, ambiguidade ou divergência entre fontes; não deve ser implementada por suposição.

- Proposta de interface: organização visual ou navegação que não altera, por si só, as regras de negócio.

## 1. Visão geral do sistema

O Lufus Helpdesk é uma aplicação web interna para receber, organizar, distribuir, acompanhar e resolver solicitações de suporte. As solicitações chegam por e-mail e são registradas pelo sistema como Tickets. A equipe interna utiliza a plataforma para realizar a triagem e tratar as necessidades identificadas.

- O solicitante não possui conta nem acesso à plataforma.

- A comunicação com o solicitante ocorre exclusivamente por e-mail.

- Os usuários internos acessam o sistema por autenticação.

- Um Ticket representa a solicitação principal; uma Demanda representa uma necessidade específica de atendimento.

- Um Ticket pode possuir nenhuma, uma ou várias Demandas.

- Cada Demanda tem classificação, prioridade, destino, status, responsável e acompanhamento próprios.

## 2. Conceitos e entidades principais

| Conceito | Definição consolidada |
| --- | --- |
| Ticket | Registro da solicitação recebida por e-mail, com conteúdo original preservado e vínculo com zero ou mais Demandas. |
| Demanda | Unidade específica de trabalho técnico derivada de um Ticket. Possui fluxo, classificação, prioridade, equipe, responsável e SLA. |
| Central/Triagem | Área responsável por analisar Tickets, identificar necessidades, criar e distribuir Demandas, acompanhar os Tickets e validar as resoluções. |
| Departamento | Unidade organizacional que agrupa equipes. |
| Equipe | Unidade operacional pertencente a um Departamento e responsável por um conjunto de subcategorias. |
| Assentamento | Registro realizado durante o atendimento para documentar procedimentos, observações, informações e acontecimentos. |
| Perfil de acesso | Conjunto de permissões que determina quais informações e operações o usuário pode acessar. |
| Função operacional | Papel exercido pelo usuário na operação do sistema. |
| SLA | Prazo de resolução atribuído à Demanda, calculado conforme a configuração aplicável. |

## 3. Recebimento, triagem e ciclo de vida dos Tickets

### 3.1 Recebimento

1. O solicitante envia uma mensagem ao endereço de suporte.

1. O sistema recebe a mensagem e cria um Ticket.

1. O conteúdo original do e-mail é preservado no histórico do Ticket.

1. O Ticket fica disponível para análise da Central de Triagem.

### 3.2 Triagem e classificação

- A Central analisa a solicitação, identifica o autor e determina quais necessidades precisam ser atendidas.

- Um Ticket pode originar nenhuma, uma ou várias Demandas.

- Cada Demanda é classificada individualmente.

- A hierarquia de classificação registrada é: Departamento → Categoria → Subcategoria → Tipo de Serviço → Serviço.

- A Subcategoria está vinculada a uma única Equipe; uma Equipe pode possuir várias Subcategorias.

- A classificação de uma Demanda permite identificar a estrutura responsável pelo atendimento.

### 3.3 Distribuição

- A Central encaminha cada Demanda ao Departamento e à Equipe responsáveis.

- A Demanda pode ficar disponível na fila da Equipe para que um atendente a assuma posteriormente.

- A atribuição direta a um atendente é mencionada nas fontes, mas suas condições exatas ainda precisam ser consolidadas.

- Toda atribuição, mudança de destino ou alteração relevante deve ser registrada no histórico.

### 3.4 Acompanhamento e encerramento do Ticket

- O atendente de triagem mantém a responsabilidade de acompanhar o Ticket mesmo depois que as Demandas são distribuídas.

- O acompanhamento inclui observar o andamento das Demandas vinculadas, seus retornos à Central e os prazos aplicáveis.

- O Ticket somente pode ser encerrado depois que todas as Demandas vinculadas estiverem concluídas e validadas.

- Tickets sem Demandas também podem ser encerrados pela Central, desde que o motivo seja registrado.

- A Central prepara e registra a comunicação final ao solicitante por e-mail.

### 3.5 Status de Ticket

| Status | Significado |
| --- | --- |
| Classificado | A Central concluiu a análise e a classificação das necessidades do Ticket. |
| Distribuído | As Demandas do Ticket foram encaminhadas aos seus destinos. |
| Validado | As Demandas vinculadas foram validadas pela Central e o Ticket está apto ao encerramento. |

> Observação: os três estados acima foram confirmados no histórico recente. A lista completa de status de Ticket e suas transições ainda precisa ser reconciliada com a configuração administrativa de status.

### 3.6 Cancelamento e mensagens posteriores

- A Central pode cancelar um Ticket somente enquanto nenhuma Demanda tiver sido encaminhada a uma Equipe.

- O cancelamento exige justificativa e preservação do histórico. Motivos registrados incluem engano e demanda não identificável.

- Depois que uma Demanda é encaminhada a uma Equipe, o cancelamento do Ticket não é permitido.

- Tickets encerrados ou cancelados não são reabertos.

- Se chegar nova mensagem relacionada a Ticket encerrado ou cancelado, ela é registrada no histórico anterior e a Central é notificada.

- Se a mensagem representar nova solicitação, a Central cria um novo Ticket, que pode ser vinculado ao anterior e recebe nova classificação, prioridade e SLA.

> Ponto a validar: a regra de cancelamento é descrita nas fontes do Documento Mestre, mas decisões antigas do projeto também mencionaram impossibilidade geral de cancelamento. A regra acima reflete o fluxo documentado mais recente; confirmar a versão final no requisito e nos diagramas.

## 4. Ciclo de vida das Demandas

### 4.1 Assunção e atendimento

- O atendente consulta a Fila Geral da Equipe e pode assumir uma Demanda disponível.

- Antes de confirmar a assunção, o sistema verifica se a Demanda continua disponível, se a atribuição é permitida e se o limite simultâneo aplicável será respeitado.

- Após a assunção, o responsável é atualizado, o status passa para Em atendimento e a Demanda entra na fila pessoal do responsável.

- O Supervisor também pode assumir Demandas para atendimento. Nesse caso, a Demanda entra em sua fila pessoal.

- O Supervisor não está sujeito ao limite de Demandas simultâneas.

### 4.2 Assentamentos e histórico

- O responsável registra assentamentos durante o atendimento.

- Os assentamentos documentam procedimentos realizados, observações técnicas, informações importantes e acontecimentos relacionados ao atendimento.

- O histórico preserva atribuições, transferências, alterações de status, atendimentos, justificativas, decisões de validação e demais eventos relevantes.

- Cada alteração de status deve gerar registro no Histórico do Fluxo.

### 4.3 Conclusão e validação

- Ao concluir o trabalho, o atendente encaminha a Demanda para a fila da Central, aguardando validação.

- A Central consulta os serviços realizados, os assentamentos e o resultado apresentado.

- Se aprovada, a Demanda é encerrada.

- Se a Central identificar necessidade de ajustes, a Demanda retorna ao fluxo de atendimento para revisão.

- O histórico e os assentamentos anteriores são preservados.

### 4.4 Status de referência das Demandas

| Status | Significado |
| --- | --- |
| Pendente | Demanda recém-encaminhada, aguardando reconhecimento/assunção. |
| Em atendimento | Demanda sob responsabilidade de um atendente. |
| Aguardando validação | Atendimento concluído pelo responsável e aguardando análise da Central. |
| Em revisão | A Central identificou necessidade de correção e devolveu a Demanda para tratamento. |
| Pendente em atendimento | Demanda que já teve atendimento iniciado, foi retirada pelo Supervisor e retornou à fila da Equipe aguardando nova atribuição. |
| Encerrada | Resolução validada pela Central e Demanda finalizada. |

> Atualização recente: Pendente em atendimento diferencia uma Demanda que já teve trabalho iniciado e voltou à fila de uma Demanda nova, ainda não reconhecida. Esta definição substitui o uso de Aguardando atribuição para o cenário específico de retirada pelo Supervisor. Não se presume que o status antigo tenha sido abolido de todos os outros cenários.

## 5. Transferências, redistribuição e mudança de responsável

### 5.1 Transferência de atendente entre equipes ou departamentos

- Quando um atendente é transferido para outra Equipe ou Departamento, suas Demandas ativas acompanham o atendente para a nova alocação.

- A transferência não interrompe o atendimento nem remove a responsabilidade do atendente pelas Demandas que o acompanham.

- O Supervisor pode retirar essas Demandas antes ou depois da transferência.

- Quando o Supervisor retira uma Demanda, ela retorna à fila da Equipe de origem.

### 5.2 Retirada pelo Supervisor

- A Demanda retirada deixa de estar atribuída ao atendente anterior.

- A Demanda retorna à fila da Equipe de origem com status Pendente em atendimento.

- A Demanda fica disponível para nova atribuição.

- O histórico e os assentamentos anteriores permanecem preservados.

- O histórico individual continua registrando a participação do atendente anterior.

### 5.3 Redistribuição para outro atendente

- O Supervisor pode atribuir a Demanda a outro atendente do mesmo Departamento da Demanda.

- O novo atendente pode pertencer a qualquer Equipe desse mesmo Departamento.

- Quando a Demanda é atribuída a atendente de outra Equipe do mesmo Departamento, ela passa a pertencer à Equipe do novo atendente.

- O sistema verifica o limite simultâneo da Equipe de destino. Se o atendente estiver no limite, a atribuição é bloqueada.

- O novo responsável recebe acesso imediato aos registros e assentamentos anteriores.

- A redistribuição preserva o histórico e é registrada na auditoria.

- Demandas pendentes ou em atendimento podem ser redistribuídas pelo Supervisor, conforme a necessidade operacional.

### 5.4 Supervisor como responsável

- O Supervisor pode assumir uma Demanda para si.

- A Demanda entra em sua fila pessoal e segue os mesmos status de atendimento dos demais atendentes.

- O limite de Demandas simultâneas não se aplica ao Supervisor.

### 5.5 Mudança de função de atendente com Demandas ativas

- Se o Gerente alterar a função de um Atendente Técnico para uma função que não realiza atendimento, a alteração entra em vigor imediatamente.

- As Demandas ativas deixam de estar atribuídas ao usuário e retornam sem atendente à fila da Equipe/Departamento de origem.

- As Demandas não são encerradas nem excluídas.

- A operação registra a função anterior e a nova, o responsável pela alteração, data e horário e as Demandas desatribuídas.

> Distinção: a transferência organizacional de um atendente mantém as Demandas com ele; a mudança para função que não atende desatribui as Demandas ativas.

## 6. SLA — Acordo de Nível de Serviço

- O SLA é controlado por Demanda, e não como um prazo único indivisível do Ticket.

- O SLA representa o prazo de resolução.

- O prazo é determinado pela combinação de Tipo de Serviço e Prioridade da Demanda.

- As prioridades previstas são Baixa, Média, Alta e Crítica.

- Depois que a Central classifica a Demanda e define o Tipo de Serviço e a Prioridade, o sistema calcula e atribui o SLA automaticamente.

- A contagem é realizada em horas úteis.

- O Gerente configura os prazos por combinação de Tipo de Serviço e Prioridade.

- O Gerente configura os dias da semana, horários de início e término e intervalos do expediente.

- Os feriados são importados pela implementação do sistema; não haverá cadastro manual de feriados pelo Gerente.

- Se a Demanda for criada fora do expediente, a contagem começa na próxima abertura do calendário de atendimento.

- Transferências, redistribuições e retornos para correção não reiniciam o SLA.

- O sistema apresenta situações de dentro do prazo, próximo do vencimento e vencido.

- Foi aprovado alerta de aproximação do vencimento ao atingir 80% do prazo.

- A configuração de SLA mantém histórico de versões, identificação de quem alterou e opção de restaurar a configuração padrão.

> Atenção à consistência: uma fonte anterior menciona SLA herdado do Ticket e compartilhado entre Demandas. A decisão mais recente registrada no histórico define a combinação Tipo de Serviço + Prioridade para cada Demanda. A regra antiga de SLA compartilhado não deve ser aplicada sem nova validação.

## 7. Limite de Demandas simultâneas

- O limite é configurado individualmente por Equipe.

- O limite aplica-se aos Atendentes Técnicos vinculados àquela Equipe.

- O Supervisor não possui limite, inclusive quando atende.

- Ao transferir um atendente para outra Equipe, passa a valer o limite da nova Equipe.

- Se o limite for reduzido e o atendente estiver acima do novo valor, ele fica impedido de receber novas Demandas.

- As Demandas já atribuídas permanecem sob sua responsabilidade até serem finalizadas ou redistribuídas.

- O bloqueio é retirado automaticamente quando a quantidade de Demandas simultâneas ficar abaixo do novo limite.

- A tela de configuração mantém histórico das alterações e identifica quem realizou cada mudança.

## 8. Usuários, perfis e funções operacionais

### 8.1 Separação entre perfil e função

- Perfil de acesso define quais informações e operações o usuário pode acessar.

- Função operacional define a responsabilidade exercida pelo usuário na operação.

- A função operacional pode estar vazia; nesse caso, o usuário é Não Atribuído.

- Um usuário pode acumular os perfis Administrador e Gerente, conforme decisão registrada no histórico.

- A conta pode ter nenhuma ou uma função operacional, sem acumular funções operacionais.

### 8.2 Funções operacionais

| Função | Responsabilidade |
| --- | --- |
| Administrador | Cadastro e manutenção de contas, estrutura administrativa, perfis, permissões e auditoria. |
| Gerente | Gestão operacional, definição de função e alocação de usuários e configurações gerenciais. |
| Supervisor | Supervisão de Departamento/Equipe, redistribuição e acompanhamento; também pode atender Demandas. |
| Atendente Técnico | Atendimento das Demandas encaminhadas às Equipes. |
| Atendente de Triagem | Recebimento, análise, classificação, distribuição e acompanhamento de Tickets; validação de Demandas. |

### 8.3 Regras de cadastro e identificador

- O Administrador cadastra a conta e mantém os dados cadastrais.

- O nome de usuário é gerado automaticamente no padrão nomeSobrenomeNNN.

- A numeração é sequencial global, não reinicia por nome, Departamento ou Equipe.

- O número associado a uma conta inativada permanece reservado e nunca é reutilizado.

- O perfil de acesso é obrigatório no cadastro; a função operacional pode começar vazia.

- O cadastro dispara e-mail automático com instruções de primeiro acesso.

### 8.4 Senhas e autenticação

- No primeiro acesso, o usuário configura sua senha inicial temporária antes de utilizar o sistema.

- Após configurar a senha inicial, o usuário retorna à tela de login; a configuração não inicia uma sessão automaticamente.

- O usuário pode alterar a própria senha a qualquer momento, informando senha atual, nova senha e confirmação.

- O Administrador pode gerar uma senha temporária no reset administrativo e informar manualmente ao usuário.

- Após o reset, o próximo acesso exige redefinição da senha.

- Senhas devem ser armazenadas de forma protegida, nunca em texto puro.

- A recuperação de senha é feita por link enviado ao e-mail cadastrado, com prazo de validade.

- Depois da recuperação, o usuário retorna à tela de login; não há autenticação automática.

### 8.5 Inativação e reativação

- Um usuário não pode ser inativado enquanto possuir Demandas ativas atribuídas.

- Antes da inativação, as Demandas precisam ser resolvidas ou transferidas.

- Ao reativar, o usuário retorna sem função operacional.

- A Gerência realiza nova alocação; os vínculos organizacionais anteriores não são restaurados automaticamente.

- O perfil de acesso anterior é mantido.

- O identificador não é reutilizado.

### 8.6 Alteração de função e alocação pendente

- A alteração de função operacional entra em vigor imediatamente, mesmo quando a alocação obrigatória ainda estiver pendente.

- Enquanto o vínculo obrigatório não for concluído, o usuário não pode executar operações que dependam dele.

- Exemplo: Atendente Técnico sem Equipe não pode receber nem assumir Demandas.

### 8.7 Alteração de perfis

- Um Gerente comum não pode alterar o perfil de outro Gerente ou Administrador.

- Uma conta que acumule os perfis Gerente e Administrador pode exercer as permissões de ambas as áreas e alterar os perfis de outros Gerentes e Administradores.

> Conflito documental a resolver: a Parte 4 do Documento Mestre atribui ao Administrador a definição do perfil no cadastro, enquanto uma decisão posterior registrada no histórico atribui ao Gerente a definição do perfil durante o cadastro/alocação. O documento mantém a divergência explicitada; a matriz final de permissões deve escolher uma única regra.

## 9. Estrutura organizacional e supervisão

- A hierarquia organizacional é Operação → Departamento → Equipe.

- Cada instalação possui uma Operação.

- Uma Operação possui um ou mais Departamentos.

- Cada Departamento possui uma ou mais Equipes.

- Cada Equipe pertence obrigatoriamente a um Departamento.

- A estrutura inicial contempla o Departamento Central/Triagem e as equipes padrão Triagem e Validação.

- Central/Triagem não pode ser renomeada, inativada, excluída ou substituída por outro departamento padrão.

- As equipes padrão Triagem e Validação são protegidas conforme as regras estruturais registradas.

- A estrutura mantém histórico dos vínculos e alterações.

- As associações de supervisão podem ocorrer no nível de Departamento e no nível de Equipe.

- Um Supervisor pode estar associado a vários Departamentos e Equipes; os vínculos possuem início e fim para preservar o histórico.

- O Atendente Técnico precisa estar vinculado a uma Equipe para atender.

### 9.1 Escopo de supervisão e movimentação

- Supervisor de Departamento visualiza os Departamentos e gerencia atribuições no próprio Departamento e nas Equipes vinculadas.

- Supervisor de Equipe pode visualizar todos os Departamentos, mas altera atribuições somente na própria Equipe.

- Somente o Supervisor da Equipe de origem pode movimentar um atendente para fora daquela Equipe.

- Gerente define funções e realiza alocações organizacionais, mas não retira atendentes de equipes.

- Supervisor de Departamento pode definir ou trocar o Supervisor das Equipes do próprio Departamento.

- Supervisor de Equipe não altera a própria supervisão nem a supervisão de outras Equipes.

- Administrador administra dados estruturais, mas não executa movimentações operacionais de atendentes.

- Visualizar um Departamento não concede automaticamente permissão para editar sua estrutura ou suas atribuições.

### 9.2 Indicadores por escopo

- Gerente visualiza indicadores de todos os Departamentos e Equipes.

- Supervisor de Departamento visualiza indicadores do próprio Departamento e de suas Equipes.

- Supervisor de Equipe visualiza indicadores da própria Equipe; pode consultar os demais Departamentos sem acessar indicadores operacionais fora do seu escopo.

- Os indicadores operacionais nas páginas de Departamentos e Equipes respeitam o alcance de visualização do perfil.

## 10. Configurações gerenciais e administrativas

### 10.1 Configurações Gerenciais

- A área é de responsabilidade do Gerente.

- SLA: consultar e configurar parâmetros, calendário, versões, histórico e restauração do padrão.

- Limite de Demandas: configurar limite simultâneo por Equipe e consultar histórico.

- Categorias e Serviços: administrar Categorias, Subcategorias, Tipos de Serviço e Serviços em uma única tela, organizados em seções.

- A hierarquia de classificação e os vínculos de Subcategoria com Equipe devem respeitar a modelagem vigente.

### 10.2 Administração

- A área Administração é exclusiva do Administrador. O item pode permanecer visível para outros perfis, porém bloqueado.

- Cadastros e Estrutura Organizacional: cadastro e manutenção de usuários, Departamentos e Equipes.

- Perfis de Acesso e Permissões: criação, edição, inativação e reativação de perfis personalizados, com histórico.

- Os perfis protegidos Central e Gerência não podem ser inativados.

- Perfis personalizados podem ser criados a partir de um modelo ou do zero.

- As permissões disponíveis respeitam as restrições do tipo de perfil.

- As permissões dos perfis Administrador e Gerente são definidas pelo sistema e não podem ser editadas pelo Administrador, conforme a Parte 4 do Documento Mestre.

- Status de Atendimento: o Administrador pode criar, editar, inativar e reativar status de Tickets e Demandas.

- Não existe exclusão definitiva de registros; utiliza-se inativação, preservando o histórico.

- A existência de um status não autoriza qualquer usuário a utilizá-lo livremente; as transições respeitam o fluxo e as permissões.

- Auditoria e Registros: consulta de registros de acesso, histórico de alterações e auditoria operacional.

- A auditoria geral é exclusiva do Administrador.

- Os registros de auditoria devem identificar responsável, data, horário, operação, entidade afetada e valores anteriores/novos quando aplicável.

- Filtros previstos incluem período, usuário, tipo de evento e módulo.

## 11. Relatórios, dashboards e consulta

- A área Relatórios possui Painel de Indicadores como página inicial e Relatórios Personalizados para configurar filtros e exportar.

- Exportações previstas: PDF e Excel.

- Gerente possui visão consolidada da organização.

- Supervisor possui relatórios restritos ao Departamento ou Equipe de seu escopo, conforme o nível de supervisão definido; não consulta dados de outros Departamentos.

- O Administrador não possui indicadores pessoais de desempenho.

- Gerente, Supervisor, Atendente de Triagem e Atendente Técnico possuem painel Meu Desempenho.

- Gerente também possui visão geral da operação.

- Supervisor possui indicadores da própria Equipe.

- Atendente de Triagem possui informações operacionais da Central.

- Atendente Técnico possui informações operacionais da Equipe.

- Atendentes podem consultar informações autorizadas da estrutura, mas não têm acesso à geração de relatórios nem às estatísticas detalhadas de gestão.

> Atenção: o escopo exato de relatórios do Supervisor aparece com formulações diferentes em registros distintos (Departamento inteiro versus Equipe). A regra mais recente de indicadores distingue Supervisor de Departamento e Supervisor de Equipe; a exportação deve ser validada conforme essa distinção.

## 12. Interface, navegação e acesso

### 12.1 Menu principal

| Área | Finalidade |
| --- | --- |
| Visão Geral | Dashboard adaptado ao perfil autenticado. |
| Triagem | Triagem e acompanhamento de Tickets; validação de Demandas; Minha Fila de Tickets. |
| Demandas | Minha Fila de Demandas; Fila Geral da Equipe; Detalhes da Demanda. |
| Gerenciamento | Consulta Operacional, Cadastros e Configurações Gerenciais. |
| Administração | Controles administrativos, cadastros estruturais, perfis, status e auditoria. |

- O Lufus utiliza uma interface única adaptada às permissões do usuário.

- A Administração permanece visível, mas bloqueada para perfis sem autorização.

- Minha Fila de Tickets e Minha Fila de Demandas são visões pessoais diferentes.

- A Central possui duas views operacionais: Triagem e Acompanhamento de Tickets; Validação de Demandas.

- Demandas possui Minha Fila, Fila Geral da Equipe e Detalhes da Demanda.

- A página de Detalhes do Ticket é distinta da página de Detalhes da Demanda.

- Departamentos e Equipes aparecem na Consulta Operacional para consulta e em Cadastros/Administração para manutenção estrutural; a navegação final deve evitar duplicar operações.

### 12.2 Meu Perfil

- Meu Perfil é acessível a todos os usuários autenticados.

- O usuário pode editar o próprio nome completo e foto.

- Perfil de acesso, função operacional e alocação são somente leitura para o próprio usuário.

- A página exibe dados pessoais, informações profissionais e segurança.

- O layout aprovado utiliza duas colunas: indicadores e histórico operacional à esquerda; foto, dados pessoais, informações profissionais e segurança à direita.

- Alterar senha é uma ação acessada a partir de Meu Perfil.

### 12.3 Visões por perfil

| Perfil | Visão Geral | Triagem | Demandas | Gerenciamento/Administração |
| --- | --- | --- | --- | --- |
| Administrador | Visão administrativa; sem desempenho pessoal | Consulta | Consulta | Consulta operacional e Administração exclusiva |
| Gerente | Desempenho pessoal + visão geral da operação | Consulta | Consulta | Gestão gerencial; sem auditoria geral |
| Supervisor | Desempenho pessoal + indicadores do próprio escopo | Consulta | Operacional no próprio escopo; pode atender | Gestão limitada ao nível de supervisão |
| Atendente de Triagem | Desempenho pessoal + operação da Central | Operacional | Consulta | Consulta autorizada |
| Atendente Técnico | Desempenho pessoal + operação da Equipe | Consulta | Atendimento próprio; consulta da Equipe | Consulta autorizada |
| Não Atribuído | Acesso conforme permissões concedidas | Sem operação de triagem | Sem operação de atendimento | Sem gestão operacional |

## 13. Histórico, auditoria e rastreabilidade

- Alterações de perfil, função, alocação e operações administrativas/operacionais devem ser registradas.

- O registro deve conter valor anterior e novo valor, responsável, data e horário.

- A auditoria deve preservar histórico de atribuições, transferências, desatribuições, mudanças de status, justificativas e validações.

- O histórico de uma Demanda não é apagado quando ela muda de responsável ou Equipe.

- O histórico individual de participação deve continuar identificando os atendentes que trabalharam na Demanda.

- A auditoria geral fica restrita ao Administrador; Gerente e Supervisor não acessam a área geral de auditoria.

## 14. Regras gerais de integridade

- Não há exclusão definitiva de registros de negócio; quando aplicável, utiliza-se inativação.

- Registros inativados preservam histórico e rastreabilidade.

- Não se reutilizam identificadores de usuários.

- A consulta de uma informação não implica autorização para alterá-la.

- Toda operação deve respeitar perfil de acesso, função operacional, vínculo organizacional e escopo de supervisão.

- A mudança de responsável não deve apagar assentamentos ou histórico.

- A mudança de status deve respeitar as transições autorizadas, ainda que o status exista no cadastro.

## 15. Pendências e divergências a validar

Os itens abaixo foram mantidos em aberto porque as fontes não apresentam uma única regra inequívoca ou porque a decisão mais recente precisa ser incorporada aos documentos técnicos.

| ID | Assunto | O que precisa ser confirmado |
| --- | --- | --- |
| P-01 | Responsável por definir perfil no cadastro | Parte 4 atribui ao Administrador; decisão posterior do histórico atribui ao Gerente. Definir regra única e atualizar matriz de permissões. |
| P-02 | Perfis versus funções | Confirmar como os perfis predefinidos (Central/Gerência) se relacionam tecnicamente às funções operacionais e à possibilidade de uma conta acumular Administrador + Gerente. |
| P-03 | Cancelamento de Ticket | Consolidar a permissão de cancelar antes da distribuição e seus efeitos sobre Demandas já criadas, mas não encaminhadas. |
| P-04 | Estados e transições de Ticket | A nomenclatura Classificado, Distribuído e Validado foi aprovada, mas falta completar a máquina de estados e definir o estado final/encerrado. |
| P-05 | Pendente em atendimento | Atualizar diagramas, banco e documentos para refletir o status e reconciliar o antigo Aguardando atribuição. |
| P-06 | SLA | Atualizar modelagem e requisitos para eliminar a regra antiga de SLA herdado/compartilhado pelo Ticket e refletir SLA por Demanda, Tipo de Serviço e Prioridade. |
| P-07 | Início do SLA | Formalizar o instante exato de criação da Demanda após classificação e o comportamento em revisão, pausa ou suspensão. |
| P-08 | Relatórios do Supervisor | Separar claramente Supervisor de Departamento e Supervisor de Equipe para consulta e exportação. |
| P-09 | Navegação de cadastros | Evitar duplicidade entre Gerenciamento → Cadastros e Administração → Cadastros e Estrutura Organizacional, definindo onde cada ação estrutural fica disponível. |
| P-10 | Atribuição direta pela Central | Definir quando a Central pode atribuir diretamente a um atendente em vez de encaminhar para a fila da Equipe. |
| P-11 | Status configuráveis | Definir quais status podem ser inativados quando existem registros ativos vinculados e como isso afeta fluxos em andamento. |
| P-12 | Calendário de feriados | Definir fonte, atualização, contingência e tratamento quando a importação automática falhar. |

## 16. Documentos que devem ser atualizados após esta consolidação

- Documento de Levantamento de Requisitos: revisar RFs e regras de negócio relacionadas a Ticket, Demanda, SLA, usuários e permissões.

- Diagramas de Caso de Uso: atualizar atores, escopos e permissões de Gerente, Administrador, Supervisores e atendentes.

- Diagramas de Atividade: revisar fluxos de triagem, distribuição, atendimento, retirada pelo Supervisor, redistribuição, validação e encerramento.

- Diagrama de Sequência: alinhar criação do Ticket por e-mail, criação de Demandas, atribuição, cálculo do SLA e comunicação.

- Modelo Conceitual e Lógico do Banco: revisar SLA por Demanda, status Pendente em atendimento, históricos, perfis/funções e vínculos temporais.

- Protótipos de telas: conferir filas, dashboards, menus, Administração, Gerenciamento e Meu Perfil conforme esta matriz.

## 17. Base documental consultada

- Auditoria.txt — Documento Mestre do Projeto, especialmente apresentação, requisitos, usuários/perfis, processos operacionais, decisões substituídas e pendências.

- 11. telas.txt — decisões de navegação, telas, permissões, configurações gerenciais e administrativas, Meu Perfil e autenticação.

- Proposta painel demo.txt — revisão cruzada da arquitetura de telas e da navegação.

- Branch · 7.2 Modelagem de Banco de dados.txt — entidades, relacionamentos e estrutura de dados.

- Histórico deste chat — decisões posteriores sobre transferência de Demandas, limite simultâneo, redistribuição, status Pendente em atendimento, relatórios, usuários e SLA.

FIM DO DOCUMENTO
