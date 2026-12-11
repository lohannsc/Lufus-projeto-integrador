# Lufus Helpdesk — Demonstração do MVP

## Simulação de solicitações por e-mail

Execute os comandos no PowerShell, dentro da pasta `backend`, com o ambiente virtual ativo, a FastAPI em execução e o Mailpit iniciado no Docker Desktop.

**Destinatário:** `suporte@empresa.com.br` (deve estar cadastrado na operação de atendimento).

Cada comando envia um e-mail independente ao Mailpit. O importador da FastAPI deverá registrar a solicitação como ticket e disponibilizá-la na tela original de Triagem e Monitoramento.

> Os nomes, endereços de remetentes e situações são exemplos de demonstração. As categorias nos títulos servem para orientar a apresentação; não são parâmetros enviados ao script.

## 01. Infraestrutura — instalação de computadores

```powershell
python scripts/enviar_email_teste.py `
    --para suporte@empresa.com.br `
    --de jotape@demo.local `
    --nome "João Pedro" `
    --assunto "Instalação dos novos computadores" `
    --mensagem "Montagem e configuração dos novos computadores da sala 209."
```

## 02. Suporte técnico — computador não liga

```powershell
python scripts/enviar_email_teste.py `
    --para suporte@empresa.com.br `
    --de mariana@demo.local `
    --nome "Mariana Alves" `
    --assunto "Computador não liga" `
    --mensagem "O computador da recepção não liga desde o início do expediente. Já conferi o cabo de energia."
```

## 03. Redes — indisponibilidade de internet

```powershell
python scripts/enviar_email_teste.py `
    --para suporte@empresa.com.br `
    --de carlos@demo.local `
    --nome "Carlos Mendes" `
    --assunto "Sem acesso à internet no setor financeiro" `
    --mensagem "Todos os computadores do setor financeiro estão sem acesso à internet. Precisamos restabelecer a conexão para concluir os pagamentos."
```

## 04. Sistemas — erro de autenticação

```powershell
python scripts/enviar_email_teste.py `
    --para suporte@empresa.com.br `
    --de ana@demo.local `
    --nome "Ana Paula Ribeiro" `
    --assunto "Erro ao acessar o sistema interno" `
    --mensagem "Ao informar minhas credenciais, o sistema retorna uma mensagem de erro. Não consigo acessar minhas atividades."
```

## 05. Impressoras — falha de impressão

```powershell
python scripts/enviar_email_teste.py `
    --para suporte@empresa.com.br `
    --de fernanda@demo.local `
    --nome "Fernanda Costa" `
    --assunto "Impressora do setor administrativo não imprime" `
    --mensagem "Os documentos ficam presos na fila de impressão da impressora do setor administrativo."
```

## 06. Software — instalação de aplicativo

```powershell
python scripts/enviar_email_teste.py `
    --para suporte@empresa.com.br `
    --de lucas@demo.local `
    --nome "Lucas Ferreira" `
    --assunto "Instalação do Visual Studio Code" `
    --mensagem "Solicito a instalação do Visual Studio Code e do Git nos computadores do laboratório 02 para as próximas aulas."
```

## 07. Acessos — novo colaborador

```powershell
python scripts/enviar_email_teste.py `
    --para suporte@empresa.com.br `
    --de patricia@demo.local `
    --nome "Patrícia Gomes" `
    --assunto "Criação de acesso para novo colaborador" `
    --mensagem "Solicito a criação de conta de rede e e-mail institucional para o novo colaborador do setor comercial, conforme autorização da gestão."
```

## 08. Segurança — e-mail suspeito

```powershell
python scripts/enviar_email_teste.py `
    --para suporte@empresa.com.br `
    --de rafael@demo.local `
    --nome "Rafael Lima" `
    --assunto "Recebimento de e-mail suspeito" `
    --mensagem "Recebi um e-mail solicitando a atualização da minha senha por um link desconhecido. Não cliquei no link e solicito análise da equipe de segurança."
```

## 09. Manutenção — lentidão

```powershell
python scripts/enviar_email_teste.py `
    --para suporte@empresa.com.br `
    --de beatriz@demo.local `
    --nome "Beatriz Martins" `
    --assunto "Computador apresenta lentidão constante" `
    --mensagem "Meu computador demora vários minutos para iniciar e trava ao abrir planilhas. Solicito avaliação técnica."
```

## 10. Banco de dados — falha de sistema

```powershell
python scripts/enviar_email_teste.py `
    --para suporte@empresa.com.br `
    --de eduardo@demo.local `
    --nome "Eduardo Santos" `
    --assunto "Sistema de vendas indisponível" `
    --mensagem "O sistema de vendas apresenta erro de conexão com o banco de dados e impede o registro de novas vendas."
```

## 11. Solicitação com múltiplas demandas

```powershell
python scripts/enviar_email_teste.py `
    --para suporte@empresa.com.br `
    --de camila@demo.local `
    --nome "Camila Rocha" `
    --assunto "Preparação da sala 305 para treinamento" `
    --mensagem "Precisamos instalar cinco computadores, configurar a rede Wi-Fi, testar o projetor e instalar os aplicativos necessários antes do treinamento de segunda-feira."
```

## 12. Acessos — recuperação de senha

```powershell
python scripts/enviar_email_teste.py `
    --para suporte@empresa.com.br `
    --de bruno@demo.local `
    --nome "Bruno Oliveira" `
    --assunto "Solicitação de recuperação de senha" `
    --mensagem "Esqueci a senha de acesso ao portal interno. Solicito orientação para recuperar o acesso com segurança."
```

## 13. Infraestrutura — projetor

```powershell
python scripts/enviar_email_teste.py `
    --para suporte@empresa.com.br `
    --de juliana@demo.local `
    --nome "Juliana Souza" `
    --assunto "Projetor da sala 204 sem imagem" `
    --mensagem "O projetor liga, mas não apresenta imagem quando conectado ao notebook pelo cabo HDMI. Temos uma apresentação nesta sala."
```

## 14. Redes — conexão intermitente

```powershell
python scripts/enviar_email_teste.py `
    --para suporte@empresa.com.br `
    --de diego@demo.local `
    --nome "Diego Almeida" `
    --assunto "Wi-Fi instável no laboratório" `
    --mensagem "A conexão Wi-Fi do laboratório 01 cai diversas vezes durante as atividades, afetando os alunos e os instrutores."
```

## 15. Solicitação — equipamento

```powershell
python scripts/enviar_email_teste.py `
    --para suporte@empresa.com.br `
    --de aline@demo.local `
    --nome "Aline Nascimento" `
    --assunto "Solicitação de substituição de teclado" `
    --mensagem "O teclado da estação de trabalho apresenta teclas que não respondem. Solicito a substituição do equipamento."
```

## Roteiro sugerido para a apresentação

1. Abra a tela de Triagem e Monitoramento do Lufus.
2. Abra o Mailpit em `http://localhost:8025`.
3. Execute o exemplo 01 e mostre o e-mail recebido.
4. Mostre o ticket correspondente na Triagem após o ciclo de importação.
5. Execute os exemplos 03, 08 e 11 para demonstrar solicitações de naturezas diferentes, incluindo uma solicitação com múltiplas necessidades.
6. Execute outros exemplos para popular a fila de atendimento.

**Observação:** os e-mails simulam solicitações reais, mas não pressupõem classificação automática, atribuição de responsáveis ou criação automática de múltiplas demandas.
