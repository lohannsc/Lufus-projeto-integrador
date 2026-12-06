import EclipseCanvas from '@/components/layout/EclipseCanvas'
import Button from '@/components/ui/Button'
import Spinner from '@/components/ui/Spinner'

/** Carregamento dos dados da sessão (ou falha de comunicação com a API). */
export default function SessionPending({ error, onRetry }) {
  return (
    <EclipseCanvas className="flex items-center justify-center px-gutter-lg">
      <div className="relative z-10 flex flex-col items-center gap-4 text-center text-white">
        {error ? (
          <>
            <p className="font-body text-body-md" role="alert">
              {error.message}
            </p>
            <Button variant="light" onClick={() => onRetry()}>
              Tentar novamente
            </Button>
          </>
        ) : (
          <Spinner size={32} label="Carregando sessão" className="text-white/80" />
        )}
      </div>
    </EclipseCanvas>
  )
}
