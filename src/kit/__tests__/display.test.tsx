import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Accordion, Alert, LineTabs, Pagination, Steps, Table, type Column } from '..'

type Row = { id: string; name: string; tasks: number }
const ROWS: Row[] = [
  { id: 'a', name: 'Lia', tasks: 7 },
  { id: 'b', name: 'Nuno', tasks: 2 },
  { id: 'c', name: 'Caio', tasks: 9 },
  { id: 'd', name: 'Bruna', tasks: 4 },
]
const COLS: Column<Row>[] = [
  { id: 'name', header: 'Pessoa', cell: (r) => r.name, sort: (a, b) => a.name.localeCompare(b.name) },
  { id: 'tasks', header: 'Tarefas', cell: (r) => r.tasks, sort: (a, b) => a.tasks - b.tasks },
]
const names = () => screen.getAllByRole('row').slice(1).map((r) => within(r).getAllByRole('cell').slice(-2)[0].textContent)

describe('Table', () => {
  it('ordena subindo, descendo e volta ao normal', async () => {
    const user = userEvent.setup()
    render(<Table columns={COLS} rows={ROWS} rowKey={(r) => r.id} />)
    const sort = screen.getByRole('button', { name: 'Tarefas' })
    await user.click(sort)
    expect(names()).toEqual(['Nuno', 'Bruna', 'Lia', 'Caio'])
    expect(screen.getByRole('columnheader', { name: 'Tarefas' })).toHaveAttribute('aria-sort', 'ascending')
    await user.click(sort)
    expect(names()).toEqual(['Caio', 'Lia', 'Bruna', 'Nuno'])
    await user.click(sort)
    expect(names()).toEqual(['Lia', 'Nuno', 'Caio', 'Bruna'])
  })

  it('com página, ordena tudo antes de cortar', async () => {
    const user = userEvent.setup()
    render(<Table columns={COLS} rows={ROWS} rowKey={(r) => r.id} page={1} pageSize={2} />)
    expect(names()).toEqual(['Lia', 'Nuno'])
    await user.click(screen.getByRole('button', { name: 'Tarefas' }))
    expect(names()).toEqual(['Nuno', 'Bruna'])
  })

  it('seleciona uma linha e todas', async () => {
    const user = userEvent.setup()
    const spy = vi.fn()
    function Demo() {
      const [sel, setSel] = useState<string[]>([])
      return (
        <Table
          columns={COLS}
          rows={ROWS}
          rowKey={(r) => r.id}
          selected={sel}
          onSelectedChange={(k) => {
            setSel(k)
            spy(k)
          }}
        />
      )
    }
    render(<Demo />)
    await user.click(screen.getAllByRole('checkbox', { name: 'Selecionar linha' })[1])
    expect(spy).toHaveBeenLastCalledWith(['b'])
    await user.click(screen.getByRole('checkbox', { name: 'Selecionar todas' }))
    expect(spy.mock.lastCall?.[0].sort()).toEqual(['a', 'b', 'c', 'd'])
    await user.click(screen.getByRole('checkbox', { name: 'Selecionar todas' }))
    expect(spy).toHaveBeenLastCalledWith([])
  })

  it('clicar na caixa de seleção não dispara o clique da linha', async () => {
    const user = userEvent.setup()
    const row = vi.fn()
    render(<Table columns={COLS} rows={ROWS} rowKey={(r) => r.id} selected={[]} onSelectedChange={() => {}} onRowClick={row} />)
    await user.click(screen.getAllByRole('checkbox', { name: 'Selecionar linha' })[0])
    expect(row).not.toHaveBeenCalled()
    await user.click(screen.getByText('Caio'))
    expect(row).toHaveBeenCalledWith(ROWS[2])
  })

  it('com stickyHeader marca o contêiner e guarda a distância do topo', () => {
    const { container } = render(<Table columns={COLS} rows={ROWS} rowKey={(r) => r.id} stickyHeader stickyTop={12} />)
    const wrap = container.querySelector('.bz-table-wrap')!
    expect(wrap).toHaveClass('bz-table-wrap--sticky')
    expect((wrap as HTMLElement).style.getPropertyValue('--bz-table-top')).toBe('12px')
  })

  it('mostra o vazio quando não tem linhas', () => {
    render(<Table columns={COLS} rows={[]} rowKey={(r) => r.id} empty={<p>Ninguém por aqui</p>} />)
    expect(screen.getByText('Ninguém por aqui')).toBeInTheDocument()
  })
})

describe('Pagination, LineTabs, Accordion, Steps e Alert', () => {
  it('Pagination trava as pontas e resume páginas distantes', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const { rerender } = render(<Pagination page={1} pages={20} onChange={onChange} />)
    expect(screen.getByRole('button', { name: 'Página anterior' })).toBeDisabled()
    expect(screen.getAllByText('…').length).toBeGreaterThan(0)
    await user.click(screen.getByRole('button', { name: 'Próxima página' }))
    expect(onChange).toHaveBeenCalledWith(2)
    rerender(<Pagination page={20} pages={20} onChange={onChange} />)
    expect(screen.getByRole('button', { name: 'Próxima página' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '20' })).toHaveAttribute('aria-current', 'page')
  })

  it('LineTabs marca a aba atual e avisa a troca', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <LineTabs
        items={[
          { id: 'a', label: 'Todos', count: 23 },
          { id: 'b', label: 'Ativos' },
        ]}
        value="a"
        onChange={onChange}
      />,
    )
    expect(screen.getByRole('tab', { name: /Todos/ })).toHaveAttribute('aria-selected', 'true')
    await user.click(screen.getByRole('tab', { name: 'Ativos' }))
    expect(onChange).toHaveBeenCalledWith('b')
  })

  it('Accordion abre um por vez, ou vários com multiple', async () => {
    const user = userEvent.setup()
    const items = [
      { id: 'a', title: 'Primeira', content: 'Resposta um' },
      { id: 'b', title: 'Segunda', content: 'Resposta dois' },
    ]
    const { unmount } = render(<Accordion items={items} />)
    await user.click(screen.getByRole('button', { name: 'Primeira' }))
    await user.click(screen.getByRole('button', { name: 'Segunda' }))
    expect(screen.getByRole('button', { name: 'Primeira' })).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('button', { name: 'Segunda' })).toHaveAttribute('aria-expanded', 'true')
    unmount()
    render(<Accordion items={items} multiple />)
    await user.click(screen.getByRole('button', { name: 'Primeira' }))
    await user.click(screen.getByRole('button', { name: 'Segunda' }))
    expect(screen.getByRole('button', { name: 'Primeira' })).toHaveAttribute('aria-expanded', 'true')
  })

  it('Steps marca o passo atual', () => {
    render(<Steps items={[{ label: 'Conferir' }, { label: 'Tratar' }, { label: 'Fechar' }]} current={1} />)
    expect(screen.getByText('Tratar').closest('[aria-current]')).toHaveAttribute('aria-current', 'step')
  })

  it('Alert de erro usa role alert e fecha', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(
      <Alert tone="error" title="Falhou" onClose={onClose}>
        Tente de novo
      </Alert>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Falhou')
    await user.click(screen.getByRole('button', { name: 'Fechar' }))
    expect(onClose).toHaveBeenCalled()
  })
})

describe('Card que abre e fecha', () => {
  it('mostra o resumo fechado, monta o conteúdo ao abrir e mantém depois', async () => {
    const user = userEvent.setup()
    const { Card } = await import('..')
    const mounted = vi.fn()
    function Inside() {
      mounted()
      return <input aria-label="Filtro" />
    }
    render(
      <Card collapsible title="Contas" subtitle="Todas as contas" summary="12 contas">
        <Inside />
      </Card>,
    )
    const head = screen.getByRole('button', { name: /Contas/ })
    expect(head).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByText('12 contas')).toBeInTheDocument()
    expect(mounted).not.toHaveBeenCalled()
    await user.click(head)
    expect(head).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('Todas as contas')).toBeInTheDocument()
    expect(screen.queryByText('12 contas')).not.toBeInTheDocument()
    await user.type(screen.getByLabelText('Filtro'), 'abc')
    await user.click(head)
    expect(screen.getByText('12 contas')).toBeInTheDocument()
    await user.click(head)
    expect(screen.getByLabelText('Filtro')).toHaveValue('abc')
  })

  it('aceita ser controlado de fora', async () => {
    const user = userEvent.setup()
    const { Card } = await import('..')
    const change = vi.fn()
    const { rerender } = render(<Card collapsible title="Contas" open={false} onOpenChange={change}>dentro</Card>)
    await user.click(screen.getByRole('button', { name: /Contas/ }))
    expect(change).toHaveBeenCalledWith(true)
    expect(screen.queryByText('dentro')).not.toBeInTheDocument()
    rerender(<Card collapsible title="Contas" open onOpenChange={change}>dentro</Card>)
    expect(screen.getByText('dentro')).toBeVisible()
  })
})
