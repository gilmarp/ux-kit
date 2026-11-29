import { createRef, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Calendar, Checkbox, Chip, DatePicker, Input, NumberField, Select, Switch, Textarea } from '..'

const CITIES = [
  { value: 'gru', label: 'São Paulo', hint: 'GRU' },
  { value: 'rec', label: 'Recife', hint: 'REC' },
  { value: 'lis', label: 'Lisboa', hint: 'LIS' },
]

function SelectDemo({ searchable, onChange }: { searchable?: boolean; onChange?: (v: string) => void }) {
  const [value, setValue] = useState<string | null>(null)
  return (
    <Select
      label="Base"
      options={CITIES}
      value={value}
      searchable={searchable}
      onChange={(v) => {
        setValue(v)
        onChange?.(v)
      }}
    />
  )
}

describe('Input e Textarea', () => {
  it('liga o rótulo ao campo e mostra o erro', () => {
    render(<Input label="E-mail" error="E-mail inválido" />)
    const field = screen.getByLabelText('E-mail')
    expect(field).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('alert')).toHaveTextContent('E-mail inválido')
  })

  it('mostra a ajuda quando não tem erro', () => {
    render(<Input label="E-mail" hint="Usado para entrar" optional />)
    expect(screen.getByText('Usado para entrar')).toBeInTheDocument()
    expect(screen.getByText('opcional')).toBeInTheDocument()
  })

  it('repassa o ref para o elemento nativo', () => {
    const input = createRef<HTMLInputElement>()
    const area = createRef<HTMLTextAreaElement>()
    render(
      <>
        <Input ref={input} label="Nome" />
        <Textarea ref={area} label="Nota" />
      </>,
    )
    expect(input.current).toBeInstanceOf(HTMLInputElement)
    expect(area.current).toBeInstanceOf(HTMLTextAreaElement)
  })
})

describe('Select', () => {
  it('abre, escolhe com o mouse e fecha', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<SelectDemo onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: 'Base: Escolha' }))
    await user.click(screen.getByRole('option', { name: /Recife/ }))
    expect(onChange).toHaveBeenCalledWith('rec')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Base: Recife' })).toHaveFocus()
  })

  it('funciona pelo teclado', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<SelectDemo onChange={onChange} />)
    screen.getByRole('button', { name: 'Base: Escolha' }).focus()
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}')
    expect(onChange).toHaveBeenCalledWith('rec')
  })

  it('fecha com Esc sem escolher', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<SelectDemo onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: 'Base: Escolha' }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('com searchable, foca a busca, filtra sem acento e avisa quando não acha', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<SelectDemo searchable onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: 'Base: Escolha' }))
    const search = screen.getByRole('textbox', { name: 'Buscar' })
    expect(search).toHaveFocus()
    await user.keyboard('sao')
    expect(screen.getAllByRole('option')).toHaveLength(1)
    await user.keyboard('zz')
    expect(screen.getByText('Nada encontrado')).toBeInTheDocument()
    await user.keyboard('{Backspace}{Backspace}{Enter}')
    expect(onChange).toHaveBeenCalledWith('gru')
  })
})

describe('Checkbox, Switch, NumberField e Chip', () => {
  it('Checkbox e Switch avisam a mudança', async () => {
    const user = userEvent.setup()
    const check = vi.fn()
    const sw = vi.fn()
    render(
      <>
        <Checkbox label="Bagagem" checked={false} onChange={check} />
        <Switch label="Avisar" checked={false} onChange={sw} />
      </>,
    )
    await user.click(screen.getByRole('checkbox', { name: /Bagagem/ }))
    await user.click(screen.getByRole('switch', { name: /Avisar/ }))
    expect(check).toHaveBeenCalledWith(true)
    expect(sw).toHaveBeenCalledWith(true)
  })

  it('NumberField respeita o mínimo e o máximo', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const { rerender } = render(<NumberField label="Pessoas" value={1} min={1} max={2} onChange={onChange} />)
    expect(screen.getByRole('button', { name: 'Diminuir' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Aumentar' }))
    expect(onChange).toHaveBeenCalledWith(2)
    rerender(<NumberField label="Pessoas" value={2} min={1} max={2} onChange={onChange} />)
    expect(screen.getByRole('button', { name: 'Aumentar' })).toBeDisabled()
  })

  it('Chip chama onRemove sem chamar onClick', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    const onRemove = vi.fn()
    render(
      <Chip onClick={onClick} onRemove={onRemove}>
        Praia
      </Chip>,
    )
    await user.click(screen.getByRole('button', { name: 'Remover' }))
    expect(onRemove).toHaveBeenCalledTimes(1)
    expect(onClick).not.toHaveBeenCalled()
  })
})

describe('Calendar e DatePicker', () => {
  it('escolhe um dia e troca de mês', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Calendar value={new Date(2026, 10, 10)} onChange={onChange} />)
    expect(screen.getByText('Novembro de 2026')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '15 de novembro de 2026' }))
    expect(onChange.mock.calls[0][0].getDate()).toBe(15)
    await user.click(screen.getByRole('button', { name: 'Próximo mês' }))
    expect(screen.getByText('Dezembro de 2026')).toBeInTheDocument()
  })

  it('trava os dias antes do mínimo', () => {
    render(<Calendar value={new Date(2026, 10, 10)} min={new Date(2026, 10, 8)} onChange={() => {}} />)
    expect(screen.getByRole('button', { name: '7 de novembro de 2026' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '8 de novembro de 2026' })).toBeEnabled()
  })

  it('DatePicker fecha depois de escolher', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DatePicker label="Data" value={new Date(2026, 10, 10)} onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: /^Data:/ }))
    await user.click(screen.getByRole('button', { name: '12 de novembro de 2026' }))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
