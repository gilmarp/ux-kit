import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Button, Input, Select, StackedBarChart, Table, email, minLength, required, rules, useForm } from '..'

function Signup({ onSubmit }: { onSubmit: (v: { name: string; mail: string; area: string | null }) => void }) {
  const form = useForm({
    initial: { name: '', mail: '', area: null as string | null },
    rules: { name: rules(required(), minLength(3)), mail: rules(required(), email()), area: required('Escolha a área') },
    onSubmit,
  })
  return (
    <form onSubmit={form.submit} noValidate>
      <Input label="Nome" {...form.field('name')} />
      <Input label="E-mail" {...form.field('mail')} />
      <Select label="Área" options={[{ value: 'ops', label: 'Operações' }]} {...form.bind('area')} />
      <Button type="submit" loading={form.submitting}>
        Enviar
      </Button>
      <button type="button" onClick={() => form.reset()}>
        Limpar
      </button>
      <output>{form.dirty ? 'mudou' : 'igual'}</output>
    </form>
  )
}

describe('useForm', () => {
  it('só mostra o erro depois que a pessoa sai do campo', async () => {
    const user = userEvent.setup()
    render(<Signup onSubmit={() => {}} />)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    await user.type(screen.getByLabelText('Nome'), 'Li')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    await user.tab()
    expect(screen.getByRole('alert')).toHaveTextContent('Use pelo menos 3 letras')
    await user.type(screen.getByLabelText('Nome'), 'a')
    expect(screen.queryByText('Use pelo menos 3 letras')).not.toBeInTheDocument()
  })

  it('ao enviar com erro mostra tudo e não chama onSubmit', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<Signup onSubmit={onSubmit} />)
    await user.click(screen.getByRole('button', { name: 'Enviar' }))
    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getAllByText('Preencha este campo')).toHaveLength(2)
    expect(screen.getByText('Escolha a área')).toBeInTheDocument()
  })

  it('envia os valores quando está tudo certo, e reset volta ao começo', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<Signup onSubmit={onSubmit} />)
    expect(screen.getByRole('status')).toHaveTextContent('igual')
    await user.type(screen.getByLabelText('Nome'), 'Lia')
    await user.type(screen.getByLabelText('E-mail'), 'lia@')
    await user.click(screen.getByRole('button', { name: /^Área/ }))
    await user.click(screen.getByRole('option', { name: 'Operações' }))
    await user.click(screen.getByRole('button', { name: 'Enviar' }))
    expect(screen.getByText('E-mail inválido')).toBeInTheDocument()
    await user.type(screen.getByLabelText('E-mail'), 'rota.example')
    expect(screen.getByRole('status')).toHaveTextContent('mudou')
    await user.click(screen.getByRole('button', { name: 'Enviar' }))
    expect(onSubmit).toHaveBeenCalledWith({ name: 'Lia', mail: 'lia@rota.example', area: 'ops' })
    await user.click(screen.getByRole('button', { name: 'Limpar' }))
    expect(screen.getByLabelText('Nome')).toHaveValue('')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('Table com expand', () => {
  it('abre e fecha os detalhes da linha sem disparar o clique da linha', async () => {
    const user = userEvent.setup()
    const row = vi.fn()
    render(
      <Table
        columns={[{ id: 'n', header: 'Nome', cell: (r: { id: string; name: string }) => r.name }]}
        rows={[
          { id: 'a', name: 'Lia' },
          { id: 'b', name: 'Nuno' },
        ]}
        rowKey={(r) => r.id}
        onRowClick={row}
        expand={(r) => <p>Detalhes de {r.name}</p>}
      />,
    )
    expect(screen.queryByText('Detalhes de Nuno')).not.toBeInTheDocument()
    await user.click(screen.getAllByRole('button', { name: 'Abrir detalhes' })[1])
    expect(screen.getByText('Detalhes de Nuno')).toBeInTheDocument()
    expect(row).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Fechar detalhes' }))
    expect(screen.queryByText('Detalhes de Nuno')).not.toBeInTheDocument()
  })
})

describe('StackedBarChart', () => {
  it('desenha uma parte por valor e mostra o total na dica', () => {
    const { container } = render(
      <StackedBarChart
        series={[{ name: 'Site' }, { name: 'Aplicativo' }]}
        data={[
          { label: 'Out', values: [30, 10] },
          { label: 'Nov', values: [40, 0] },
        ]}
      />,
    )
    expect(container.querySelectorAll('.bz-stack__part')).toHaveLength(3)
    const svg = container.querySelector('svg')!
    svg.getBoundingClientRect = () => ({ left: 0, top: 0, right: 600, bottom: 220, width: 600, height: 220, x: 0, y: 0, toJSON: () => ({}) })
    fireEvent.pointerMove(svg, { clientX: 100 })
    const tip = screen.getByRole('status')
    expect(tip).toHaveTextContent('Out')
    expect(tip).toHaveTextContent('Aplicativo10')
    expect(tip).toHaveTextContent('Total40')
  })
})
