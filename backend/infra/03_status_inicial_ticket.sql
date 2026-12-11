-- Executar no banco existente. Não altera tickets nem remove status existentes.
BEGIN;
INSERT INTO lufus.status_ticket (id_operacao, nome, finalizador, ativo)
SELECT o.id_operacao, 'Na fila', false, true
FROM lufus.operacao o
WHERE o.ativo AND NOT EXISTS (
    SELECT 1 FROM lufus.status_ticket s
    WHERE s.id_operacao=o.id_operacao AND lower(btrim(s.nome))='na fila'
      AND s.ativo AND NOT s.finalizador
)
ON CONFLICT (id_operacao, nome) DO UPDATE SET ativo=true, finalizador=false;
COMMIT;
SELECT id_operacao, id_status_ticket, nome, ativo, finalizador
FROM lufus.status_ticket ORDER BY id_operacao, id_status_ticket;
