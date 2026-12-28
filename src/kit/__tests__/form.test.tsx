import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Button, Input, Select, StackedBarChart, Table, email, minLength, required, rules, useForm } from '..'

function Signup({ onSubmit }: { onSubmit: (v: { name: string; mail: string; area: string | null }) => void }) {
  const form = useForm({
    initial: { name: '', mail: '', area: null as string | null },
    rules: { name: rules(required(), minLength(3)), mail: rules(required(), email()), area: required('Choose the area') },
    onSubmit,
  })
  return (
    <form onSubmit={form.submit} noValidate>
      <Input label="Name" {...form.field('name')} />
      <Input label="E-mail" {...form.field('mail')} />
      <Select label="Area" options={[{ value: 'ops', label: 'Operations' }]} {...form.bind('area')} />
      <Button type="submit" loading={form.submitting}>
        Send
      </Button>
      <button type="button" onClick={() => form.reset()}>
        Clear
      </button>
      <output>{form.dirty ? 'changed' : 'same'}</output>
    </form>
  )
}

describe('useForm', () => {
  it('shows the error only after the person leaves the field', async () => {
    const user = userEvent.setup()
    render(<Signup onSubmit={() => {}} />)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    await user.type(screen.getByLabelText('Name'), 'Li')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    await user.tab()
    expect(screen.getByRole('alert')).toHaveTextContent('Use at least 3 characters')
    await user.type(screen.getByLabelText('Name'), 'a')
    expect(screen.queryByText('Use at least 3 characters')).not.toBeInTheDocument()
  })

  it('a submit with errors shows all of them and does not call onSubmit', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<Signup onSubmit={onSubmit} />)
    await user.click(screen.getByRole('button', { name: 'Send' }))
    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getAllByText('Fill in this field')).toHaveLength(2)
    expect(screen.getByText('Choose the area')).toBeInTheDocument()
  })

  it('sends the values when everything is right, and reset goes back to the start', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<Signup onSubmit={onSubmit} />)
    expect(screen.getByRole('status')).toHaveTextContent('same')
    await user.type(screen.getByLabelText('Name'), 'Lia')
    await user.type(screen.getByLabelText('E-mail'), 'lia@')
    await user.click(screen.getByRole('button', { name: /^Area/ }))
    await user.click(screen.getByRole('option', { name: 'Operations' }))
    await user.click(screen.getByRole('button', { name: 'Send' }))
    expect(screen.getByText('Invalid e-mail')).toBeInTheDocument()
    await user.type(screen.getByLabelText('E-mail'), 'rota.example')
    expect(screen.getByRole('status')).toHaveTextContent('changed')
    await user.click(screen.getByRole('button', { name: 'Send' }))
    expect(onSubmit).toHaveBeenCalledWith({ name: 'Lia', mail: 'lia@rota.example', area: 'ops' })
    await user.click(screen.getByRole('button', { name: 'Clear' }))
    expect(screen.getByLabelText('Name')).toHaveValue('')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('Table with expand', () => {
  it('opens and closes the row details without firing the row click', async () => {
    const user = userEvent.setup()
    const row = vi.fn()
    render(
      <Table
        columns={[{ id: 'n', header: 'Name', cell: (r: { id: string; name: string }) => r.name }]}
        rows={[
          { id: 'a', name: 'Lia' },
          { id: 'b', name: 'Nuno' },
        ]}
        rowKey={(r) => r.id}
        onRowClick={row}
        expand={(r) => <p>Details of {r.name}</p>}
      />,
    )
    expect(screen.queryByText('Details of Nuno')).not.toBeInTheDocument()
    await user.click(screen.getAllByRole('button', { name: 'Show details' })[1])
    expect(screen.getByText('Details of Nuno')).toBeInTheDocument()
    expect(row).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Hide details' }))
    expect(screen.queryByText('Details of Nuno')).not.toBeInTheDocument()
  })
})

describe('StackedBarChart', () => {
  it('draws one part per value and shows the total in the tooltip', () => {
    const { container } = render(
      <StackedBarChart
        series={[{ name: 'Site' }, { name: 'App' }]}
        data={[
          { label: 'Oct', values: [30, 10] },
          { label: 'Nov', values: [40, 0] },
        ]}
      />,
    )
    expect(container.querySelectorAll('.bz-stack__part')).toHaveLength(3)
    const svg = container.querySelector('svg')!
    svg.getBoundingClientRect = () => ({ left: 0, top: 0, right: 600, bottom: 220, width: 600, height: 220, x: 0, y: 0, toJSON: () => ({}) })
    fireEvent.pointerMove(svg, { clientX: 100 })
    const tip = screen.getByRole('status')
    expect(tip).toHaveTextContent('Oct')
    expect(tip).toHaveTextContent('App10')
    expect(tip).toHaveTextContent('Total40')
  })
})
