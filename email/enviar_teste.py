
import smtplib
from email.message import EmailMessage

mensagem = EmailMessage()
mensagem["In-Reply-To"] = "<7PVIKYvcfqnAyVs2K7uRNH@mailpit>"
mensagem["References"] = "<7PVIKYvcfqnAyVs2K7uRNH@mailpit>"

mensagem["From"] = "solicitante@teste.com"
mensagem["To"] = "suporte@lufus.com"
mensagem["Cc"] = "coordenacao@lufus.com"
mensagem["Reply-To"] = "contato@empresa.com"
mensagem["Subject"] = ""
mensagem.set_content("")
mensagem.add_alternative("", subtype="html")

with smtplib.SMTP("localhost", 1025) as servidor:
    servidor.send_message(mensagem)
print("E-mail enviado com sucesso!")
