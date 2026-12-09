
import requests


BASE_URL = "http://localhost:8025/api/v1"


def obter_emails():

    resposta = requests.get(f"{BASE_URL}/messages")
    resposta.raise_for_status()

    dados = resposta.json()
    
    mensagens = dados["messages"]

    emails = []

    for mensagem in mensagens:

        identificador = mensagem["ID"]

        resposta = requests.get(
            f"{BASE_URL}/message/{identificador}"
        )
        resposta.raise_for_status()

        email = resposta.json()

        dados_email = {
            "id": identificador,

            "remetente": {
             "nome": email["From"]["Name"],
            "endereco": email["From"]["Address"]
            },

            "destinatarios": [
                {
                    "nome": destinatario["Name"],
                    "endereco": destinatario["Address"]
                }
            for destinatario in email["To"]
        ],

            "assunto": email["Subject"],
            "data": email["Date"],
            "corpo_texto": email["Text"],
            "corpo_html": email["HTML"]
}
    emails.append(dados_email)
    return emails
