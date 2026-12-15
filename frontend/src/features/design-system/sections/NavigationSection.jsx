import { BrandSidebarLockup } from '@/components/brand/BrandLogo'
import {
  AdministracaoIcon,
  DemandasIcon,
  GerenciamentoIcon,
  TriagemIcon,
  VisaoGeralIcon,
} from '@/components/brand/NavIcons'
import SidebarNavItem from '@/components/navigation/SidebarNavItem'
import UserChip from '@/components/navigation/UserChip'
import CatalogSection, { Specimen } from '../CatalogSection'

/*
 * Apenas os elementos visuais da navegação. A estrutura da aplicação
 * (layout, rotas, permissões por perfil) é da Etapa 3.
 */
export default function NavigationSection() {
  const prevent = (event) => event.preventDefault()

  return (
    <CatalogSection
      id="navegacao"
      title="Elementos de navegação"
      description="Itens da barra lateral nos estados ativo, padrão e bloqueado, e identificação do usuário no topo. O layout completo da aplicação será montado na próxima etapa."
    >
      <Specimen
        title="Barra lateral"
        className="grid grid-cols-1 items-start gap-6 md:grid-cols-[244px_1fr]"
      >
        <div className="flex w-full max-w-sidebar-width flex-col gap-6 rounded-md eclipse-sidebar p-4">
          <BrandSidebarLockup />
          <div className="flex flex-col gap-1">
            <span className="px-2 pb-1 font-label text-label-sm text-white/65 uppercase">
              Navegação
            </span>
            <SidebarNavItem
              href="#"
              onClick={prevent}
              icon={VisaoGeralIcon}
              label="Visão Geral"
              active
            />
            <SidebarNavItem href="#" onClick={prevent} icon={TriagemIcon} label="Triagem" />
            <SidebarNavItem href="#" onClick={prevent} icon={DemandasIcon} label="Demandas" />
            <SidebarNavItem
              href="#"
              onClick={prevent}
              icon={GerenciamentoIcon}
              label="Gerenciamento"
            />
            <SidebarNavItem
              icon={AdministracaoIcon}
              label="Administração"
              locked
              lockedHint="Disponível apenas para o perfil Administrador"
            />
          </div>
          <div className="rounded-md border border-white/10 bg-white/5 px-2.5 py-3">
            <p className="font-label text-label-sm text-white/65">Horário comercial SLA</p>
            <p className="font-label text-label-sm text-white/85">
              Seg–Sex • <span className="font-mono text-mono-sm">08h às 18h</span>
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Estados: <strong className="font-label">ativo</strong> (pílula clara e ícone com
            gradiente e brilho), <strong className="font-label">padrão</strong> (realce ao passar o
            mouse) e <strong className="font-label">bloqueado</strong> (cadeado, cursor de bloqueio
            e dica nativa).
          </p>
          <div className="flex flex-wrap items-center gap-4 rounded-md bg-light-surface p-4 shadow-header">
            <UserChip name="Pessoa Exemplo" subtitle="Perfil" />
            <UserChip variant="outlined" name="Pessoa Exemplo" subtitle="Perfil" />
          </div>
        </div>
      </Specimen>
    </CatalogSection>
  )
}
