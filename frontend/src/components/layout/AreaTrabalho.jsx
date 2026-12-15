import { useState } from 'react'
import Button from '@/components/ui/Button'
import Icon from '@/components/ui/Icon'
import ProgressBar from '@/components/ui/ProgressBar'
import Tabs from '@/components/ui/Tabs'
import { cn } from '@/lib/cn'
import { GRADE_LATERAL } from './grade'

/*
 * Área de trabalho inferior dos Detalhes da Demanda e do Ticket (Fase 3;
 * protótipo lufus_helpdesk_detalhes_da_demanda_proposta_v2_2). Peças
 * EXCLUSIVAMENTE de apresentação, sem consultas nem regras: cada tela continua
 * usando os próprios hooks, validações e permissões.
 *
 * - AreaTrabalho: grade de duas colunas (GRADE_LATERAL); cada filho direto é um
 *   card branco, os dois com a mesma altura.
 * - AbasAtendimento: abas "Atividade | Detalhes" da coluna esquerda.
 * - CampoAtendimento: textarea "Registre seu atendimento" (~72px, raio 10px) e
 *   botão "Enviar" (~30px) alinhado à direita.
 * - RegistroHistorico: balão do histórico (raio 18px, borda #EAE4EE, sombra
 *   sutil). Usuário: ícone à esquerda com o nome abaixo; Sistema: ícone de
 *   computador à direita com o rótulo "Sistema" abaixo.
 * - ColunaRegistros: coluna direita integrada, sem caixa externa — divisória
 *   esquerda #EAE4EE, botão tracejado fixo no topo, lista rolável (máx. 225px)
 *   e barra de progresso ancorada na base (margin-top: auto).
 * - ItemColuna: linha da lista, com título em uma única linha (truncado).
 */

/** Cores do protótipo sem token equivalente no tema (usadas só nesta área). */
const DIVISORIA = 'border-[#eae4ee]'

export function AreaTrabalho({ children, className }) {
  return (
    <div
      className={cn(
        GRADE_LATERAL,
        '[&>*]:min-w-0 [&>*]:rounded-md [&>*]:border [&>*]:border-[#eae4ee] [&>*]:bg-light-surface-container-lowest [&>*]:p-section [&>*]:shadow-card',
        className,
      )}
    >
      {children}
    </div>
  )
}

/**
 * Coluna esquerda em abas (proposta v2): "Atividade" (registro do atendimento
 * e histórico de assentamentos) e "Detalhes" (movimentações, responsáveis,
 * regras…). Só apresentação: cada tela entrega o conteúdo de cada aba.
 */
export function AbasAtendimento({ rotulo = 'Abas do atendimento', atividade, detalhes }) {
  const [aba, setAba] = useState('atividade')
  return (
    <div className="flex min-w-0 flex-col gap-gutter-lg">
      <Tabs
        label={rotulo}
        value={aba}
        onChange={setAba}
        items={[
          { value: 'atividade', label: 'Atividade', icon: 'edit_note' },
          { value: 'detalhes', label: 'Detalhes', icon: 'info' },
        ]}
      />
      {aba === 'atividade' ? atividade : detalhes}
    </div>
  )
}

/**
 * Card branco único da coluna principal (proposta v2): agrupa as seções
 * (Atendimento, Histórico…) separadas por divisórias de 1px #EAE4EE. As
 * seções filhas perdem a moldura própria e mantêm o rótulo acessível.
 */
export function CartaoUnificado({ children, className }) {
  return (
    <div
      className={cn(
        'flex min-w-0 flex-col divide-y overflow-hidden rounded-md border bg-light-surface-container-lowest',
        'divide-[#eae4ee] border-[#eae4ee]',
        '[&>*]:rounded-none [&>*]:border-0 [&>*]:bg-transparent [&>*]:shadow-none',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function PainelAtendimento({ rotulo, titulo, children, className }) {
  return (
    <section
      aria-label={rotulo}
      // Sem caixa: integrada à superfície branca (proposta v2).
      className={cn('flex min-w-0 flex-col gap-gutter-md', className)}
    >
      {titulo && <h2 className="font-title text-title-md text-light-on-surface">{titulo}</h2>}
      {children}
    </section>
  )
}

/**
 * Campo de atendimento. `rotulo` é o nome acessível do campo; o texto de
 * apoio visível é "Registre seu atendimento...".
 */
export function CampoAtendimento({
  rotulo,
  value,
  onChange,
  onSubmit,
  pending = false,
  rotuloEnviar = 'Enviar',
  placeholder = 'Registre seu atendimento...',
}) {
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-[10px]">
      <textarea
        aria-label={rotulo}
        rows={3}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={cn(
          'h-[72px] w-full resize-none rounded-[10px] border bg-light-surface-container-lowest px-4 py-2.5',
          'border-[#e2dbe7] font-body text-body-md text-light-on-surface',
          'focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none',
        )}
      />
      <div className="flex justify-end">
        <Button type="submit" size="sm" loading={pending} disabled={!value.trim()}>
          {rotuloEnviar}
        </Button>
      </div>
    </form>
  )
}

/** Lista do histórico, com ~28px entre os registros. */
export function ListaHistorico({ rotulo, children, className }) {
  return (
    <ol aria-label={rotulo} className={cn('flex flex-col gap-[28px]', className)}>
      {children}
    </ol>
  )
}

/** Monitor/PC dos registros do Sistema, em SVG (não depende da fonte de ícones). */
function IconeMonitor() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </svg>
  )
}

function IconeRegistro({ icone, legenda }) {
  return (
    <div className="flex w-[68px] shrink-0 flex-col items-center gap-[6px]">
      <span
        aria-hidden="true"
        className={cn(
          'flex h-10 w-10 items-center justify-center rounded-[12px] border bg-light-surface-container-low text-light-on-surface',
          DIVISORIA,
        )}
      >
        {icone === 'computer' ? <IconeMonitor /> : <Icon name={icone} size={20} />}
      </span>
      <span className="text-center font-label text-badge leading-tight font-medium text-light-on-surface-variant">
        {legenda}
      </span>
    </div>
  )
}

/**
 * Registro do histórico em balão. `tipo`: usuario | sistema. `autor`: nome
 * exibido sob o ícone do usuário (a autoria do registro é sempre mostrada).
 * `meta`: texto complementar à esquerda da data/hora (ex.: equipe, status).
 */
export function RegistroHistorico({ tipo = 'usuario', autor, data, meta, icone, children }) {
  const sistema = tipo === 'sistema'
  const balao = (
    <div className="flex min-w-0 flex-1 flex-col gap-[6px]">
      <div
        className={cn(
          'rounded-[18px] border bg-light-surface-container-lowest px-[18px] py-3 shadow-[0_2px_6px_rgba(30,26,34,0.04)]',
          DIVISORIA,
          sistema && 'text-right',
        )}
      >
        <div
          className={cn(
            'font-body text-body-md whitespace-pre-line',
            sistema ? 'text-light-on-surface-variant' : 'text-light-on-surface',
          )}
        >
          {children}
        </div>
      </div>
      <div
        className={cn(
          'flex flex-wrap items-center gap-x-3 gap-y-0.5 px-1 text-light-on-surface-variant',
          sistema ? 'justify-end' : 'justify-between',
        )}
      >
        {meta && <span className="font-label text-label-sm">{meta}</span>}
        <span className="font-mono text-mono-sm tabular-nums">{data}</span>
      </div>
    </div>
  )
  return (
    <li className="flex items-start gap-[14px]">
      {sistema ? (
        <>
          {balao}
          <IconeRegistro icone={icone ?? 'computer'} legenda="Sistema" />
        </>
      ) : (
        <>
          <IconeRegistro icone={icone ?? 'person'} legenda={autor} />
          {balao}
        </>
      )}
    </li>
  )
}

/**
 * Coluna direita integrada. `adicionar`: { rotulo, onClick, rotuloAcessivel }
 * (o botão tracejado só aparece quando informado). `progresso`: { rotulo,
 * valor (0–100), texto }. `contagem`: texto à direita do título.
 */
export function ColunaRegistros({
  rotulo,
  titulo,
  contagem,
  adicionar,
  progresso,
  children,
  className,
}) {
  return (
    <section
      aria-label={rotulo}
      className={cn(
        // Sem caixa própria: o card vem da AreaTrabalho.
        'flex min-w-0 flex-col',
        className,
      )}
    >
      <div className={cn('flex items-center justify-between gap-2 border-b pb-3', DIVISORIA)}>
        <h2 className="font-headline text-title-lg text-light-on-surface">{titulo}</h2>
        {contagem != null && (
          <span className="font-label text-label-md text-light-on-surface-variant tabular-nums">
            {contagem}
          </span>
        )}
      </div>
      {adicionar && (
        <div className="pt-[14px] pb-[10px]">
          <button
            type="button"
            onClick={adicionar.onClick}
            aria-label={adicionar.rotuloAcessivel}
            className={cn(
              'flex h-[42px] w-full items-center gap-[10px] rounded-full border border-dashed border-light-outline-variant bg-[#faf5fc] px-3',
              'font-label text-label-md font-medium text-light-on-surface-variant',
              'transition-colors hover:border-light-primary/40 hover:text-light-primary',
              'focus-visible:ring-2 focus-visible:ring-light-primary/40 focus-visible:outline-none',
            )}
          >
            <span
              aria-hidden="true"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-light-outline-variant bg-light-surface-container-lowest"
            >
              <Icon name="add" size={16} />
            </span>
            {adicionar.rotulo}
          </button>
        </div>
      )}
      <div className="flex max-h-[320px] flex-col gap-[10px] overflow-y-auto pt-1 pr-1 pb-[14px]">
        {children}
      </div>
      {progresso && (
        <div className={cn('mt-auto flex flex-col gap-2 border-t pt-[14px]', DIVISORIA)}>
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              {progresso.rotulo}
            </span>
            <span className="font-label text-label-md text-light-on-surface tabular-nums">
              {progresso.texto ?? `${progresso.valor}%`}
            </span>
          </div>
          <ProgressBar value={progresso.valor} tone="success" size="sm" label={progresso.rotulo} />
        </div>
      )}
    </section>
  )
}

/** Texto de lista vazia dentro da coluna. */
export function ColunaVazia({ children }) {
  return <p className="font-body text-body-sm text-light-on-surface-variant">{children}</p>
}
