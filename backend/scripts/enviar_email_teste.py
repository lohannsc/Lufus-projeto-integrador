"""Simula um solicitante externo, sem dependências de terceiros."""
import argparse
import smtplib
from email.message import EmailMessage
from email.utils import formataddr, make_msgid


def main():
    p = argparse.ArgumentParser(description='Envia uma solicitação ao Mailpit via SMTP')
    p.add_argument('--host', default='127.0.0.1')
    p.add_argument('--porta', type=int, default=1025)
    p.add_argument('--para', required=True, help='email_atendimento da operação')
    p.add_argument('--de', default='cliente@demo.local')
    p.add_argument('--nome', default='Solicitante Demo')
    p.add_argument('--assunto', default='Não consigo acessar o sistema')
    p.add_argument('--mensagem', default='Olá, preciso de ajuda para acessar o sistema.')
    args = p.parse_args()
    msg = EmailMessage()
    msg['From'] = formataddr((args.nome, args.de))
    msg['To'] = args.para
    msg['Subject'] = args.assunto
    msg['Message-ID'] = make_msgid()
    msg.set_content(args.mensagem)
    with smtplib.SMTP(args.host, args.porta, timeout=5) as smtp:
        smtp.send_message(msg)
    print(f'E-mail aceito pelo Mailpit: {msg["Message-ID"]}')


if __name__ == '__main__':
    main()
