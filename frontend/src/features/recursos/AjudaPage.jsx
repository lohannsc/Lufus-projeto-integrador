import Card, { CardHeader, IconBubble } from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import { CANAIS_ATENDIMENTO, HORARIO_ATENDIMENTO, canalParaExibicao } from './canaisAtendimento'

/**
 * Ajuda (PA-12 / IS-10 / PA-11): orienta o usuário sobre como obter suporte
 * quando encontrar dificuldades na plataforma. Disponível a todo usuário
 * autenticado (não há acesso público antes do login; solicitantes não acessam
 * a plataforma e são atendidos por e-mail pelo fluxo de Tickets).
 *
 * Os canais e o horário vêm de canaisAtendimento.js, vazios até a PA-11
 * fornecer os dados reais. Não há envio de mensagens nem integração com
 * atendimento: a página apenas apresenta os canais.
 */
export default function AjudaPage() {
  return <CanaisAtendimento canais={CANAIS_ATENDIMENTO} horario={HORARIO_ATENDIMENTO} />
}

export function CanaisAtendimento({ canais, horario = null }) {
  const exibidos = canais.map(canalParaExibicao).filter(Boolean)
  return (
    <Card aria-label="Canais de atendimento" className="flex flex-col gap-gutter-lg">
      <CardHeader
        icon="help_outline"
        title="Canais de atendimento"
        subtitle="Formas de contato com o suporte quando você encontrar dificuldades na plataforma."
      />
      {exibidos.length === 0 ? (
        <EmptyState
          icon="help_outline"
          title="Em breve"
          description="Os canais de atendimento do suporte serão informados nesta página."
          className="border-t border-light-outline-variant"
        />
      ) : (
        <div className="flex flex-col gap-gutter-lg border-t border-light-outline-variant pt-gutter-lg">
          {horario && (
            <p className="flex items-center gap-2 font-body text-body-sm text-light-on-surface-variant">
              <IconBubble icon="schedule" tone="neutral" />
              <span>
                <span className="font-label text-label-md text-light-on-surface">
                  Horário de atendimento:
                </span>{' '}
                {horario}
              </span>
            </p>
          )}
          <ul className="grid gap-gutter-lg md:grid-cols-2">
            {exibidos.map((canal) => (
              <li
                key={canal.id}
                className="flex items-start gap-3 rounded-md border border-light-outline-variant p-gutter-lg"
              >
                <IconBubble icon={canal.icone} />
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    {canal.rotulo}
                  </span>
                  <a
                    href={canal.href}
                    className="rounded-sm font-body text-body-md break-words text-light-primary hover:underline focus-visible:ring-2 focus-visible:ring-light-primary/40 focus-visible:outline-none"
                  >
                    {canal.valor}
                  </a>
                  {canal.descricao && (
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      {canal.descricao}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  )
}
