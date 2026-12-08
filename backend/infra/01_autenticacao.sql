-- Executar no banco existente como proprietário/administrador. Não recria dados.
BEGIN;
DO $$ BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='web_authenticated') THEN
        CREATE ROLE web_authenticated NOLOGIN NOINHERIT;
    END IF;
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='web_anon') THEN
        CREATE ROLE web_anon NOLOGIN NOINHERIT;
    END IF;
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='authenticator') THEN
        CREATE ROLE authenticator LOGIN NOINHERIT;
    END IF;
END $$;
GRANT web_anon, web_authenticated TO authenticator;
CREATE SCHEMA IF NOT EXISTS lufus_auth;
REVOKE ALL ON SCHEMA lufus_auth FROM PUBLIC, web_anon, web_authenticated;
CREATE TABLE IF NOT EXISTS lufus_auth.sessao (
    jti uuid PRIMARY KEY,
    id_usuario bigint NOT NULL REFERENCES lufus.usuario(id_usuario) ON DELETE CASCADE,
    expira_em timestamptz NOT NULL,
    revogado_em timestamptz
);
CREATE INDEX IF NOT EXISTS sessao_usuario_idx ON lufus_auth.sessao(id_usuario);
-- Revoga permissões anônimas presentes no dump original.
REVOKE ALL ON ALL TABLES IN SCHEMA lufus FROM PUBLIC, web_anon, web_authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA lufus FROM PUBLIC, web_anon, web_authenticated;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA lufus FROM PUBLIC, web_anon, web_authenticated;
GRANT USAGE ON SCHEMA lufus TO web_anon, web_authenticated;
-- Leitura de catálogos; nenhuma permissão para alterar perfis/contas.
GRANT SELECT ON lufus.operacao, lufus.departamento, lufus.equipe, lufus.funcao_operacional,
 lufus.perfil_acesso, lufus.status_ticket, lufus.status_demanda, lufus.prioridade,
 lufus.categoria, lufus.subcategoria, lufus.tipo_servico, lufus.servico TO web_authenticated;
-- CRUD operacional de demonstração. Sem isolamento por usuário/operação.
GRANT SELECT, INSERT, UPDATE, DELETE ON lufus.ticket, lufus.demanda, lufus.assentamento,
 lufus.mensagem, lufus.atribuicao_demanda TO web_authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA lufus TO web_authenticated;
-- Apenas colunas não sensíveis da conta; consultar com select explícito.
GRANT SELECT (id_usuario,id_operacao,id_perfil_acesso,id_funcao_operacional,nome_completo,username,avatar,ativo)
 ON lufus.usuario TO web_authenticated;
-- Verifica sessão também no PostgREST, inclusive após logout.
CREATE OR REPLACE FUNCTION lufus.verificar_sessao_jwt() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE claims jsonb := COALESCE(NULLIF(current_setting('request.jwt.claims', true), ''), '{}')::jsonb;
BEGIN
    IF claims->>'role' IS DISTINCT FROM 'web_authenticated' THEN
        RAISE SQLSTATE 'PT401' USING MESSAGE = 'Autenticação obrigatória';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM lufus_auth.sessao s JOIN lufus.usuario u ON u.id_usuario=s.id_usuario
       JOIN lufus.perfil_acesso p ON p.id_perfil_acesso=u.id_perfil_acesso AND p.id_operacao=u.id_operacao
       WHERE s.jti::text=claims->>'jti' AND s.id_usuario::text=claims->>'sub'
       AND s.expira_em>now() AND s.revogado_em IS NULL AND u.ativo AND p.ativo) THEN
        RAISE SQLSTATE 'PT401' USING MESSAGE = 'Sessão inválida ou revogada';
    END IF;
END $$;
REVOKE ALL ON FUNCTION lufus.verificar_sessao_jwt() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lufus.verificar_sessao_jwt() TO web_anon, web_authenticated;
NOTIFY pgrst, 'reload schema';
COMMIT;
