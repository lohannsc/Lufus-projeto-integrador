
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

        resposta_cabecalhos = requests.get(
            f"{BASE_URL}/message/{identificador}/headers"
        )
        resposta_cabecalhos.raise_for_status()

        cabecalhos = resposta_cabecalhos.json()

        message_id = cabecalhos.get("Message-Id", [None])[0]
        in_reply_to = cabecalhos.get("In-Reply-To", [None])[0]
        references = cabecalhos.get("References", [None])[0]
                

        dados_email = {
            "message_id": message_id,
            "in_reply_to": in_reply_to,
            "references": references,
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
        "cc": [
            {
                "nome": destinatario["Name"],
                "endereco": destinatario["Address"]
            }
            for destinatario in email.get("Cc", [])
        ],

        "responder_para": [
            {
                "nome": destinatario["Name"],
                "endereco": destinatario["Address"]
            }
            for destinatario in email.get("ReplyTo", [])
        ],

            "assunto": email["Subject"],
            "data": email["Date"],
            "corpo_texto": email["Text"],
            "corpo_html": email["HTML"]
}
        emails.append(dados_email)
        print("IDENTIFICADORES:", dados_email["message_id"], dados_email["in_reply_to"], dados_email["references"])
    return emails


def preparar_dados_solicitacao(email):

    nome = (
        email["remetente"]["nome"]
        or email["remetente"]["endereco"]
    ).strip()

    endereco = email["remetente"]["endereco"].strip()

    assunto = email["assunto"].strip()

    descricao = (
        email["corpo_texto"]
        or email["corpo_html"]
        or ""
    )

    descricao = descricao.strip()

    dados_solicitacao = {
        "nome_solicitante": nome,
        "email_solicitante": endereco,
        "assunto": assunto,
        "descricao_inicial": descricao,
        "origem": "EMAIL"
    }

    return dados_solicitacao


def validar_dados_solicitacao(dados_solicitacao):

    campos_obrigatorios = [
        "nome_solicitante",
        "email_solicitante",
        "assunto",
        "descricao_inicial"
    ]

    campos_vazios = [
        campo
        for campo in campos_obrigatorios
        if not dados_solicitacao.get(campo, "").strip()
    ]

    if campos_vazios:
        return {
            "valido": False,
            "erros": campos_vazios,
            "mensagem": "A solicitação possui campos obrigatórios vazios."
        }

    return {
        "valido": True,
        "erros": [],
        "mensagem": "Solicitação validada com sucesso."
    }

def separar_emails(emails):

    validos = []
    rejeitados = []

    for email in emails:

        dados_solicitacao = preparar_dados_solicitacao(email)
        resultado = validar_dados_solicitacao(dados_solicitacao)

        registro = {
            "email": email,
            "dados_solicitacao": dados_solicitacao,
            "validacao": resultado
        }

        if resultado["valido"]:
            validos.append(registro)

        else:
            rejeitados.append(registro)

    return {
        "validos": validos,
        "rejeitados": rejeitados
    }
