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

    fireEvent.click(await card('DM-7814'))
    expect((await card('DM-7814')).getAttribute('aria-pressed')).toBe('true')
    expect(within(painel()).getByRole('heading', { name: 'DM-7814' })).toBeTruthy()
    expect(within(painel()).getByRole('link', { name: 'Abrir demanda' })).toBeTruthy()
    expect(within(painel()).getByRole('button', { name: 'Concluir para validação' })).toBeTruthy()

    // A aguardando validação não pode ser concluída de novo.
    fireEvent.click(await card('DM-7799'))
    expect(within(painel()).queryByRole('button', { name: 'Concluir para validação' })).toBeNull()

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

  it('quem não atende demandas é levado à Fila da equipe', async () => {
    abrirComo(U.lucas)
    await heading('Fila Geral da Equipe')
    expect(screen.queryByRole('link', { name: /Minha Fila de Demandas/ })).toBeNull()
  })
})

describe('Fila Geral da Equipe', () => {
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
    expect(within(painel()).queryByRole('button', { name: 'Retirar do atendente' })).toBeNull()
    expect(within(painel()).queryByRole('button', { name: 'Assumir demanda' })).toBeNull()
  })

  it('supervisor retira a demanda do atendente e a reassume sem limite, preservando SLA e histórico', async () => {
    const antes = { ...demandaDb(7811) }
    abrirComo(U.bruno, '/demandas/equipe')
    fireEvent.click(await card('DM-7811'))
    expect(within(painel()).getByRole('button', { name: 'Redistribuir' }).disabled).toBe(true)
    fireEvent.click(within(painel()).getByRole('button', { name: 'Retirar do atendente' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Retirar DM-7811 de Camila Duarte' })
    fireEvent.change(within(dialogo).getByLabelText('Observação'), {
      target: { value: 'Prioridade da VPN do financeiro.' },
    })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Retirar do atendente' }))
    expect(await screen.findByText('DM-7811 devolvida à fila da equipe.')).toBeTruthy()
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
    expect(within(painel()).queryByRole('button', { name: 'Retirar do atendente' })).toBeNull()
  })

  it('alterna para a lista e abre os detalhes', async () => {
    abrirComo(U.camila, '/demandas/equipe')
    fireEvent.click(await screen.findByRole('button', { name: 'Lista' }))
    const tabela = screen.getByRole('table')
    expect(within(tabela).getAllByRole('row')).toHaveLength(6)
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

    fireEvent.click(screen.getByRole('button', { name: 'Adicionar serviço' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Adicionar serviço executado' })
    fireEvent.click(await within(dialogo).findByRole('button', { name: 'Registrar serviço' }))
    expect(within(dialogo).getByText('Descreva o serviço executado.')).toBeTruthy()
    fireEvent.change(within(dialogo).getByLabelText(/^Descrição do serviço/), {
      target: { value: 'Reinstalação do cliente VPN v4.8' },
    })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Registrar serviço' }))
    const servicos = screen.getByRole('region', { name: 'Serviços executados' })
    expect(await within(servicos).findByText(/Reinstalação do cliente VPN v4.8/)).toBeTruthy()

    fireEvent.change(screen.getByRole('textbox', { name: 'Novo assentamento da demanda' }), {
      target: { value: 'Aguardando teste de ping com o solicitante.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Registrar' }))
    const assentamentos = screen.getByRole('region', { name: 'Assentamentos da demanda' })
    expect(
      await within(assentamentos).findByText('Aguardando teste de ping com o solicitante.'),
    ).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Concluir para validação' }))
    const concluir = await screen.findByRole('dialog', { name: 'Concluir DM-7811' })
    fireEvent.click(within(concluir).getByRole('button', { name: 'Concluir para validação' }))
    expect(await screen.findByText('DM-7811 encaminhada para validação da Central.')).toBeTruthy()
    expect(statusDe(7811)).toBe('aguardando-validacao')
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Concluir para validação' })).toBeNull(),
    )
    // Assentamentos continuam permitidos ao responsável até o encerramento.
    expect(screen.getByRole('textbox', { name: 'Novo assentamento da demanda' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Adicionar serviço' })).toBeNull()
  })

  it('mostra histórico e atribuições após a retirada e navega ao Ticket de origem', async () => {
    abrirComo(U.bruno, demandaPath(7802))
    await heading('DM-7802 — Liberar regra de firewall do ERP')
    const historico = await screen.findByRole('region', { name: 'Histórico da demanda' })
    const movimentacoes = within(historico).getByRole('list', { name: 'Movimentações' })
    expect(movimentacoes.textContent).toContain('Retirada de Camila Duarte')
    expect(movimentacoes.textContent).toContain('Em atendimento → Pendente em atendimento')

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
    fireEvent.click(within(decisao).getByRole('button', { name: 'Devolver para revisão' }))
    expect(await screen.findByText('DM-7799 devolvida para revisão da equipe.')).toBeTruthy()
    expect(statusDe(7799)).toBe('em-revisao')
    expect(demandaDb(7799).sla_vencimento).toBe(antes)
  })

  it('técnico de outra equipe consulta sem ações', async () => {
    abrirComo(U.camila, demandaPath(7804))
    await heading('DM-7804 — Liberação de acesso ao compartilhamento financeiro')
    await screen.findByRole('region', { name: 'Informações da demanda' })
    expect(screen.queryByRole('button', { name: 'Assumir demanda' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Concluir para validação' })).toBeNull()
    expect(screen.queryByRole('textbox', { name: 'Novo assentamento da demanda' })).toBeNull()
  })

  it('demanda inexistente mostra o erro da API', async () => {
    abrirComo(U.camila, '/demandas/9999')
    expect(await screen.findByText('Não foi possível abrir a demanda')).toBeTruthy()
  })
})
