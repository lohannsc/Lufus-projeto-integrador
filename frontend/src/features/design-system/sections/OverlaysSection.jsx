import { useState } from 'react'
import Button from '@/components/ui/Button'
import Dropdown from '@/components/ui/Dropdown'
import Field from '@/components/ui/Field'
import Input from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import UserChip from '@/components/navigation/UserChip'
import Icon from '@/components/ui/Icon'
import CatalogSection, { Specimen } from '../CatalogSection'

export default function OverlaysSection() {
  const [modal, setModal] = useState(null)

  return (
    <CatalogSection
      id="sobreposicoes"
      title="Modais e menus"
      description="Modal com fundo obsidiana translúcido (fecha com Esc, clique fora ou botão). Menu suspenso no padrão do menu da conta, navegável pelo teclado. Dicas de ferramenta usam o atributo nativo title, como nos protótipos."
    >
      <Specimen title="Modais">
        <Button onClick={() => setModal('form')}>Abrir modal com formulário</Button>
        <Button variant="secondary" onClick={() => setModal('confirm')}>
          Abrir confirmação
        </Button>
      </Specimen>

      <Specimen title="Menu suspenso">
        <Dropdown
          label="Menu da conta"
          trigger={
            <span className="flex items-center gap-1">
              <UserChip as="span" name="Pessoa Exemplo" subtitle="Perfil" />
              <Icon name="expand_more" size={20} className="text-light-on-surface-variant" />
            </span>
          }
          triggerClassName="rounded-full"
          align="left"
          items={[
            { label: 'Meu perfil', icon: 'person' },
            { divider: true },
            { label: 'Sair', icon: 'logout', tone: 'danger' },
          ]}
        />
      </Specimen>

      <Modal
        open={modal === 'form'}
        onClose={() => setModal(null)}
        title="Título do modal"
        description="Descrição curta da ação."
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(null)}>
              Cancelar
            </Button>
            <Button onClick={() => setModal(null)}>Salvar</Button>
          </>
        }
      >
        <Field label="Campo de exemplo">
          {({ id }) => <Input id={id} placeholder="Digite aqui" />}
        </Field>
      </Modal>

      <Modal
        open={modal === 'confirm'}
        onClose={() => setModal(null)}
        size="sm"
        title="Confirmar ação"
        description="Esta ação pode ser revertida depois."
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(null)}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={() => setModal(null)}>
              Confirmar
            </Button>
          </>
        }
      />
    </CatalogSection>
  )
}
