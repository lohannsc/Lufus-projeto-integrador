
import smtplib
from email.message import EmailMessage

mensagem = EmailMessage()

mensagem["From"] = "solicitante@teste.com"
mensagem["To"] = "suporte@lufus.com"
mensagem["Subject"] = "Teste de abertura de chamado"

mensagem.set_content("""
Olá, equipe de suporte!

Esta é a versão em texto simples.
""")

mensagem.add_alternative("""
<html>
    <body>
        <h2>Olá, equipe de suporte!</h2>
        <p>Esta é a versão HTML do e-mail.</p>
        <p>Estamos testando o recebimento pelo Lufus.</p>
    </body>
</html>
""", subtype="html")

with smtplib.SMTP("localhost", 1025) as servidor:
    servidor.send_message(mensagem)

print("E-mail enviado com sucesso!")
