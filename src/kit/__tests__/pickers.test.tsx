import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Combobox, DateRangePicker, MultiCombobox, TimePicker, type DateRange } from '..'

const PEOPLE = [
  { value: 'lia', label: 'Lia Monteiro', hint: 'Operações' },
  { value: 'joao', label: 'João Araújo', hint: 'Receita' },
  { value: 'nuno', label: 'Nuno Barreto', hint: 'Operações' },
]

function ComboDemo({ onChange }: { onChange: (v: string | null) => void }) {
  const [value, setValue] = useState<string | null>(null)
  return (
    <Combobox
      label="Pessoa"
      options={PEOPLE}
      value={value}
      onChange={(v) => {
        setValue(v)
        onChange(v)
      }}
    />
  )
}

function MultiDemo({ onChange }: { onChange: (v: string[]) => void }) {
  const [value, setValue] = useState<string[]>(['lia'])
  return (
    <MultiCombobox
      label="Pessoas"
      options={PEOPLE}
      value={value}
      onChange={(v) => {
        setValue(v)
        onChange(v)
      }}
    />
  )
}

function RangeDemo({ onChange }: { onChange: (r: DateRange) => void }) {
  const [value, setValue] = useState<DateRange>({ from: new Date(2026, 10, 1), to: new Date(2026, 10, 2) })
  return (
    <DateRangePicker
      label="Período"
      value={value}
      onChange={(r) => {
        setValue(r)
        onChange(r)
      }}
    />
  )
}

describe('Combobox', () => {
  it('filtra sem acento, escolhe com Enter e limpa', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<ComboDemo onChange={onChange} />)
    const input = screen.getByRole('combobox', { name: 'Pessoa' })
    await user.click(input)
    expect(screen.getAllByRole('option')).toHaveLength(3)
    await user.keyboard('joao')
    expect(screen.getAllByRole('option')).toHaveLength(1)
    await user.keyboard('{Enter}')
    expect(onChange).toHaveBeenLastCalledWith('joao')
    expect(input).toHaveValue('João Araújo')
    await user.click(screen.getByRole('button', { name: 'Limpar' }))
    expect(onChange).toHaveBeenLastCalledWith(null)
  })

  it('busca também pelo texto de apoio e avisa quando não acha', async () => {
    const user = userEvent.setup()
    render(<ComboDemo onChange={() => {}} />)
    await user.click(screen.getByRole('combobox', { name: 'Pessoa' }))
    await user.keyboard('operacoes')
    expect(screen.getAllByRole('option')).toHaveLength(2)
    await user.keyboard('x')
    expect(screen.getByText('Nada encontrado')).toBeInTheDocument()
  })
})

describe('MultiCombobox', () => {
  it('soma itens, não repete e tira o último com Backspace', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<MultiDemo onChange={onChange} />)
    await user.click(screen.getByRole('combobox', { name: 'Pessoas' }))
    await user.keyboard('nuno{Enter}')
    expect(onChange).toHaveBeenLastCalledWith(['lia', 'nuno'])
    await user.keyboard('{Backspace}')
    expect(onChange).toHaveBeenLastCalledWith(['lia'])
    await user.click(screen.getByRole('button', { name: 'Remover Lia Monteiro' }))
    expect(onChange).toHaveBeenLastCalledWith([])
  })
})

describe('DateRangePicker', () => {
  it('só avisa depois do segundo clique e põe as datas em ordem', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<RangeDemo onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: /^Período:/ }))
    await user.click(screen.getByRole('button', { name: '20 de novembro de 2026' }))
    expect(onChange).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: '12 de novembro de 2026' }))
    const range = onChange.mock.calls[0][0] as DateRange
    expect(range.from?.getDate()).toBe(12)
    expect(range.to?.getDate()).toBe(20)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('os atalhos preenchem o período de uma vez', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<RangeDemo onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: /^Período:/ }))
    await user.click(screen.getByRole('button', { name: 'Últimos 7 dias' }))
    const { from, to } = onChange.mock.calls[0][0] as DateRange
    expect(Math.round((to!.getTime() - from!.getTime()) / 86400000)).toBe(6)
  })
})

describe('TimePicker', () => {
  it('monta a hora com a coluna de hora e a de minuto', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    function Demo() {
      const [value, setValue] = useState<string | null>('14:30')
      return (
        <TimePicker
          label="Partida"
          value={value}
          onChange={(v) => {
            setValue(v)
            onChange(v)
          }}
        />
      )
    }
    render(<Demo />)
    await user.click(screen.getByRole('button', { name: 'Partida: 14:30' }))
    await user.click(within(screen.getByRole('group', { name: 'Hora' })).getByRole('button', { name: '09' }))
    expect(onChange).toHaveBeenLastCalledWith('09:30')
    await user.click(within(screen.getByRole('group', { name: 'Minuto' })).getByRole('button', { name: '45' }))
    expect(onChange).toHaveBeenLastCalledWith('09:45')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
