
from leitor import obter_emails


lista_emails = obter_emails()

print(f"Total de e-mails: {len(lista_emails)}")

for email in lista_emails:
    print("\nEstrutura completa da mensagem:")
    print("\n--------------------------")
    print("ID:", email["id"])
    print("Remetente:", email["remetente"])
    print("Destinatários:", email["destinatarios"])
    print("Assunto:", email["assunto"])
    print("Data:", email["data"])
    print("Corpo em texto:", email["corpo_texto"])
    print("Corpo em HTML:", email["corpo_html"])

    print("Nome do remetente:", email["remetente"]["nome"])
    print("E-mail do remetente:", email["remetente"]["endereco"])

    print("Destinatários:")

    for destinatario in email["destinatarios"]:
        print("Nome:", destinatario["nome"])
        print("E-mail:", destinatario["endereco"])