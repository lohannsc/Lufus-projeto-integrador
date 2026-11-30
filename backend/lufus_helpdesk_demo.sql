-- ============================================================================
-- LUFUS HELPDESK — BANCO DE DADOS DEMO
-- PostgreSQL
--
-- Escopo desta versão:
--   * autenticação e autorização de usuários;
--   * estrutura organizacional básica;
--   * fluxo simplificado de ticket e demandas;
--   * classificação, atribuição, assentamentos e histórico;
--   * configuração simplificada de SLA.
--
-- IMPORTANTE:
--   Este é um esquema físico simplificado para a DEMO, não o MER definitivo.
--   Os campos mínimos de algumas entidades foram propostos para viabilizar
--   o processo demonstrado. Eles não devem ser tratados como atributos já
--   aprovados na documentação conceitual.
--
--   A senha deve ser armazenada como hash produzido pelo backend
--   (ex.: Argon2id ou bcrypt). Nunca grave senha em texto puro.
-- ============================================================================

BEGIN;

CREATE SCHEMA IF NOT EXISTS lufus;
SET search_path TO lufus, public;

-- ---------------------------------------------------------------------------
-- 1. OPERAÇÃO E ESTRUTURA ORGANIZACIONAL
-- ---------------------------------------------------------------------------

CREATE TABLE operacao (
    id_operacao       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome              VARCHAR(120) NOT NULL,
    email_atendimento VARCHAR(254) NOT NULL,
    data_criacao      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ativo             BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE departamento (
    id_departamento BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_operacao     BIGINT NOT NULL REFERENCES operacao(id_operacao),
    nome            VARCHAR(100) NOT NULL,
    data_criacao    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ativo           BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_departamento_operacao_nome UNIQUE (id_operacao, nome),
    CONSTRAINT uq_departamento_operacao_id UNIQUE (id_operacao, id_departamento)
);

CREATE TABLE equipe (
    id_equipe       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_departamento BIGINT NOT NULL REFERENCES departamento(id_departamento),
    nome            VARCHAR(100) NOT NULL,
    data_criacao    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ativo           BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_equipe_departamento_nome UNIQUE (id_departamento, nome),
    CONSTRAINT uq_equipe_departamento_id UNIQUE (id_departamento, id_equipe)
);

-- ---------------------------------------------------------------------------
-- 2. AUTENTICAÇÃO, PERFIS, FUNÇÕES E PERMISSÕES
-- ---------------------------------------------------------------------------

CREATE TABLE funcao_operacional (
    id_funcao_operacional BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_operacao            BIGINT NOT NULL REFERENCES operacao(id_operacao),
    nome                   VARCHAR(60) NOT NULL,
    ativo                  BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_funcao_operacao_nome UNIQUE (id_operacao, nome),
    CONSTRAINT uq_funcao_operacao_id UNIQUE (id_operacao, id_funcao_operacional)
);

CREATE TABLE perfil_acesso (
    id_perfil_acesso BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_operacao      BIGINT NOT NULL REFERENCES operacao(id_operacao),
    nome             VARCHAR(60) NOT NULL,
    descricao        TEXT,
    protegido        BOOLEAN NOT NULL DEFAULT FALSE,
    ativo            BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_perfil_operacao_nome UNIQUE (id_operacao, nome),
    CONSTRAINT uq_perfil_operacao_id UNIQUE (id_operacao, id_perfil_acesso)
);

CREATE TABLE permissao (
    id_permissao BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_operacao  BIGINT NOT NULL REFERENCES operacao(id_operacao),
    codigo       VARCHAR(100) NOT NULL,
    descricao    VARCHAR(180),
    CONSTRAINT uq_permissao_operacao_codigo UNIQUE (id_operacao, codigo),
    CONSTRAINT uq_permissao_operacao_id UNIQUE (id_operacao, id_permissao)
);

CREATE TABLE perfil_permissao (
    id_perfil_permissao BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_perfil_acesso   BIGINT NOT NULL REFERENCES perfil_acesso(id_perfil_acesso),
    id_permissao       BIGINT NOT NULL REFERENCES permissao(id_permissao),
    CONSTRAINT uq_perfil_permissao UNIQUE (id_perfil_acesso, id_permissao)
);

CREATE TABLE usuario (
    id_usuario                   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_operacao                  BIGINT NOT NULL REFERENCES operacao(id_operacao),
    id_perfil_acesso             BIGINT NOT NULL,
    id_funcao_operacional        BIGINT NULL,
    nome_completo                VARCHAR(160) NOT NULL,
    username                     VARCHAR(80) NOT NULL UNIQUE,
    email                        VARCHAR(254) NOT NULL UNIQUE,
    senha_hash                   TEXT NOT NULL,
    avatar                       TEXT,
    data_criacao                 TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ativo                        BOOLEAN NOT NULL DEFAULT TRUE,
    alteracao_senha_obrigatoria  BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT fk_usuario_perfil_mesma_operacao
        FOREIGN KEY (id_operacao, id_perfil_acesso)
        REFERENCES perfil_acesso(id_operacao, id_perfil_acesso),
    CONSTRAINT fk_usuario_funcao_mesma_operacao
        FOREIGN KEY (id_operacao, id_funcao_operacional)
        REFERENCES funcao_operacional(id_operacao, id_funcao_operacional)
);

CREATE TABLE equipe_atendente (
    id_equipe_atendente BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_equipe           BIGINT NOT NULL REFERENCES equipe(id_equipe),
    id_usuario          BIGINT NOT NULL REFERENCES usuario(id_usuario),
    data_inicio_vinculo DATE NOT NULL,
    data_fim_vinculo    DATE,
    CONSTRAINT ck_equipe_atendente_periodo
        CHECK (data_fim_vinculo IS NULL OR data_fim_vinculo >= data_inicio_vinculo)
);

CREATE UNIQUE INDEX uq_atendente_vinculo_vigente
    ON equipe_atendente (id_usuario)
    WHERE data_fim_vinculo IS NULL;

CREATE TABLE departamento_supervisor (
    id_departamento_supervisor BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_departamento            BIGINT NOT NULL REFERENCES departamento(id_departamento),
    id_usuario                 BIGINT NOT NULL REFERENCES usuario(id_usuario),
    data_inicio_vinculo        DATE NOT NULL,
    data_fim_vinculo           DATE,
    CONSTRAINT ck_departamento_supervisor_periodo
        CHECK (data_fim_vinculo IS NULL OR data_fim_vinculo >= data_inicio_vinculo)
);

CREATE UNIQUE INDEX uq_departamento_supervisor_vigente
    ON departamento_supervisor (id_departamento, id_usuario)
    WHERE data_fim_vinculo IS NULL;

CREATE TABLE equipe_supervisor (
    id_equipe_supervisor BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_equipe            BIGINT NOT NULL REFERENCES equipe(id_equipe),
    id_usuario           BIGINT NOT NULL REFERENCES usuario(id_usuario),
    data_inicio_vinculo DATE NOT NULL,
    data_fim_vinculo    DATE,
    CONSTRAINT ck_equipe_supervisor_periodo
        CHECK (data_fim_vinculo IS NULL OR data_fim_vinculo >= data_inicio_vinculo)
);

CREATE UNIQUE INDEX uq_equipe_supervisor_vigente
    ON equipe_supervisor (id_equipe, id_usuario)
    WHERE data_fim_vinculo IS NULL;

CREATE TABLE registro_acesso (
    id_registro_acesso BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_usuario         BIGINT REFERENCES usuario(id_usuario),
    data_hora          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    sucesso            BOOLEAN NOT NULL,
    endereco_ip        INET,
    detalhe             TEXT
);

-- ---------------------------------------------------------------------------
-- 3. TABELAS DE APOIO AO FLUXO
-- ---------------------------------------------------------------------------

CREATE TABLE status_ticket (
    id_status_ticket BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_operacao      BIGINT NOT NULL REFERENCES operacao(id_operacao),
    nome             VARCHAR(50) NOT NULL,
    finalizador      BOOLEAN NOT NULL DEFAULT FALSE,
    ativo            BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_status_ticket UNIQUE (id_operacao, nome),
    CONSTRAINT uq_status_ticket_operacao_id UNIQUE (id_operacao, id_status_ticket)
);

CREATE TABLE status_demanda (
    id_status_demanda BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_operacao       BIGINT NOT NULL REFERENCES operacao(id_operacao),
    nome              VARCHAR(50) NOT NULL,
    finalizador       BOOLEAN NOT NULL DEFAULT FALSE,
    ativo             BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_status_demanda UNIQUE (id_operacao, nome),
    CONSTRAINT uq_status_demanda_operacao_id UNIQUE (id_operacao, id_status_demanda)
);

CREATE TABLE prioridade (
    id_prioridade BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_operacao   BIGINT NOT NULL REFERENCES operacao(id_operacao),
    nome          VARCHAR(40) NOT NULL,
    nivel         SMALLINT NOT NULL,
    ativo         BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_prioridade_nome UNIQUE (id_operacao, nome),
    CONSTRAINT uq_prioridade_nivel UNIQUE (id_operacao, nivel),
    CONSTRAINT uq_prioridade_operacao_id UNIQUE (id_operacao, id_prioridade)
);

CREATE TABLE categoria (
    id_categoria BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_departamento BIGINT NOT NULL REFERENCES departamento(id_departamento),
    nome          VARCHAR(100) NOT NULL,
    ativo         BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_categoria_departamento_nome UNIQUE (id_departamento, nome),
    CONSTRAINT uq_categoria_departamento_id UNIQUE (id_departamento, id_categoria)
);

CREATE TABLE subcategoria (
    id_subcategoria BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_categoria    BIGINT NOT NULL REFERENCES categoria(id_categoria),
    id_equipe       BIGINT NOT NULL REFERENCES equipe(id_equipe),
    nome            VARCHAR(100) NOT NULL,
    ativo           BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_subcategoria_categoria_nome UNIQUE (id_categoria, nome),
    CONSTRAINT uq_subcategoria_categoria_id UNIQUE (id_categoria, id_subcategoria)
);

CREATE TABLE tipo_servico (
    id_tipo_servico BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_subcategoria BIGINT NOT NULL REFERENCES subcategoria(id_subcategoria),
    nome            VARCHAR(100) NOT NULL,
    ativo           BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_tipo_servico_subcategoria_nome UNIQUE (id_subcategoria, nome),
    CONSTRAINT uq_tipo_servico_subcategoria_id UNIQUE (id_subcategoria, id_tipo_servico)
);

CREATE TABLE servico (
    id_servico      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_tipo_servico BIGINT NOT NULL REFERENCES tipo_servico(id_tipo_servico),
    id_prioridade   BIGINT NOT NULL REFERENCES prioridade(id_prioridade),
    nome            VARCHAR(120) NOT NULL,
    descricao       TEXT,
    ativo           BOOLEAN NOT NULL DEFAULT TRUE
);

-- ---------------------------------------------------------------------------
-- 4. TICKETS E DEMANDAS
-- ---------------------------------------------------------------------------

CREATE TABLE ticket (
    id_ticket          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_operacao        BIGINT NOT NULL REFERENCES operacao(id_operacao),
    id_status_ticket   BIGINT NOT NULL REFERENCES status_ticket(id_status_ticket),
    id_ticket_anterior BIGINT REFERENCES ticket(id_ticket),
    numero_ticket      BIGINT NOT NULL,
    nome_solicitante   VARCHAR(160) NOT NULL,
    email_solicitante  VARCHAR(254) NOT NULL,
    assunto            VARCHAR(180) NOT NULL,
    descricao_inicial  TEXT NOT NULL,
    origem             VARCHAR(20) NOT NULL DEFAULT 'EMAIL',
    data_abertura      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    data_encerramento  TIMESTAMP,
    CONSTRAINT uq_ticket_operacao_numero UNIQUE (id_operacao, numero_ticket),
    CONSTRAINT ck_ticket_origem CHECK (origem IN ('EMAIL', 'MANUAL')),
    CONSTRAINT ck_ticket_encerramento
        CHECK (data_encerramento IS NULL OR data_encerramento >= data_abertura)
);

CREATE TABLE demanda (
    id_demanda          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_ticket           BIGINT NOT NULL REFERENCES ticket(id_ticket),
    id_status_demanda   BIGINT NOT NULL REFERENCES status_demanda(id_status_demanda),
    id_prioridade       BIGINT NOT NULL REFERENCES prioridade(id_prioridade),
    id_categoria        BIGINT NOT NULL REFERENCES categoria(id_categoria),
    id_subcategoria     BIGINT NOT NULL REFERENCES subcategoria(id_subcategoria),
    id_tipo_servico     BIGINT NOT NULL REFERENCES tipo_servico(id_tipo_servico),
    id_servico          BIGINT REFERENCES servico(id_servico),
    titulo              VARCHAR(180) NOT NULL,
    descricao           TEXT,
    data_criacao        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    data_encerramento   TIMESTAMP
);

CREATE TABLE atribuicao_demanda (
    id_atribuicao_demanda BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_demanda            BIGINT NOT NULL REFERENCES demanda(id_demanda),
    id_departamento       BIGINT NOT NULL REFERENCES departamento(id_departamento),
    id_equipe             BIGINT REFERENCES equipe(id_equipe),
    id_usuario            BIGINT REFERENCES usuario(id_usuario),
    data_atribuicao       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    data_fim               TIMESTAMP,
    observacao             TEXT,
    CONSTRAINT ck_atribuicao_periodo
        CHECK (data_fim IS NULL OR data_fim >= data_atribuicao)
);

CREATE INDEX ix_atribuicao_demanda_atual
    ON atribuicao_demanda (id_demanda, data_atribuicao DESC);

CREATE TABLE assentamento (
    id_assentamento BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_ticket       BIGINT REFERENCES ticket(id_ticket),
    id_demanda      BIGINT REFERENCES demanda(id_demanda),
    id_usuario      BIGINT NOT NULL REFERENCES usuario(id_usuario),
    conteudo        TEXT NOT NULL,
    interno         BOOLEAN NOT NULL DEFAULT TRUE,
    data_criacao    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_assentamento_um_destino
        CHECK (
            (id_ticket IS NOT NULL AND id_demanda IS NULL)
            OR
            (id_ticket IS NULL AND id_demanda IS NOT NULL)
        )
);

CREATE TABLE mensagem (
    id_mensagem  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_ticket    BIGINT NOT NULL REFERENCES ticket(id_ticket),
    id_usuario   BIGINT REFERENCES usuario(id_usuario),
    remetente    VARCHAR(254) NOT NULL,
    destinatario VARCHAR(254),
    conteudo     TEXT NOT NULL,
    direcao      VARCHAR(10) NOT NULL,
    data_criacao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_mensagem_direcao CHECK (direcao IN ('ENTRADA', 'SAIDA'))
);

CREATE TABLE historico_fluxo (
    id_historico_fluxo BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_ticket          BIGINT REFERENCES ticket(id_ticket),
    id_demanda         BIGINT REFERENCES demanda(id_demanda),
    id_usuario         BIGINT REFERENCES usuario(id_usuario),
    evento             VARCHAR(100) NOT NULL,
    descricao          TEXT,
    data_hora          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_historico_um_destino
        CHECK (
            (id_ticket IS NOT NULL AND id_demanda IS NULL)
            OR
            (id_ticket IS NULL AND id_demanda IS NOT NULL)
        )
);

-- ---------------------------------------------------------------------------
-- 5. SLA SIMPLIFICADO
-- ---------------------------------------------------------------------------

CREATE TABLE configuracao_sla (
    id_configuracao_sla BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_operacao         BIGINT NOT NULL REFERENCES operacao(id_operacao),
    nome                VARCHAR(100) NOT NULL,
    ativo               BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_configuracao_sla_nome UNIQUE (id_operacao, nome),
    CONSTRAINT uq_configuracao_sla_operacao_id UNIQUE (id_operacao, id_configuracao_sla)
);

CREATE TABLE tipo_servico_sla (
    id_tipo_servico_sla BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_tipo_servico     BIGINT NOT NULL REFERENCES tipo_servico(id_tipo_servico),
    id_configuracao_sla BIGINT NOT NULL REFERENCES configuracao_sla(id_configuracao_sla),
    CONSTRAINT uq_tipo_servico_sla UNIQUE (id_tipo_servico, id_configuracao_sla)
);

CREATE TABLE versao_sla (
    id_versao_sla      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_configuracao_sla BIGINT NOT NULL REFERENCES configuracao_sla(id_configuracao_sla),
    numero_versao      INTEGER NOT NULL,
    data_inicio        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    data_fim            TIMESTAMP,
    ativa               BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT uq_versao_sla UNIQUE (id_configuracao_sla, numero_versao),
    CONSTRAINT ck_versao_sla_periodo
        CHECK (data_fim IS NULL OR data_fim >= data_inicio)
);

CREATE UNIQUE INDEX uq_versao_sla_ativa
    ON versao_sla (id_configuracao_sla)
    WHERE ativa = TRUE;

CREATE TABLE parametro_sla (
    id_parametro_sla       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_versao_sla          BIGINT NOT NULL REFERENCES versao_sla(id_versao_sla),
    id_prioridade          BIGINT NOT NULL REFERENCES prioridade(id_prioridade),
    prazo_primeira_resposta INTEGER NOT NULL,
    prazo_resolucao         INTEGER NOT NULL,
    CONSTRAINT uq_parametro_sla_versao_prioridade
        UNIQUE (id_versao_sla, id_prioridade),
    CONSTRAINT ck_parametro_sla_prazos
        CHECK (prazo_primeira_resposta > 0 AND prazo_resolucao > 0)
);

-- ---------------------------------------------------------------------------
-- 6. DADOS INICIAIS DA DEMO
-- ---------------------------------------------------------------------------

INSERT INTO operacao (nome, email_atendimento)
VALUES ('Operação Demo', 'suporte@demo.local');

-- Departamento Central é criado como estrutura padrão da operação demo.
INSERT INTO departamento (id_operacao, nome)
SELECT id_operacao, 'Central'
FROM operacao
WHERE nome = 'Operação Demo';

INSERT INTO equipe (id_departamento, nome)
SELECT id_departamento, 'Triagem'
FROM departamento
WHERE nome = 'Central';

INSERT INTO equipe (id_departamento, nome)
SELECT id_departamento, 'Validação'
FROM departamento
WHERE nome = 'Central';

INSERT INTO funcao_operacional (id_operacao, nome)
SELECT operacao.id_operacao, funcoes.nome_funcao
FROM operacao
CROSS JOIN (VALUES
    ('Administrador'),
    ('Gerente'),
    ('Supervisor'),
    ('Atendente Técnico'),
    ('Atendente de Triagem')
) AS funcoes(nome_funcao)
WHERE operacao.nome = 'Operação Demo';

INSERT INTO perfil_acesso (id_operacao, nome, protegido)
SELECT operacao.id_operacao, perfis.nome_perfil, perfis.protegido
FROM operacao
CROSS JOIN (VALUES
    ('Administrador', TRUE),
    ('Gerente', TRUE),
    ('Supervisor', FALSE),
    ('Atendente Técnico', FALSE),
    ('Atendente de Triagem', FALSE),
    ('Não Atribuído', FALSE)
) AS perfis(nome_perfil, protegido)
WHERE operacao.nome = 'Operação Demo';

INSERT INTO status_ticket (id_operacao, nome, finalizador)
SELECT operacao.id_operacao, status.nome_status, status.finalizador
FROM operacao
CROSS JOIN (VALUES
    ('Aberto', FALSE),
    ('Em triagem', FALSE),
    ('Aguardando atendimento', FALSE),
    ('Encerrado', TRUE),
    ('Cancelado', TRUE)
) AS status(nome_status, finalizador)
WHERE operacao.nome = 'Operação Demo';

INSERT INTO status_demanda (id_operacao, nome, finalizador)
SELECT operacao.id_operacao, status.nome_status, status.finalizador
FROM operacao
CROSS JOIN (VALUES
    ('Pendente', FALSE),
    ('Em atendimento', FALSE),
    ('Aguardando validação', FALSE),
    ('Em revisão', FALSE),
    ('Encerrada', TRUE)
) AS status(nome_status, finalizador)
WHERE operacao.nome = 'Operação Demo';

INSERT INTO prioridade (id_operacao, nome, nivel)
SELECT operacao.id_operacao, prioridades.nome_prioridade, prioridades.nivel
FROM operacao
CROSS JOIN (VALUES
    ('Baixa', 1),
    ('Normal', 2),
    ('Alta', 3),
    ('Urgente', 4)
) AS prioridades(nome_prioridade, nivel)
WHERE operacao.nome = 'Operação Demo';

-- Permissões demonstrativas. O backend deve validar as permissões em cada ação.
INSERT INTO permissao (id_operacao, codigo, descricao)
SELECT id_operacao, p.codigo, p.descricao
FROM operacao
CROSS JOIN (VALUES
    ('usuario.visualizar', 'Consultar usuários'),
    ('usuario.criar', 'Cadastrar usuários'),
    ('usuario.editar', 'Editar dados cadastrais'),
    ('usuario.ativar_desativar', 'Ativar ou desativar usuários'),
    ('perfil.gerenciar', 'Gerenciar perfis e permissões'),
    ('equipe.gerenciar', 'Gerenciar equipes e alocações'),
    ('ticket.visualizar', 'Consultar tickets'),
    ('ticket.triar', 'Realizar triagem de tickets'),
    ('demanda.criar', 'Criar demandas'),
    ('demanda.atribuir', 'Distribuir demandas'),
    ('demanda.atender', 'Atender demandas'),
    ('demanda.validar', 'Validar resolução de demandas'),
    ('relatorio.visualizar', 'Consultar relatórios')
) AS p(codigo, descricao)
WHERE operacao.nome = 'Operação Demo';

-- Não é criado usuário administrador com senha fixa.
-- Cadastre o primeiro usuário pelo backend, gerando senha_hash com Argon2id/bcrypt.
-- Associe-o ao perfil Administrador e à função Administrador conforme a regra de negócio.

COMMIT;

-- ============================================================================
-- FIM DO SCRIPT
-- ============================================================================
