import Icon from '@/components/ui/Icon'
import {
  AdministracaoIcon,
  DemandasIcon,
  GerenciamentoIcon,
  TriagemIcon,
  VisaoGeralIcon,
} from '@/components/brand/NavIcons'
import CatalogSection, { Caption, Specimen } from '../CatalogSection'

// Símbolos encontrados nos 47 protótipos, do mais ao menos usado.
const symbols = [
  'close',
  'menu',
  'lock',
  'schedule',
  'search',
  'check_circle',
  'search_off',
  'arrow_back',
  'chevron_right',
  'visibility',
  'more_vert',
  'groups',
  'cancel',
  'person',
  'insights',
  'warning',
  'task_alt',
  'swap_vert',
  'filter_alt',
  'description',
  'check',
  'assignment_ind',
  'assignment',
  'article',
  'timer',
  'swap_horiz',
  'radio_button_unchecked',
  'play_circle',
  'person_off',
  'pause_circle',
  'pause',
  'layers',
  'info',
  'inbox',
  'hourglass_empty',
  'history',
  'grid_view',
  'format_list_bulleted',
  'fact_check',
  'expand_more',
  'bolt',
  'analytics',
  'view_list',
  'timer_off',
  'speed',
  'priority_high',
  'open_in_new',
  'notifications',
  'mark_email_read',
  'mail',
  'logout',
  'lan',
  'gpp_bad',
  'explore_off',
  'error',
  'domain',
  'directions_run',
  'badge',
  'attach_file',
  'arrow_forward',
  'admin_panel_settings',
  'add',
  'progress_activity',
]

const navIcons = [
  { label: 'Visão Geral', Component: VisaoGeralIcon },
  { label: 'Triagem', Component: TriagemIcon },
  { label: 'Demandas', Component: DemandasIcon },
  { label: 'Gerenciamento', Component: GerenciamentoIcon },
  { label: 'Administração', Component: AdministracaoIcon },
]

export default function IconsSection() {
  return (
    <CatalogSection
      id="icones"
      title="Ícones"
      description="Material Symbols Outlined (mesma família dos protótipos) para a interface; ícones SVG próprios para a navegação principal."
    >
      <Specimen title="Tamanhos" note="16, 18 e 20 px são os mais usados; 24 px em destaques.">
        {[16, 18, 20, 24].map((size) => (
          <div key={size} className="flex items-center gap-2">
            <Icon name="check_circle" size={size} className="text-light-primary" />
            <Caption>{size}px</Caption>
          </div>
        ))}
        <div className="flex items-center gap-2">
          <Icon name="check_circle" size={20} filled className="text-light-success" />
          <Caption>preenchido</Caption>
        </div>
      </Specimen>

      <Specimen
        title="Navegação principal"
        note="Estado padrão e ativo (gradientes da marca sobre obsidiana com brilho)."
      >
        <div className="flex flex-wrap gap-6 rounded-md eclipse-sidebar p-5">
          {navIcons.map(({ label, Component }) => (
            <div key={label} className="flex flex-col items-center gap-2">
              <div className="flex gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/85">
                  <Component active={false} />
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-eclipse-obsidian eclipse-icon-glow">
                  <Component active />
                </span>
              </div>
              <span className="font-label text-label-sm text-white/80">{label}</span>
            </div>
          ))}
        </div>
      </Specimen>

      <Specimen
        title="Símbolos usados nos protótipos"
        className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-9"
      >
        {symbols.map((name) => (
          <div
            key={name}
            className="flex flex-col items-center gap-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest px-1 py-3 text-center"
          >
            <Icon name={name} size={20} className="text-light-on-surface" />
            <span className="font-mono text-[10.5px] leading-tight break-all text-light-on-surface-variant">
              {name}
            </span>
          </div>
        ))}
      </Specimen>
    </CatalogSection>
  )
}
