import { createRef, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Calendar, Checkbox, Chip, DatePicker, Input, NumberField, Select, Switch, Textarea } from '..'

const CITIES = [
  { value: 'gru', label: 'São Paulo', hint: 'GRU' },
  { value: 'rec', label: 'Recife', hint: 'REC' },
  { value: 'lis', label: 'Lisbon', hint: 'LIS' },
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

describe('Input and Textarea', () => {
  it('links the label to the field and shows the error', () => {
    render(<Input label="E-mail" error="Invalid e-mail" />)
    const field = screen.getByLabelText('E-mail')
    expect(field).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid e-mail')
  })

  it('shows the hint when there is no error', () => {
    render(<Input label="E-mail" hint="Used to sign in" optional />)
    expect(screen.getByText('Used to sign in')).toBeInTheDocument()
    expect(screen.getByText('optional')).toBeInTheDocument()
  })

  it('passes the ref to the native element', () => {
    const input = createRef<HTMLInputElement>()
    const area = createRef<HTMLTextAreaElement>()
    render(
      <>
        <Input ref={input} label="Name" />
        <Textarea ref={area} label="Note" />
      </>,
    )
    expect(input.current).toBeInstanceOf(HTMLInputElement)
    expect(area.current).toBeInstanceOf(HTMLTextAreaElement)
  })
})

describe('Select', () => {
  it('opens, picks with the mouse and closes', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<SelectDemo onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: 'Base: Choose' }))
    await user.click(screen.getByRole('option', { name: /Recife/ }))
    expect(onChange).toHaveBeenCalledWith('rec')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Base: Recife' })).toHaveFocus()
  })

  it('works with the keyboard', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<SelectDemo onChange={onChange} />)
    screen.getByRole('button', { name: 'Base: Choose' }).focus()
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}')
    expect(onChange).toHaveBeenCalledWith('rec')
  })

  it('closes with Esc without picking', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<SelectDemo onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: 'Base: Choose' }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('with searchable, focuses the search, filters without accents and tells when nothing is found', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<SelectDemo searchable onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: 'Base: Choose' }))
    const search = screen.getByRole('textbox', { name: 'Search' })
    expect(search).toHaveFocus()
    await user.keyboard('sao')
    expect(screen.getAllByRole('option')).toHaveLength(1)
    await user.keyboard('zz')
    expect(screen.getByText('Nothing found')).toBeInTheDocument()
    await user.keyboard('{Backspace}{Backspace}{Enter}')
    expect(onChange).toHaveBeenCalledWith('gru')
  })
})

describe('Checkbox, Switch, NumberField and Chip', () => {
  it('Checkbox and Switch tell about the change', async () => {
    const user = userEvent.setup()
    const check = vi.fn()
    const sw = vi.fn()
    render(
      <>
        <Checkbox label="Baggage" checked={false} onChange={check} />
        <Switch label="Notify" checked={false} onChange={sw} />
      </>,
    )
    await user.click(screen.getByRole('checkbox', { name: /Baggage/ }))
    await user.click(screen.getByRole('switch', { name: /Notify/ }))
    expect(check).toHaveBeenCalledWith(true)
    expect(sw).toHaveBeenCalledWith(true)
  })

  it('NumberField respects the minimum and the maximum', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const { rerender } = render(<NumberField label="People" value={1} min={1} max={2} onChange={onChange} />)
    expect(screen.getByRole('button', { name: 'Decrease' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Increase' }))
    expect(onChange).toHaveBeenCalledWith(2)
    rerender(<NumberField label="People" value={2} min={1} max={2} onChange={onChange} />)
    expect(screen.getByRole('button', { name: 'Increase' })).toBeDisabled()
  })

  it('Chip calls onRemove without calling onClick', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    const onRemove = vi.fn()
    render(
      <Chip onClick={onClick} onRemove={onRemove}>
        Beach
      </Chip>,
    )
    await user.click(screen.getByRole('button', { name: 'Remove' }))
    expect(onRemove).toHaveBeenCalledTimes(1)
    expect(onClick).not.toHaveBeenCalled()
  })
})

describe('Calendar and DatePicker', () => {
  it('picks a day and changes the month', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Calendar value={new Date(2026, 10, 10)} onChange={onChange} />)
    expect(screen.getByText('November 2026')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'November 15, 2026' }))
    expect(onChange.mock.calls[0][0].getDate()).toBe(15)
    await user.click(screen.getByRole('button', { name: 'Next month' }))
    expect(screen.getByText('December 2026')).toBeInTheDocument()
  })

  it('blocks the days before the minimum', () => {
    render(<Calendar value={new Date(2026, 10, 10)} min={new Date(2026, 10, 8)} onChange={() => {}} />)
    expect(screen.getByRole('button', { name: 'November 7, 2026' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'November 8, 2026' })).toBeEnabled()
  })

  it('DatePicker closes after a pick', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DatePicker label="Date" value={new Date(2026, 10, 10)} onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: /^Date:/ }))
    await user.click(screen.getByRole('button', { name: 'November 12, 2026' }))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
