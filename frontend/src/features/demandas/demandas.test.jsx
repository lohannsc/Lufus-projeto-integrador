// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { createMemoryRouter, RouterProvider } from 'react-router'
import ToastProvider from '@/components/ui/ToastProvider'
import { createQueryClient } from '@/app/queryClient'
import { routes } from '@/app/router'
import SessionProvider from '@/app/session/SessionProvider'
import { getDb } from '@/mocks/db'
import { AGORA, U } from '@/test/fixtures'
import { eventosChecklist } from '@/mocks/domain/auditoria'

/*
 * Demandas (Etapa 8): Minha Fila, Fila Geral da Equipe e Detalhes da Demanda,
 * com as operações da API simulada (assumir, retirar, serviços, assentamentos,
 * concluir para validação) e as permissões por função.
 *
 * Carga simulada (src/mocks/seed.js), Equipe Infraestrutura & Redes (limite 5):
 * Camila responde por DM-7799, DM-7811, DM-7814 e DM-7815 (4 / 5);
 * DM-7818 (Pendente) e DM-7802 (Pendente em atendimento) estão sem responsável.
 */

function abrirComo(userId, path = '/demandas') {
  sessionStorage.setItem('lufus.demo.session', JSON.stringify({ status: 'active', userId }))
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <QueryClientProvider client={createQueryClient()}>
      <SessionProvider>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </SessionProvider>
    </QueryClientProvider>,
  )
  return router
}

const demandaDb = (numero) => getDb().demandas.find((d) => d.numero_demanda === numero)
const demandaPath = (numero) => `/demandas/${demandaDb(numero).id_demanda}`
const statusDe = (numero) =>
  getDb().statusDemanda.find((s) => s.id_status_demanda === demandaDb(numero).id_status_demanda)
    .codigo
const heading = (name) => screen.findByRole('heading', { level: 1, name })
const card = (codigo) => screen.findByRole('button', { name: new RegExp(`^${codigo} — `) })
const codigosDosCards = (regiao) =>
  within(regiao)
    .getAllByRole('button', { name: /^DM-\d+ — / })
    .map((b) => b.getAttribute('aria-label').slice(0, 7))
const painel = () => screen.getByRole('region', { name: 'Demanda selecionada' })

beforeEach(() => {
  window.scrollTo = () => {}
  sessionStorage.clear()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(AGORA)
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('Minha Fila de Demandas', () => {
  it('lista as demandas ativas do técnico, com resumo, limite e painel da selecionada', async () => {
    abrirComo(U.camila)
    await heading('Minha Fila de Demandas')
    const fila = await screen.findByRole('region', { name: 'Minhas demandas' })

    expect(codigosDosCards(fila).sort()).toEqual(['DM-7799', 'DM-7811', 'DM-7814', 'DM-7815'])
    expect(screen.getByRole('link', { name: 'Minha Fila de Demandas (4)' })).toBeTruthy()
    const resumo = screen.getByRole('region', { name: 'Resumo da minha fila' })
    expect(resumo.textContent).toContain('Limite simultâneo da equipe: 4 / 5')

    // Card da Demanda: idade do registro e prazo restante, padronizados.
    expect((await card('DM-7814')).textContent).toMatch(/Criada (hoje|há [0-9]+ dias?)/)
    expect((await card('DM-7814')).textContent).toContain('Prazo restante: ')
    fireEvent.click(await card('DM-7814'))
    expect((await card('DM-7814')).getAttribute('aria-pressed')).toBe('true')
    expect(within(painel()).getByRole('heading', { name: 'DM-7814' })).toBeTruthy()
    expect(within(painel()).getByRole('link', { name: 'Abrir demanda' })).toBeTruthy()
    expect(within(painel()).getByRole('button', { name: 'Enviar para validação' })).toBeTruthy()

    // A aguardando validação não pode ser concluída de novo.
    fireEvent.click(await card('DM-7799'))
    expect(within(painel()).queryByRole('button', { name: 'Enviar para validação' })).toBeNull()

    // Busca e filtro de status.
    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar demandas' }), {
      target: { value: 'TK-2489' },
    })
    expect(codigosDosCards(fila)).toEqual(['DM-7814'])
    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar demandas' }), {
      target: { value: '' },
    })
    fireEvent.change(screen.getByRole('combobox', { name: 'Filtrar por status' }), {
      target: { value: 'em-revisao' },
    })
    expect(codigosDosCards(fila)).toEqual(['DM-7815'])
  })

  it('supervisor sem demandas assumidas vê a fila vazia', async () => {
    abrirComo(U.carlos)
    expect(await screen.findByText('Nenhuma demanda na sua fila')).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Resumo da minha fila' }).textContent).toContain(
      'sem limite simultâneo',
    )
  })

  it('Gerente, sem fila pessoal, é levado à Fila da equipe', async () => {
    abrirComo(U.helena)
    // Atendimento em equipe: cabeçalho com saudação (aba ativa identifica a tela).
    await heading('Oi, Helena Oliveira')
    expect(await screen.findByRole('link', { name: /Fila da equipe \(\d+\)$/ })).toBeTruthy()
    expect(screen.queryByRole('link', { name: /Minha Fila de Demandas/ })).toBeNull()
  })

  it('Atendente de Triagem acessa a Minha Fila e a Fila da equipe', async () => {
    abrirComo(U.lucas)
    await heading('Minha Fila de Demandas')
    expect(await screen.findByText('Nenhuma demanda na sua fila')).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Resumo da minha fila' }).textContent).toContain(
      'quem as assume é a equipe técnica',
    )
    fireEvent.click(await screen.findByRole('link', { name: /Fila da equipe \(\d+\)$/ }))
    expect(await screen.findByRole('region', { name: /^Demandas da equipe / })).toBeTruthy()
    expect(screen.queryByText('Nenhuma equipe disponível')).toBeNull()
  })
})

describe('vínculo dos atendentes técnicos', () => {
  it.each([
    ['Camila Duarte', U.camila, 'Infraestrutura & Redes'],
    ['Marina Costa', U.marina, 'Suporte Interno'],
    ['Paulo Henrique', U.paulo, 'Suporte Interno'],
  ])('%s abre a fila da própria equipe', async (_nome, id, equipe) => {
    abrirComo(id, '/demandas/equipe')
    expect(await screen.findByRole('region', { name: `Demandas da equipe ${equipe}` })).toBeTruthy()
    expect(screen.queryByText('Nenhuma equipe disponível')).toBeNull()
  })

  it('todo Atendente Técnico ativo tem uma equipe técnica ativa', () => {
    const db = getDb()
    const tecnico = db.funcoesOperacionais.find((f) => f.codigo === 'tecnico')
    const ativos = db.usuarios.filter(
      (u) => u.ativo && u.id_funcao_operacional === tecnico.id_funcao_operacional,
    )
    expect(ativos.length).toBeGreaterThan(0)
    for (const { id_usuario } of ativos) {
      const vinculo = db.equipeAtendentes.find(
        (v) => v.id_usuario === id_usuario && v.data_fim_vinculo == null,
      )
      const equipe = db.equipes.find((e) => e.id_equipe === vinculo?.id_equipe)
      expect(equipe?.ativo && !equipe.padrao).toBe(true)
    }
  })
})

describe('Modal de Detalhes da Demanda (duplo clique)', () => {
  const abrirModal = async (codigo) => {
    fireEvent.doubleClick(await card(codigo))
    return screen.findByRole('dialog', { name: new RegExp(codigo) })
  }

  it('um clique só seleciona; o duplo clique abre o modal com ações e registros', async () => {
    abrirComo(U.camila)
    fireEvent.click(await card('DM-7811'))
    expect(screen.queryByRole('dialog')).toBeNull()

    const modal = await abrirModal('DM-7811')
    const info = within(modal).getByRole('region', { name: 'Informações da demanda' })
    for (const rotulo of ['Ticket', 'Prioridade', 'Equipe', 'Atendente', 'Vencimento']) {
      expect(within(info).getByText(rotulo)).toBeTruthy()
    }
    expect(within(modal).getByRole('region', { name: 'Descrição' })).toBeTruthy()
    expect(
      await within(modal).findByRole('region', { name: 'Assentamentos da demanda' }),
    ).toBeTruthy()
    expect(within(modal).getByRole('region', { name: 'Histórico da demanda' })).toBeTruthy()
    expect(within(modal).getByRole('link', { name: 'Abrir demanda' })).toBeTruthy()
    expect(within(modal).getByRole('button', { name: 'Enviar para validação' })).toBeTruthy()
  })

  it('adiciona serviço pelo modal; Esc fecha só o modal de cima', async () => {
    abrirComo(U.camila)
    const modal = await abrirModal('DM-7811')
    const botao = await within(modal).findByRole('button', { name: 'Adicionar serviço realizado' })

    fireEvent.click(botao)
    await screen.findByRole('dialog', { name: 'Adicionar Serviço Realizado' })
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Adicionar Serviço Realizado' })).toBeNull()
    expect(screen.getByRole('dialog', { name: /DM-7811/ })).toBeTruthy()

    fireEvent.click(botao)
    const adicionar = await screen.findByRole('dialog', { name: 'Adicionar Serviço Realizado' })
    fireEvent.change(await within(adicionar).findByRole('textbox', { name: 'Buscar serviço' }), {
      target: { value: 'cabo' },
    })
    fireEvent.click(within(adicionar).getByRole('radio', { name: /Substituição de cabo de rede/ }))
    fireEvent.click(within(adicionar).getByRole('button', { name: 'Adicionar serviço' }))
    expect(
      await within(modal).findByRole('checkbox', { name: 'Substituição de cabo de rede' }),
    ).toBeTruthy()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('serviços no painel inferior: liberados em atendimento, bloqueados em validação', async () => {
    abrirComo(U.camila)
    fireEvent.click(await card('DM-7815')) // Em revisão
    expect(
      await within(painel()).findByRole('button', { name: 'Adicionar serviço realizado' }),
    ).toBeTruthy()

    fireEvent.click(await card('DM-7799')) // Em validação
    expect((await within(painel()).findByRole('note')).textContent).toContain(
      'Demanda em validação',
    )
    expect(
      within(painel()).queryByRole('button', { name: 'Adicionar serviço realizado' }),
    ).toBeNull()
  })

  it('Fila da equipe: assumir pelo modal mantém o modal aberto e atualizado', async () => {
    abrirComo(U.camila, '/demandas/equipe')
    const modal = await abrirModal('DM-7818')
    fireEvent.click(await within(modal).findByRole('button', { name: 'Assumir demanda' }))
    expect(
      await within(modal).findByRole('button', { name: 'Adicionar serviço realizado' }),
    ).toBeTruthy()
  })
})

describe('Fila Geral da Equipe', () => {
  it('Atendimento em equipe: fila, resumo, cards e painel Em atendimento', async () => {
    abrirComo(U.camila, '/demandas/equipe')
    expect(await heading('Oi, Camila Duarte')).toBeTruthy()
    expect(
      screen.getByText('Atendente Técnico · Atendimento em equipe e distribuição da fila'),
    ).toBeTruthy()
    const fila = await screen.findByRole('region', {
      name: 'Demandas da equipe Infraestrutura & Redes',
    })
    // Nome da equipe como título da seção; "Fila da equipe" aparece só na aba.
    expect(within(fila).getByRole('heading', { name: 'Infraestrutura & Redes' })).toBeTruthy()
    expect(within(fila).queryByText(/Fila da equipe/)).toBeNull()
    expect(within(fila).queryByText(/Demandas da equipe/)).toBeNull()

    // Ordem: card da fila (filtros e cards), resumo da fila e Em atendimento.
    const busca = within(fila).getByRole('search')
    const resumo = within(fila).getByRole('region', { name: 'Resumo da fila' })
    const cards = within(fila).getByRole('list', { name: /^Cards:/ })
    const emAtendimento = painel()
    const depois = (a, b) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)
    expect(depois(busca, cards) && depois(cards, resumo) && depois(resumo, emAtendimento)).toBe(
      true,
    )
    expect(within(resumo).getByRole('heading', { name: 'Resumo da fila' })).toBeTruthy()
    expect(resumo.textContent).toContain('Sem responsável')
    expect(resumo.textContent).toContain('SLA da fila')

    // Card compacto: faixa do atendente (ou cinza sem atendente), título, ticket,
    // prioridade e status por texto; sem serviço nem equipe.
    const comAtendente = await card('DM-7811')
    expect(comAtendente.textContent).toContain('Camila Duarte')
    expect(comAtendente.textContent).toContain('TK-2483')
    expect(comAtendente.textContent).not.toContain('Equipe:')
    expect(comAtendente.textContent).not.toContain('Serviço:')
    expect((await card('DM-7818')).textContent).toContain('Sem atendente')

    // Painel Em atendimento: ícone de expandir (Detalhes da Demanda), sem o botão textual.
    expect(within(emAtendimento).getByRole('heading', { name: 'Em atendimento' })).toBeTruthy()
    expect(within(emAtendimento).queryByRole('link', { name: 'Abrir demanda' })).toBeNull()
    const atendimento = within(emAtendimento).getByRole('region', {
      name: 'Atendimento e histórico',
    })
    const informacoes = within(emAtendimento).getByRole('region', {
      name: 'Informações da demanda',
    })
    expect(within(emAtendimento).getByRole('region', { name: 'Descrição' })).toBeTruthy()
    expect(informacoes.textContent).toContain('TK-2483')

    // Coluna esquerda: novo assentamento, registros anteriores e histórico.
    const campo = await within(atendimento).findByRole('textbox', {
      name: 'Novo assentamento da demanda',
    })
    expect(within(atendimento).getByRole('region', { name: 'Histórico da demanda' })).toBeTruthy()
    fireEvent.change(campo, { target: { value: 'Cliente VPN reinstalado.' } })
    fireEvent.click(within(atendimento).getByRole('button', { name: 'Enviar' }))
    expect(await screen.findByText('Assentamento registrado na demanda.')).toBeTruthy()
    expect(await within(atendimento).findByText('Cliente VPN reinstalado.')).toBeTruthy()

    // Cabeçalho: nome em destaque, identificação à direita e status/prioridade abaixo.
    fireEvent.click(await card('DM-7811'))
    expect(
      within(emAtendimento).getByRole('heading', { name: 'Restabelecer acesso à VPN corporativa' }),
    ).toBeTruthy()
    expect(within(emAtendimento).getByLabelText('Identificação da demanda').textContent).toBe(
      'DM-7811 · TK-2483',
    )

    // Checklist (mesmo componente dos Detalhes) na coluna direita, sempre visível
    // (coluna "Serviços realizados"), com o registro da responsável atual editável.
    const checklist = await within(emAtendimento).findByRole('region', {
      name: 'Serviços realizados',
    })
    expect(checklist.parentElement.contains(informacoes)).toBe(true)
    expect(within(checklist).getByRole('heading', { name: 'Serviços realizados' })).toBeTruthy()
    expect(within(checklist).getByRole('group', { name: 'Meu registro' })).toBeTruthy()
    expect(
      within(checklist).getByRole('button', { name: 'Adicionar serviço realizado' }),
    ).toBeTruthy()

    // Registro anterior de outro momento: somente leitura (registros por responsável).
    fireEvent.click(await card('DM-7802'))
    const anterior = await within(painel()).findByRole('group', {
      name: 'Registro de Camila Duarte',
    })
    expect(anterior.textContent).toContain('Somente leitura')
    expect(within(painel()).queryByRole('group', { name: 'Meu registro' })).toBeNull()

    // O painel acompanha a seleção.
    fireEvent.click(await card('DM-7818'))
    expect(within(painel()).getByLabelText('Identificação da demanda').textContent).toContain(
      'DM-7818',
    )
    expect((await card('DM-7818')).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(within(painel()).getByRole('link', { name: 'Expandir demanda' }))
    expect(await heading('DM-7818 — Trocar porta do switch da sala 12')).toBeTruthy()
  })

  it('técnico assume demanda disponível e o limite simultâneo é respeitado', async () => {
    abrirComo(U.camila, '/demandas/equipe')
    const fila = await screen.findByRole('region', {
      name: 'Demandas da equipe Infraestrutura & Redes',
    })
    expect(codigosDosCards(fila).sort()).toEqual([
      'DM-7802',
      'DM-7811',
      'DM-7814',
      'DM-7815',
      'DM-7818',
    ])
    expect(screen.queryByRole('combobox', { name: 'Equipe' })).toBeNull() // uma única Equipe

    fireEvent.click(await card('DM-7818'))
    fireEvent.click(within(painel()).getByRole('button', { name: 'Assumir demanda' }))
    expect(await screen.findByText('DM-7818 assumida e incluída na sua fila.')).toBeTruthy()
    expect(demandaDb(7818).id_usuario_responsavel).toBe(U.camila)
    expect(statusDe(7818)).toBe('em-atendimento')

    // 5 / 5: a API recusa a próxima assunção.
    fireEvent.click(await card('DM-7802'))
    fireEvent.click(within(painel()).getByRole('button', { name: 'Assumir demanda' }))
    expect(
      await screen.findByText('Limite de 5 Demandas simultâneas atingido para a sua Equipe.'),
    ).toBeTruthy()
    expect(demandaDb(7802).id_usuario_responsavel).toBeNull()
  })

  it('técnico não retira demandas de colegas', async () => {
    abrirComo(U.camila, '/demandas/equipe')
    fireEvent.click(await card('DM-7811'))
    expect(within(painel()).queryByRole('button', { name: 'Retirar demanda' })).toBeNull()
    expect(within(painel()).queryByRole('button', { name: 'Assumir demanda' })).toBeNull()
  })

  it('supervisor retira a demanda do atendente e a reassume sem limite, preservando SLA e histórico', async () => {
    const antes = { ...demandaDb(7811) }
    abrirComo(U.bruno, '/demandas/equipe')
    fireEvent.click(await card('DM-7811'))
    expect(within(painel()).getByRole('button', { name: 'Redistribuir demanda' }).disabled).toBe(
      false,
    )
    fireEvent.click(within(painel()).getByRole('button', { name: 'Retirar demanda' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Retirar DM-7811 de Camila Duarte' })
    fireEvent.change(within(dialogo).getByLabelText('Observação'), {
      target: { value: 'Prioridade da VPN do financeiro.' },
    })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Retirar demanda' }))

    // Confirmar encaminhamento: resumo do registro de Camila; Voltar não finaliza.
    let confirmacao = await screen.findByRole('dialog', { name: 'Confirmar encaminhamento' })
    expect(
      await within(confirmacao).findByRole('region', { name: 'Serviços realizados' }),
    ).toBeTruthy()
    expect(
      within(confirmacao).getByRole('region', { name: 'Serviços não realizados' }),
    ).toBeTruthy()
    fireEvent.click(within(confirmacao).getByRole('button', { name: 'Voltar' }))
    const deNovo = await screen.findByRole('dialog', { name: 'Retirar DM-7811 de Camila Duarte' })
    expect(within(deNovo).getByLabelText('Observação').value).toBe(
      'Prioridade da VPN do financeiro.',
    )
    expect(statusDe(7811)).toBe('em-atendimento')
    expect(getDb().checklists.filter((c) => c.data_finalizacao == null)).toHaveLength(1)
    fireEvent.click(within(deNovo).getByRole('button', { name: 'Retirar demanda' }))
    confirmacao = await screen.findByRole('dialog', { name: 'Confirmar encaminhamento' })
    fireEvent.click(within(confirmacao).getByRole('button', { name: 'Confirmar' }))
    expect(await screen.findByText('DM-7811 devolvida à fila da equipe.')).toBeTruthy()
    // Registro finalizado: não realizados como ABANDONADO e evento Encerramento.
    const finalizado = getDb().checklists.find((c) => c.id_demanda === demandaDb(7811).id_demanda)
    expect(finalizado.data_finalizacao).not.toBeNull()
    expect(
      getDb()
        .itensChecklist.filter((i) => i.id_checklist === finalizado.id_checklist)
        .map((i) => i.estado)
        .sort(),
    ).toEqual(['ABANDONADO', 'CONCLUIDO'])
    expect(
      eventosChecklist(getDb()).filter(
        (e) => e.id_checklist === finalizado.id_checklist && e.evento === 'ENCERRAMENTO',
      ),
    ).toMatchObject([{ id_usuario: U.bruno }])
    expect(statusDe(7811)).toBe('pendente-em-atendimento')
    expect(demandaDb(7811).id_usuario_responsavel).toBeNull()

    await waitFor(() =>
      expect(within(painel()).getByRole('button', { name: 'Assumir demanda' })).toBeTruthy(),
    )
    fireEvent.click(within(painel()).getByRole('button', { name: 'Assumir demanda' }))
    expect(await screen.findByText('DM-7811 assumida e incluída na sua fila.')).toBeTruthy()
    expect(demandaDb(7811)).toMatchObject({
      id_usuario_responsavel: U.bruno,
      sla_inicio: antes.sla_inicio,
      sla_vencimento: antes.sla_vencimento,
    })
    expect(statusDe(7811)).toBe('em-atendimento')
  })

  it('supervisor de departamento escolhe a equipe do escopo', async () => {
    abrirComo(U.carlos, '/demandas/equipe')
    const seletor = await screen.findByRole('combobox', { name: 'Equipe' })
    expect(
      within(seletor)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Infraestrutura & Redes', 'Suporte Estações de Trabalho', 'Suporte Interno'])
    fireEvent.change(seletor, { target: { value: '5' } })
    const fila = await screen.findByRole('region', { name: 'Demandas da equipe Suporte Interno' })
    expect(codigosDosCards(fila)).toEqual(['DM-7816'])
  })

  it('Atendente de Triagem só consulta: sem assumir nem retirar', async () => {
    abrirComo(U.lucas, '/demandas/equipe')
    fireEvent.click(await card('DM-7818'))
    expect(within(painel()).queryByRole('button', { name: 'Assumir demanda' })).toBeNull()
    fireEvent.click(await card('DM-7811'))
    expect(within(painel()).queryByRole('button', { name: 'Retirar demanda' })).toBeNull()
  })

  it('alterna para a lista e abre os detalhes', async () => {
    abrirComo(U.camila, '/demandas/equipe')
    fireEvent.click(await screen.findByRole('button', { name: 'Lista' }))
    const tabela = screen.getByRole('table')
    expect(within(tabela).getAllByRole('row')).toHaveLength(6)
    // Listagem de Demandas: dias corridos desde a criação.
    expect(within(tabela).getAllByText(/^Criada (hoje|há [0-9]+ dias?)$/)).toHaveLength(5)
    fireEvent.click(within(tabela).getByRole('link', { name: 'Abrir DM-7818' }))
    expect(await heading('DM-7818 — Trocar porta do switch da sala 12')).toBeTruthy()
  })

  it('Atendente Técnico sem equipe não consulta filas', async () => {
    const vinculo = getDb().equipeAtendentes.find((v) => v.id_usuario === U.camila)
    vinculo.data_fim_vinculo = AGORA.toISOString()
    abrirComo(U.camila, '/demandas/equipe')
    expect(await screen.findByText('Você ainda não está vinculado a uma equipe.')).toBeTruthy()
  })
})

describe('Detalhes da Demanda', () => {
  it('responsável registra serviço e assentamento e conclui para validação', async () => {
    abrirComo(U.camila, demandaPath(7811))
    await heading('DM-7811 — Restabelecer acesso à VPN corporativa')
    const sla = await screen.findByRole('region', { name: 'SLA em horas úteis' })
    expect(sla.textContent).toContain('não é reiniciado')

    const checklist = screen.getByRole('region', { name: 'Serviços realizados' })
    const meu = within(checklist).getByRole('group', { name: 'Meu registro' })
    expect(within(meu).getByText('Registro atual')).toBeTruthy()
    // Modal "Adicionar Serviço Realizado": busca no Catálogo e inclusão no próprio registro.
    fireEvent.click(within(checklist).getByRole('button', { name: 'Adicionar serviço realizado' }))
    const adicionar = await screen.findByRole('dialog', { name: 'Adicionar Serviço Realizado' })
    fireEvent.change(await within(adicionar).findByRole('textbox', { name: 'Buscar serviço' }), {
      target: { value: 'cabo' },
    })
    fireEvent.click(within(adicionar).getByRole('radio', { name: /Substituição de cabo de rede/ }))
    fireEvent.click(within(adicionar).getByRole('button', { name: 'Adicionar serviço' }))
    expect(
      await within(meu).findByRole('checkbox', { name: 'Substituição de cabo de rede' }),
    ).toBeTruthy()

    fireEvent.change(screen.getByRole('textbox', { name: 'Novo assentamento da demanda' }), {
      target: { value: 'Aguardando teste de ping com o solicitante.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }))
    const assentamentos = screen.getByRole('region', { name: 'Assentamentos da demanda' })
    expect(
      await within(assentamentos).findByText('Aguardando teste de ping com o solicitante.'),
    ).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Enviar para validação' }))
    const concluir = await screen.findByRole('dialog', { name: 'Enviar para validação' })
    expect(within(concluir).getByText(/Enviar para validação da Central/)).toBeTruthy()
    const realizados = await within(concluir).findByRole('region', { name: /Serviços realizados/ })
    expect(realizados).toBeTruthy()
    expect(
      within(concluir).getByRole('region', { name: 'Serviços não realizados' }).textContent,
    ).toContain('Substituição de cabo de rede')
    fireEvent.click(within(concluir).getByRole('button', { name: 'Confirmar envio' }))
    expect(await screen.findByText('DM-7811 encaminhada para validação da Central.')).toBeTruthy()
    expect(statusDe(7811)).toBe('aguardando-validacao')
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Enviar para validação' })).toBeNull(),
    )
    // Assentamentos continuam permitidos ao responsável até o encerramento.
    expect(screen.getByRole('textbox', { name: 'Novo assentamento da demanda' })).toBeTruthy()
    // Encaminhada, o registro não recebe novos serviços.
    expect(screen.queryByRole('button', { name: 'Adicionar serviço realizado' })).toBeNull()
  })

  it('Checklist: marca, exclui com Desfazer e cadastra novo serviço pelos modais', async () => {
    abrirComo(U.camila, demandaPath(7811))
    const checklist = await screen.findByRole('region', { name: 'Serviços realizados' })
    const meu = within(checklist).getByRole('group', { name: 'Meu registro' })

    // Marcador visual, sem texto de status.
    const vpn = within(meu).getByRole('checkbox', { name: 'Reconfiguração de cliente VPN' })
    const swt = within(meu).getByRole('checkbox', { name: 'Reinicialização de switch de acesso' })
    expect(vpn.checked).toBe(true)
    expect(swt.checked).toBe(false)
    expect(meu.textContent).not.toMatch(/Não realizado|Pendente/)
    fireEvent.click(swt)
    await waitFor(() =>
      expect(
        within(meu).getByRole('checkbox', { name: 'Reinicialização de switch de acesso' }).checked,
      ).toBe(true),
    )

    // Exclusão pelo modal "Detalhes do Serviço Realizado" do próprio registro.
    fireEvent.click(
      within(meu).getByRole('button', { name: 'Detalhes de Reconfiguração de cliente VPN' }),
    )
    const detalhes = await screen.findByRole('dialog', { name: 'Reconfiguração de cliente VPN' })
    fireEvent.click(
      within(detalhes).getByRole('button', { name: 'Excluir Reconfiguração de cliente VPN' }),
    )
    const aviso = await within(meu).findByRole('status')
    expect(aviso.textContent).toContain('Serviço excluído: Reconfiguração de cliente VPN')
    await waitFor(() =>
      expect(
        within(meu).queryByRole('checkbox', { name: 'Reconfiguração de cliente VPN' }),
      ).toBeNull(),
    )
    fireEvent.click(within(aviso).getByRole('button', { name: 'Desfazer' }))
    expect(
      await within(meu).findByRole('checkbox', { name: 'Reconfiguração de cliente VPN' }),
    ).toBeTruthy()

    // Sem correspondência: cadastro rápido (Pendente de classificação) pelo modal.
    fireEvent.click(within(checklist).getByRole('button', { name: 'Adicionar serviço realizado' }))
    const adicionar = await screen.findByRole('dialog', { name: 'Adicionar Serviço Realizado' })
    fireEvent.change(await within(adicionar).findByRole('textbox', { name: 'Buscar serviço' }), {
      target: { value: 'Teste de latência' },
    })
    fireEvent.click(
      within(adicionar).getByRole('radio', { name: 'Cadastrar novo serviço: Teste de latência' }),
    )
    fireEvent.click(within(adicionar).getByRole('button', { name: 'Adicionar serviço' }))
    expect(await within(meu).findByRole('checkbox', { name: 'Teste de latência' })).toBeTruthy()
    expect(getDb().servicosCatalogo.find((s) => s.nome === 'Teste de latência')).toMatchObject({
      id_grupo_servico: null,
    })
  })

  it('Checklist: registros anteriores e a Gestão apenas visualizam', async () => {
    abrirComo(U.helena, demandaPath(7811))
    const checklist = await screen.findByRole('region', { name: 'Serviços realizados' })
    const registro = within(checklist).getByRole('group', { name: 'Registro de Camila Duarte' })
    expect(within(registro).getByText('Registro atual')).toBeTruthy()
    expect(within(checklist).queryByRole('checkbox')).toBeNull()
    expect(
      within(checklist).queryByRole('button', { name: 'Adicionar serviço realizado' }),
    ).toBeNull()
    expect(within(registro).getByRole('img', { name: 'Realizado' })).toBeTruthy()
    expect(within(registro).getByRole('img', { name: 'Não realizado' })).toBeTruthy()
  })

  it('Checklist: registro do responsável anterior fica Somente leitura', async () => {
    abrirComo(U.bruno, demandaPath(7802))
    const checklist = await screen.findByRole('region', { name: 'Serviços realizados' })
    const anterior = within(checklist).getByRole('group', { name: 'Registro de Camila Duarte' })
    expect(within(anterior).getByText('Somente leitura')).toBeTruthy()
    expect(within(anterior).queryByRole('checkbox')).toBeNull()
  })

  it('responsável solicita o cancelamento com justificativa e a Demanda vai para validação', async () => {
    abrirComo(U.camila, demandaPath(7814))
    fireEvent.click(await screen.findByRole('button', { name: 'Solicitar cancelamento' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Solicitar cancelamento de DM-7814' })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Encaminhar para validação' }))
    expect(within(dialogo).getByText('Informe a justificativa do cancelamento.')).toBeTruthy()
    fireEvent.change(within(dialogo).getByLabelText('Justificativa', { exact: false }), {
      target: { value: 'Solicitante desistiu da solicitação.' },
    })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Encaminhar para validação' }))
    const confirmacao = await screen.findByRole('dialog', { name: 'Confirmar encaminhamento' })
    expect(
      await within(confirmacao).findByText(
        'Nenhum serviço foi registrado por Camila Duarte nesta demanda.',
      ),
    ).toBeTruthy()
    fireEvent.click(within(confirmacao).getByRole('button', { name: 'Confirmar' }))
    expect(
      await screen.findByText('Cancelamento de DM-7814 encaminhado para validação da Central.'),
    ).toBeTruthy()
    expect(statusDe(7814)).toBe('aguardando-validacao')
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Solicitar cancelamento' })).toBeNull(),
    )
  })

  it('Supervisor de Departamento redistribui para atendente de outra equipe do escopo', async () => {
    abrirComo(U.carlos, demandaPath(7811))
    fireEvent.click(await screen.findByRole('button', { name: 'Redistribuir demanda' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Redistribuir DM-7811' })
    const equipe = within(dialogo).getByLabelText('Equipe de destino', { exact: false })
    // Somente equipes do escopo, no mesmo departamento.
    await waitFor(() =>
      expect(
        within(equipe)
          .getAllByRole('option')
          .map((o) => o.textContent),
      ).toEqual(['Infraestrutura & Redes', 'Suporte Estações de Trabalho', 'Suporte Interno']),
    )
    fireEvent.change(equipe, { target: { value: String(5) } })
    const destino = within(dialogo).getByLabelText('Encaminhar para', { exact: false })
    await waitFor(() =>
      expect(
        within(destino)
          .getAllByRole('option')
          .map((o) => o.textContent),
      ).toEqual([
        'Selecione',
        'Fila da equipe Suporte Interno (sem atendente)',
        'Carlos Menezes (Supervisor)',
        'Marina Costa',
        'Paulo Henrique',
      ]),
    )
    fireEvent.change(destino, { target: { value: String(U.marina) } })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Redistribuir' }))
    const confirmacao = await screen.findByRole('dialog', { name: 'Confirmar encaminhamento' })
    await within(confirmacao).findByRole('region', { name: 'Serviços realizados' })
    fireEvent.click(within(confirmacao).getByRole('button', { name: 'Confirmar' }))
    expect(await screen.findByText('DM-7811 redistribuída para Marina Costa.')).toBeTruthy()
    expect(statusDe(7811)).toBe('em-atendimento')
    expect(demandaDb(7811)).toMatchObject({ id_usuario_responsavel: U.marina, id_equipe: 5 })
  })

  it('Supervisor envia a demanda para a fila de outra equipe do escopo', async () => {
    abrirComo(U.carlos, demandaPath(7818))
    fireEvent.click(await screen.findByRole('button', { name: 'Redistribuir demanda' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Redistribuir DM-7818' })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Redistribuir' }))
    expect(within(dialogo).getByText('Selecione o atendente ou a fila de destino.')).toBeTruthy()
    fireEvent.change(within(dialogo).getByLabelText('Equipe de destino', { exact: false }), {
      target: { value: String(4) },
    })
    fireEvent.change(within(dialogo).getByLabelText('Encaminhar para', { exact: false }), {
      target: { value: 'fila' },
    })
    // Sem responsável: não há registro a finalizar nem modal de confirmação.
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Redistribuir' }))
    expect(
      await screen.findByText(
        'DM-7818 enviada para a fila da equipe Suporte Estações de Trabalho.',
      ),
    ).toBeTruthy()
    // Nunca atendida: o status não é alterado pelo envio.
    expect(statusDe(7818)).toBe('pendente')
    expect(demandaDb(7818)).toMatchObject({ id_usuario_responsavel: null, id_equipe: 4 })
  })

  it('Técnico responsável transfere para equipe técnica de outro departamento', async () => {
    abrirComo(U.camila, demandaPath(7814))
    expect(screen.queryByRole('button', { name: 'Redistribuir demanda' })).toBeNull()
    fireEvent.click(await screen.findByRole('button', { name: 'Transferir' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Transferir DM-7814' })
    const equipe = within(dialogo).getByLabelText('Equipe de destino', { exact: false })
    // Sem as equipes da Central e sem a própria equipe.
    await waitFor(() =>
      expect(
        within(equipe)
          .getAllByRole('option')
          .map((o) => o.textContent.split(' — ')[0]),
      ).toEqual([
        'Selecione',
        'Suporte Estações de Trabalho',
        'Suporte Interno',
        'ERP & Fiscal',
        'Acessos e Permissões',
      ]),
    )
    fireEvent.change(equipe, { target: { value: String(6) } })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Transferir' }))
    const confirmacao = await screen.findByRole('dialog', { name: 'Confirmar encaminhamento' })
    await within(confirmacao).findByText(
      'Nenhum serviço foi registrado por Camila Duarte nesta demanda.',
    )
    fireEvent.click(within(confirmacao).getByRole('button', { name: 'Confirmar' }))
    expect(
      await screen.findByText('DM-7814 transferida para a fila da equipe ERP & Fiscal.'),
    ).toBeTruthy()
    expect(statusDe(7814)).toBe('pendente-em-atendimento')
    expect(demandaDb(7814)).toMatchObject({
      id_usuario_responsavel: null,
      id_equipe: 6,
      id_departamento: 3,
    })
  })

  it('Supervisor não transfere; Técnico de fora da equipe não redistribui', async () => {
    abrirComo(U.bruno, demandaPath(7811))
    expect(await screen.findByRole('button', { name: 'Redistribuir demanda' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Transferir' })).toBeNull()
    cleanup()
    abrirComo(U.marina, demandaPath(7811))
    await heading('DM-7811 — Restabelecer acesso à VPN corporativa')
    expect(screen.queryByRole('button', { name: 'Redistribuir demanda' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Transferir' })).toBeNull()
  })

  it('mostra histórico e atribuições após a retirada e navega ao Ticket de origem', async () => {
    abrirComo(U.bruno, demandaPath(7802))
    await heading('DM-7802 — Liberar regra de firewall do ERP')
    // Movimentações e atribuições ficam na aba "Detalhes" (proposta v2).
    fireEvent.click(await screen.findByRole('button', { name: 'Detalhes' }))
    const historico = await screen.findByRole('region', { name: 'Histórico da demanda' })
    const movimentacoes = within(historico).getByRole('list', { name: 'Movimentações' })
    expect(movimentacoes.textContent).toContain('Retirada de Camila Duarte')
    expect(movimentacoes.textContent).toContain('Em atendimento → Para retomada')

    fireEvent.click(within(historico).getByRole('button', { name: /^Atribuições/ }))
    const atribuicoes = within(historico).getByRole('list', { name: 'Atribuições' })
    expect(atribuicoes.textContent).toContain('Camila Duarte')
    expect(atribuicoes.textContent).toContain('Fila da equipe')

    // O Supervisor pode assumir; a assunção mantém os registros anteriores.
    fireEvent.click(await screen.findByRole('button', { name: 'Assumir demanda' }))
    expect(await screen.findByText('DM-7802 assumida e incluída na sua fila.')).toBeTruthy()
    fireEvent.click(within(historico).getByRole('button', { name: /^Movimentações/ }))
    await waitFor(() =>
      expect(within(historico).getByRole('list', { name: 'Movimentações' }).textContent).toContain(
        'Atribuída para Bruno Santos',
      ),
    )
    expect(within(historico).getByRole('list', { name: 'Movimentações' }).textContent).toContain(
      'Retirada de Camila Duarte',
    )

    const info = screen.getByRole('region', { name: 'Informações da demanda' })
    fireEvent.click(within(info).getByRole('link', { name: 'TK-2481' }))
    expect(await heading(/^TK-2481 — /)).toBeTruthy()
  })

  it('Triagem valida pela tela de Validação; devolução volta como Em revisão com o mesmo SLA', async () => {
    const antes = demandaDb(7799).sla_vencimento
    abrirComo(U.lucas, demandaPath(7799))
    fireEvent.click(await screen.findByRole('link', { name: 'Validar demanda' }))
    await heading('Validação de Demandas')
    const decisao = await screen.findByRole('region', {
      name: 'Conferência e decisão de validação',
    })
    expect(await within(decisao).findByText('Configurar certificado digital A3')).toBeTruthy()
    fireEvent.change(within(decisao).getByRole('textbox'), {
      target: { value: 'Teste de assinatura não registrado.' },
    })
    fireEvent.click(within(decisao).getByRole('button', { name: /^Devolver para revisão DM-/ }))
    expect(await screen.findByText('DM-7799 devolvida para revisão da equipe.')).toBeTruthy()
    expect(statusDe(7799)).toBe('em-revisao')
    expect(demandaDb(7799).sla_vencimento).toBe(antes)
  })

  it('técnico de outra equipe consulta sem ações', async () => {
    abrirComo(U.camila, demandaPath(7804))
    await heading('DM-7804 — Liberação de acesso ao compartilhamento financeiro')
    await screen.findByRole('region', { name: 'Informações da demanda' })
    expect(screen.queryByRole('button', { name: 'Assumir demanda' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Enviar para validação' })).toBeNull()
    expect(screen.queryByRole('textbox', { name: 'Novo assentamento da demanda' })).toBeNull()
  })

  it('demanda inexistente mostra o erro da API', async () => {
    abrirComo(U.camila, '/demandas/9999')
    expect(await screen.findByText('Não foi possível abrir a demanda')).toBeTruthy()
  })
})
