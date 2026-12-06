import { useState } from 'react'
import Checkbox from '@/components/ui/Checkbox'
import Field from '@/components/ui/Field'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import Textarea from '@/components/ui/Textarea'
import IconButton from '@/components/ui/IconButton'
import CatalogSection, { Specimen } from '../CatalogSection'

export default function FormsSection() {
  const [name, setName] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const nameError =
    name.length > 0 && name.trim().length < 3 ? 'Informe pelo menos 3 caracteres.' : undefined

  return (
    <CatalogSection
      id="formularios"
      title="Campos e controles"
      description="Campos retos com borda suave e foco na cor primária, como nas capturas. Campos em pílula para as telas de autenticação sobre o fundo Eclipse."
    >
      <Specimen
        title="Campos de texto"
        className="grid grid-cols-1 items-start gap-5 md:grid-cols-2"
      >
        <Field
          label="Nome completo"
          hint="Digite para testar a validação."
          error={nameError}
          required
        >
          {({ id, describedBy, invalid }) => (
            <Input
              id={id}
              aria-describedby={describedBy}
              invalid={invalid}
              placeholder="Nome completo"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          )}
        </Field>
        <Field label="E-mail">
          {({ id }) => <Input id={id} type="email" placeholder="E-mail" />}
        </Field>
        <Field label="Busca">
          {({ id }) => (
            <Input
              id={id}
              type="search"
              size="sm"
              icon="search"
              placeholder="Buscar por nome ou e-mail..."
            />
          )}
        </Field>
        <Field label="Desabilitado">
          {({ id }) => <Input id={id} value="camila.duarte@empresa.com.br" disabled readOnly />}
        </Field>
        <Field label="Com erro" error="As senhas informadas não coincidem.">
          {({ id, describedBy, invalid }) => (
            <Input
              id={id}
              type="password"
              aria-describedby={describedBy}
              invalid={invalid}
              defaultValue="senha"
            />
          )}
        </Field>
        <Field label="Seleção">
          {({ id }) => (
            <Select
              id={id}
              defaultValue=""
              placeholder="Selecione uma opção"
              options={[
                { value: 'alta', label: 'Alta' },
                { value: 'media', label: 'Média' },
                { value: 'baixa', label: 'Baixa' },
              ]}
            />
          )}
        </Field>
        <Field
          label="Texto longo"
          hint="Registros não são editáveis após o envio."
          className="md:col-span-2"
        >
          {({ id, describedBy }) => (
            <Textarea
              id={id}
              aria-describedby={describedBy}
              placeholder="Informe a justificativa..."
            />
          )}
        </Field>
      </Specimen>

      <Specimen title="Caixas de seleção">
        <Checkbox label="Opção padrão" defaultChecked />
        <Checkbox label="Não marcada" />
        <Checkbox label="Desabilitada" disabled />
        <Checkbox shape="round" label="Marcação circular (permissões)" defaultChecked />
        <Checkbox
          shape="round"
          label="Consultar relatórios do escopo"
          description="Exemplo de permissão com descrição."
        />
      </Specimen>

      <Specimen
        title="Sobre fundo escuro (autenticação)"
        className="flex flex-wrap items-center gap-3 rounded-md eclipse-canvas p-8"
      >
        <div className="flex w-full max-w-xs flex-col gap-4">
          <Input variant="dark" placeholder="Usuário" autoComplete="off" />
          <Input
            variant="dark"
            type={showPassword ? 'text' : 'password'}
            placeholder="Senha"
            autoComplete="off"
            endAdornment={
              <IconButton
                variant="dark"
                icon={showPassword ? 'visibility_off' : 'visibility'}
                iconSize={18}
                label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                onClick={() => setShowPassword((value) => !value)}
                className="h-7 w-7"
              />
            }
          />
          <Checkbox dark label="Exemplo de opção" />
        </div>
      </Specimen>
    </CatalogSection>
  )
}
