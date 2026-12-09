import { Link } from 'react-router'
import Avatar from '@/components/ui/Avatar'
import Button from '@/components/ui/Button'
import Card, { CardHeader } from '@/components/ui/Card'
import Checkbox from '@/components/ui/Checkbox'
import Field from '@/components/ui/Field'
import Select from '@/components/ui/Select'
import { useToast } from '@/components/ui/toast-context'
import { areasVisiveis } from '@/app/navigation'
import { PATHS } from '@/app/paths'
import {
  TAMANHOS_TEXTO,
  destinoPaginaInicial,
  usePreferencias,
} from '@/app/preferencias/preferencias'
import { useSession } from '@/app/session/session-context'
import AlterarFotoPerfil from './AlterarFotoPerfil'
import { ORIGEM_CONFIGURACOES } from './retornoAlterarSenha'

/**
 * Configurações pessoais (PA-12): preferências da experiência individual do
 * usuário autenticado. Cada usuário altera somente as próprias configurações.
 * Meu Perfil continua sendo a consulta dos dados pessoais e profissionais, e
 * a Administração continua com o gerenciamento do sistema.
 *
 * Funcionam nesta etapa:
 * - foto de perfil (serviço existente PATCH /sessao/perfil);
 * - tamanho do texto e redução de animações (aplicados em toda a interface);
 * - página inicial (aberta ao entrar na plataforma).
 * As preferências ficam no localStorage deste navegador (ver preferencias.js).
 *
 * Dependências registradas, sem controles que aparentem funcionar:
 * - senha: a tela Alterar senha ainda não conclui a alteração (autenticação);
 * - tema: a interface tem somente o tema claro; o tema escuro dos tokens não
 *   foi definido para as telas;
 * - notificações: a plataforma não possui notificações nesta versão.
 */
export default function ConfiguracoesPage() {
  const { user } = useSession()
  const toast = useToast()
  const [preferencias, salvarPreferencias] = usePreferencias(user.id)

  function salvar(alteracoes) {
    if (salvarPreferencias(alteracoes)) toast('Preferência salva.')
    else toast('Não foi possível salvar a preferência neste navegador.', { tone: 'error' })
  }

  const areas = areasVisiveis(user)
  const destino = destinoPaginaInicial(user, preferencias.paginaInicial)
  const paginaInicial = areas.find((item) => item.to === destino)?.area ?? 'visao-geral'

  return (
    <div className="flex flex-col gap-4">
      <p className="font-body text-body-sm text-light-on-surface-variant">
        As preferências desta página valem para a sua conta neste navegador.
      </p>
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
        <Card aria-label="Conta e segurança" className="flex flex-col gap-gutter-lg">
          <CardHeader icon="manage_accounts" title="Conta e segurança" />
          <div className="flex flex-wrap items-center gap-gutter-lg border-t border-light-outline-variant pt-gutter-lg">
            <Avatar name={user.name} src={user.avatar} size="lg" />
            <div className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">Foto de perfil</span>
              <AlterarFotoPerfil />
            </div>
          </div>
          <div className="flex flex-col gap-1.5 border-t border-light-outline-variant pt-gutter-lg">
            <span className="font-label text-label-md text-light-on-surface">Senha</span>
            <Button
              as={Link}
              to={PATHS.alterarSenha}
              state={{ origem: ORIGEM_CONFIGURACOES }}
              variant="secondary"
              className="self-start"
            >
              Alterar senha
            </Button>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              A alteração da senha será concluída com a integração da autenticação.
            </p>
          </div>
        </Card>

        <Card aria-label="Aparência" className="flex flex-col gap-gutter-lg">
          <CardHeader icon="palette" title="Aparência" />
          <p className="border-t border-light-outline-variant pt-gutter-lg font-body text-body-sm text-light-on-surface-variant">
            A plataforma utiliza o tema claro. A escolha de tema e outras preferências de exibição
            ainda não estão disponíveis.
          </p>
        </Card>

        <Card aria-label="Acessibilidade" className="flex flex-col gap-gutter-lg">
          <CardHeader icon="accessibility_new" title="Acessibilidade" />
          <div className="flex flex-col gap-gutter-lg border-t border-light-outline-variant pt-gutter-lg">
            <Field label="Tamanho do texto" hint="Amplia os textos de todas as telas.">
              {({ id, describedBy }) => (
                <Select
                  id={id}
                  aria-describedby={describedBy}
                  value={preferencias.tamanhoTexto}
                  onChange={(event) => salvar({ tamanhoTexto: event.target.value })}
                  options={TAMANHOS_TEXTO}
                />
              )}
            </Field>
            <Checkbox
              label="Reduzir animações e transições"
              description="Remove os efeitos de movimento da interface."
              checked={preferencias.reduzirMovimento}
              onChange={(event) => salvar({ reduzirMovimento: event.target.checked })}
            />
          </div>
        </Card>

        <Card aria-label="Notificações" className="flex flex-col gap-gutter-lg">
          <CardHeader icon="notifications" title="Notificações" />
          <p className="border-t border-light-outline-variant pt-gutter-lg font-body text-body-sm text-light-on-surface-variant">
            A plataforma não envia notificações nesta versão. As preferências de notificação ficarão
            disponíveis quando as notificações forem implementadas.
          </p>
        </Card>

        <Card aria-label="Preferências de navegação" className="flex flex-col gap-gutter-lg">
          <CardHeader icon="home" title="Preferências de navegação" />
          <div className="border-t border-light-outline-variant pt-gutter-lg">
            <Field
              label="Página inicial"
              hint="Página aberta ao entrar na plataforma. Somente áreas disponíveis para você."
            >
              {({ id, describedBy }) => (
                <Select
                  id={id}
                  aria-describedby={describedBy}
                  value={paginaInicial}
                  onChange={(event) => salvar({ paginaInicial: event.target.value })}
                  options={areas.map((item) => ({ value: item.area, label: item.label }))}
                />
              )}
            </Field>
          </div>
        </Card>
      </div>
    </div>
  )
}
