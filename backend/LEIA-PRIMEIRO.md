# Lufus — backend V3: abertura automática de tickets

## Atualização sobre a V2

1. Pare o Uvicorn. Preserve o `.env` atual, a pasta `.venv` e o banco `lohanne`.
2. Extraia o ZIP por cima da pasta `backend`. Não restaure dumps nem apague o Mailpit.
3. Com o ambiente virtual ativo, dentro de `backend`, execute:

```powershell
python -m uvicorn app.main:app --reload --port 8000
```

O frontend V2 não precisa ser substituído. A Triagem e Monitoramento original consulta `GET /tickets` a cada cinco segundos, usando o JWT e a operação do usuário autenticado. Não há módulo separado para e-mail.

O importador inicia junto com o servidor e consulta o Mailpit existente (`http://127.0.0.1:8025`). Os valores já confirmados pelo usuário (`MAILPIT_IMPORTAR=true`, `MAILPIT_INTERVALO=5`, `DB_NAME=lohanne`) devem ser mantidos. A nova configuração `MAILPIT_EMAIL_DEMO` é opcional e assume `suporte@demo.local`. Nenhuma alteração manual ao `.env` é necessária se ele já possui a configuração informada.

## O que mudou

- Combina os destinatários retornados na listagem e nos detalhes da mensagem. Aceita diferenças de capitalização e endereços estruturados ou textuais.
- Primeiro tenta o endereço de atendimento de cada operação ativa. Se nenhum deles corresponde e o destinatário é `suporte@demo.local`, usa a operação ativa definida em `CADASTRO_OPERACAO_ID` (padrão 1). Não altera o e-mail cadastrado no banco e não encaminha destinatários arbitrários. Em ambiente não demonstrativo, defina `MAILPIT_EMAIL_DEMO=` para desativar o alias.
- Se não houver status inicial ativo `Na fila` ou `Aberto`, cria ou reativa `Na fila` na própria transação de abertura do ticket.
- Cria o controle de deduplicação apenas se estiver ausente. Para isso e para criar status ausente, o usuário PostgreSQL da FastAPI precisa das permissões correspondentes (o usuário postgres do ambiente de demonstração já as possui).
- Persiste o ticket, mensagem, histórico e vínculo com ID Mailpit na mesma transação; falhas provocam rollback e permitem nova tentativa.
- Não depende do estado lido/não lido. E-mails pendentes já existentes no Mailpit serão reconsiderados; não reenvie o mesmo e-mail apenas para testar a correção. IDs Mailpit já processados não geram outro ticket na mesma operação.
- O destinatário gravado na mensagem corresponde ao endereço que originou o roteamento, inclusive quando o alias de demonstração é utilizado.

## Novo teste (opcional)

O envio é feito exclusivamente pelo script SMTP. No segundo PowerShell, dentro do backend:

```powershell
python scripts/enviar_email_teste.py --para suporte@demo.local --de cliente@demo.local --nome "Cliente Demo" --assunto "Falha de acesso" --mensagem "Não consigo acessar o sistema."
```

Acesse Triagem e Monitoramento com um usuário operacional pertencente à operação de destino. A listagem será atualizada automaticamente. Os endpoints de consulta originais e a autenticação permanecem inalterados.

## Limites e validação

A V3 não implementa novas ações de tratamento dos tickets reais (assumir, encaminhar, encerrar), anexos ou respostas por e-mail. Essas ações continuam fora do escopo da V2/V3.

12 testes unitários do importador passaram com HTTP simulado e conexões/cursor PostgreSQL simulados. A compilação Python passou. Não foi possível testar com o PostgreSQL e Mailpit locais do usuário; o ambiente de geração não dispõe de PostgreSQL ou do driver psycopg instalado. Para executar os testes na instalação local com dependências reais: `python -m unittest discover -s tests -p test_email_ingestao.py`.
