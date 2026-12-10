
from leitor import obter_emails, separar_emails


lista_emails = obter_emails()[::-1]

resultado = separar_emails(lista_emails)

emails_validos = resultado["validos"]
emails_rejeitados = resultado["rejeitados"]

todos_registros = emails_validos + emails_rejeitados

print("#" * 60)
print(f"TOTAL DE E-MAILS RECEBIDOS: {len(lista_emails)}")
print(f"E-MAILS VÁLIDOS: {len(emails_validos)}")
print(f"E-MAILS REJEITADOS: {len(emails_rejeitados)}")
print("#" * 60)


for numero, registro in enumerate(todos_registros, start=1):

    email = registro["email"]
    dados_solicitacao = registro["dados_solicitacao"]

    print("=" * 60)
    print(f"E-MAIL Nº {numero:02d} — IDENTIFICAÇÃO")
    print("=" * 60)

    print(f"ID: {email['id']}")
    print(f"Data: {email['data']}")
    print(f"Assunto: {email['assunto']}")

    print("-" * 60)
    print("REMETENTE")
    print("-" * 60)
    print(f"Nome: {email['remetente']['nome']}")
    print(f"E-mail: {email['remetente']['endereco']}")
    print("-" * 60)
    print("DESTINATÁRIOS")
    print("-" * 60)

    for destinatario in email["destinatarios"]:
        print(f"Nome: {destinatario['nome']}")
        print(f"E-mail: {destinatario['endereco']}")

    print("-" * 60)
    print("CÓPIA (CC)")
    print("-" * 60)

    if email["cc"]:
        for destinatario in email["cc"]:
            print(f"Nome: {destinatario['nome']}")
            print(f"E-mail: {destinatario['endereco']}")
    else:
        print("Nenhum destinatário em cópia.")

    print("-" * 60)
    print("RESPONDER PARA (REPLY-TO)")
    print("-" * 60)

    if email["responder_para"]:
        for destinatario in email["responder_para"]:
            print(f"Nome: {destinatario['nome']}")
            print(f"E-mail: {destinatario['endereco']}")
    else:
        print("Nenhum endereço de resposta alternativo.")

    print("-" * 60)
    print("CONTEÚDO DO E-MAIL")
    print("-" * 60)

    print("Texto simples:")
    print(email["corpo_texto"] or "Não disponível.")

    print("HTML:")
    print(email["corpo_html"] or "Não disponível.")

    print("-" * 60)
    print("DADOS DA SOLICITAÇÃO")
    print("-" * 60)

    print(f"Nome: {dados_solicitacao['nome_solicitante']}")
    print(f"E-mail: {dados_solicitacao['email_solicitante']}")
    print(f"Assunto: {dados_solicitacao['assunto']}")
    print(f"Descrição: {dados_solicitacao['descricao_inicial']}")
    print(f"Origem: {dados_solicitacao['origem']}")
      
    # for numero, email in enumerate(lista_emails, start=1):

    print("\n" + "-" * 60)
    print("VALIDAÇÃO DA SOLICITAÇÃO")
    print("-" * 60)

    if registro["validacao"]["valido"]:
        print("Status: VÁLIDO")

else:
    print("Status: REJEITADO")

print(registro["validacao"]["mensagem"])

if registro["validacao"]["erros"]:
    print("Motivos:")

    for erro in registro["validacao"]["erros"]:
        print(f"- Campo obrigatório vazio: {erro}")

    print("\n" + "=" * 80 + "\n")
     
    