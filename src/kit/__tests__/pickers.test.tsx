import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Combobox, DateRangePicker, MultiCombobox, TimePicker, type DateRange } from '..'

const PEOPLE = [
  { value: 'lia', label: 'Lia Monteiro', hint: 'Operations' },
  { value: 'joao', label: 'João Araújo', hint: 'Revenue' },
  { value: 'nuno', label: 'Nuno Barreto', hint: 'Operations' },
]

function ComboDemo({ onChange }: { onChange: (v: string | null) => void }) {
  const [value, setValue] = useState<string | null>(null)
  return (
    <Combobox
      label="Person"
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
      label="People"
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
      label="Period"
      value={value}
      onChange={(r) => {
        setValue(r)
        onChange(r)
      }}
    />
  )
}

describe('Combobox', () => {
  it('filters without accents, picks with Enter and clears', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<ComboDemo onChange={onChange} />)
    const input = screen.getByRole('combobox', { name: 'Person' })
    await user.click(input)
    expect(screen.getAllByRole('option')).toHaveLength(3)
    await user.keyboard('joao')
    expect(screen.getAllByRole('option')).toHaveLength(1)
    await user.keyboard('{Enter}')
    expect(onChange).toHaveBeenLastCalledWith('joao')
    expect(input).toHaveValue('João Araújo')
    await user.click(screen.getByRole('button', { name: 'Clear' }))
    expect(onChange).toHaveBeenLastCalledWith(null)
  })

  it('searches the hint text too and tells when nothing is found', async () => {
    const user = userEvent.setup()
    render(<ComboDemo onChange={() => {}} />)
    await user.click(screen.getByRole('combobox', { name: 'Person' }))
    await user.keyboard('operations')
    expect(screen.getAllByRole('option')).toHaveLength(2)
    await user.keyboard('x')
    expect(screen.getByText('Nothing found')).toBeInTheDocument()
  })
})

describe('MultiCombobox', () => {
  it('adds items, does not repeat and removes the last one with Backspace', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<MultiDemo onChange={onChange} />)
    await user.click(screen.getByRole('combobox', { name: 'People' }))
    await user.keyboard('nuno{Enter}')
    expect(onChange).toHaveBeenLastCalledWith(['lia', 'nuno'])
    await user.keyboard('{Backspace}')
    expect(onChange).toHaveBeenLastCalledWith(['lia'])
    await user.click(screen.getByRole('button', { name: 'Remove Lia Monteiro' }))
    expect(onChange).toHaveBeenLastCalledWith([])
  })
})

describe('DateRangePicker', () => {
  it('calls onChange only after the second click and puts the dates in order', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<RangeDemo onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: /^Period:/ }))
    await user.click(screen.getByRole('button', { name: 'November 20, 2026' }))
    expect(onChange).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'November 12, 2026' }))
    const range = onChange.mock.calls[0][0] as DateRange
    expect(range.from?.getDate()).toBe(12)
    expect(range.to?.getDate()).toBe(20)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('the shortcuts fill in the range at once', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<RangeDemo onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: /^Period:/ }))
    await user.click(screen.getByRole('button', { name: 'Last 7 days' }))
    const { from, to } = onChange.mock.calls[0][0] as DateRange
    expect(Math.round((to!.getTime() - from!.getTime()) / 86400000)).toBe(6)
  })
})

describe('TimePicker', () => {
  it('builds the time with the hour column and the minute column', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    function Demo() {
      const [value, setValue] = useState<string | null>('14:30')
      return (
        <TimePicker
          label="Departure"
          value={value}
          onChange={(v) => {
            setValue(v)
            onChange(v)
          }}
        />
      )
    }
    render(<Demo />)
    await user.click(screen.getByRole('button', { name: 'Departure: 14:30' }))
    await user.click(within(screen.getByRole('group', { name: 'Hour' })).getByRole('button', { name: '09' }))
    expect(onChange).toHaveBeenLastCalledWith('09:30')
    await user.click(within(screen.getByRole('group', { name: 'Minute' })).getByRole('button', { name: '45' }))
    expect(onChange).toHaveBeenLastCalledWith('09:45')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
