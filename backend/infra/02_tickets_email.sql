-- Executar no banco existente como o proprietário usado pela FastAPI.
BEGIN;
CREATE SCHEMA IF NOT EXISTS lufus_auth;
CREATE TABLE IF NOT EXISTS lufus_auth.email_recebido (
    id_mailpit text NOT NULL,
    id_operacao bigint NOT NULL REFERENCES lufus.operacao(id_operacao),
    id_ticket bigint REFERENCES lufus.ticket(id_ticket) ON DELETE SET NULL,
    importado_em timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (id_mailpit, id_operacao)
);
CREATE INDEX IF NOT EXISTS email_recebido_ticket_idx ON lufus_auth.email_recebido(id_ticket);
REVOKE ALL ON lufus_auth.email_recebido FROM PUBLIC, web_anon, web_authenticated;
COMMIT;
