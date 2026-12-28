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
  { id: 'name', header: 'Person', cell: (r) => r.name, sort: (a, b) => a.name.localeCompare(b.name) },
  { id: 'tasks', header: 'Tasks', cell: (r) => r.tasks, sort: (a, b) => a.tasks - b.tasks },
]
const names = () => screen.getAllByRole('row').slice(1).map((r) => within(r).getAllByRole('cell').slice(-2)[0].textContent)

describe('Table', () => {
  it('sorts up, down and back to normal', async () => {
    const user = userEvent.setup()
    render(<Table columns={COLS} rows={ROWS} rowKey={(r) => r.id} />)
    const sort = screen.getByRole('button', { name: 'Tasks' })
    await user.click(sort)
    expect(names()).toEqual(['Nuno', 'Bruna', 'Lia', 'Caio'])
    expect(screen.getByRole('columnheader', { name: 'Tasks' })).toHaveAttribute('aria-sort', 'ascending')
    await user.click(sort)
    expect(names()).toEqual(['Caio', 'Lia', 'Bruna', 'Nuno'])
    await user.click(sort)
    expect(names()).toEqual(['Lia', 'Nuno', 'Caio', 'Bruna'])
  })

  it('with a page, sorts everything before the cut', async () => {
    const user = userEvent.setup()
    render(<Table columns={COLS} rows={ROWS} rowKey={(r) => r.id} page={1} pageSize={2} />)
    expect(names()).toEqual(['Lia', 'Nuno'])
    await user.click(screen.getByRole('button', { name: 'Tasks' }))
    expect(names()).toEqual(['Nuno', 'Bruna'])
  })

  it('selects one row and all of them', async () => {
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
    await user.click(screen.getAllByRole('checkbox', { name: 'Select row' })[1])
    expect(spy).toHaveBeenLastCalledWith(['b'])
    await user.click(screen.getByRole('checkbox', { name: 'Select all' }))
    expect(spy.mock.lastCall?.[0].sort()).toEqual(['a', 'b', 'c', 'd'])
    await user.click(screen.getByRole('checkbox', { name: 'Select all' }))
    expect(spy).toHaveBeenLastCalledWith([])
  })

  it('a click on the checkbox does not fire the row click', async () => {
    const user = userEvent.setup()
    const row = vi.fn()
    render(<Table columns={COLS} rows={ROWS} rowKey={(r) => r.id} selected={[]} onSelectedChange={() => {}} onRowClick={row} />)
    await user.click(screen.getAllByRole('checkbox', { name: 'Select row' })[0])
    expect(row).not.toHaveBeenCalled()
    await user.click(screen.getByText('Caio'))
    expect(row).toHaveBeenCalledWith(ROWS[2])
  })

  it('with stickyHeader marks the container and keeps the distance from the top', () => {
    const { container } = render(<Table columns={COLS} rows={ROWS} rowKey={(r) => r.id} stickyHeader stickyTop={12} />)
    const wrap = container.querySelector('.bz-table-wrap')!
    expect(wrap).toHaveClass('bz-table-wrap--sticky')
    expect((wrap as HTMLElement).style.getPropertyValue('--bz-table-top')).toBe('12px')
  })

  it('shows the empty state when there are no rows', () => {
    render(<Table columns={COLS} rows={[]} rowKey={(r) => r.id} empty={<p>Nobody here</p>} />)
    expect(screen.getByText('Nobody here')).toBeInTheDocument()
  })
})

describe('Pagination, LineTabs, Accordion, Steps and Alert', () => {
  it('Pagination blocks the ends and shortens far pages', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const { rerender } = render(<Pagination page={1} pages={20} onChange={onChange} />)
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled()
    expect(screen.getAllByText('…').length).toBeGreaterThan(0)
    await user.click(screen.getByRole('button', { name: 'Next page' }))
    expect(onChange).toHaveBeenCalledWith(2)
    rerender(<Pagination page={20} pages={20} onChange={onChange} />)
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '20' })).toHaveAttribute('aria-current', 'page')
  })

  it('LineTabs marks the current tab and tells about the change', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <LineTabs
        items={[
          { id: 'a', label: 'All', count: 23 },
          { id: 'b', label: 'Active' },
        ]}
        value="a"
        onChange={onChange}
      />,
    )
    expect(screen.getByRole('tab', { name: /All/ })).toHaveAttribute('aria-selected', 'true')
    await user.click(screen.getByRole('tab', { name: 'Active' }))
    expect(onChange).toHaveBeenCalledWith('b')
  })

  it('Accordion opens one at a time, or several with multiple', async () => {
    const user = userEvent.setup()
    const items = [
      { id: 'a', title: 'First', content: 'Answer one' },
      { id: 'b', title: 'Second', content: 'Answer two' },
    ]
    const { unmount } = render(<Accordion items={items} />)
    await user.click(screen.getByRole('button', { name: 'First' }))
    await user.click(screen.getByRole('button', { name: 'Second' }))
    expect(screen.getByRole('button', { name: 'First' })).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('button', { name: 'Second' })).toHaveAttribute('aria-expanded', 'true')
    unmount()
    render(<Accordion items={items} multiple />)
    await user.click(screen.getByRole('button', { name: 'First' }))
    await user.click(screen.getByRole('button', { name: 'Second' }))
    expect(screen.getByRole('button', { name: 'First' })).toHaveAttribute('aria-expanded', 'true')
  })

  it('Steps marks the current step', () => {
    render(<Steps items={[{ label: 'Check' }, { label: 'Fix' }, { label: 'Close' }]} current={1} />)
    expect(screen.getByText('Fix').closest('[aria-current]')).toHaveAttribute('aria-current', 'step')
  })

  it('An error Alert uses the alert role and closes', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(
      <Alert tone="error" title="It failed" onClose={onClose}>
        Try again
      </Alert>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('It failed')
    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalled()
  })
})

describe('Card that opens and closes', () => {
  it('shows the summary when closed, mounts the content when it opens and keeps it after', async () => {
    const user = userEvent.setup()
    const { Card } = await import('..')
    const mounted = vi.fn()
    function Inside() {
      mounted()
      return <input aria-label="Filter" />
    }
    render(
      <Card collapsible title="Accounts" subtitle="All the accounts" summary="12 accounts">
        <Inside />
      </Card>,
    )
    const head = screen.getByRole('button', { name: /Accounts/ })
    expect(head).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByText('12 accounts')).toBeInTheDocument()
    expect(mounted).not.toHaveBeenCalled()
    await user.click(head)
    expect(head).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('All the accounts')).toBeInTheDocument()
    expect(screen.queryByText('12 accounts')).not.toBeInTheDocument()
    await user.type(screen.getByLabelText('Filter'), 'abc')
    await user.click(head)
    expect(screen.getByText('12 accounts')).toBeInTheDocument()
    await user.click(head)
    expect(screen.getByLabelText('Filter')).toHaveValue('abc')
  })

  it('can be controlled from outside', async () => {
    const user = userEvent.setup()
    const { Card } = await import('..')
    const change = vi.fn()
    const { rerender } = render(<Card collapsible title="Accounts" open={false} onOpenChange={change}>inside</Card>)
    await user.click(screen.getByRole('button', { name: /Accounts/ }))
    expect(change).toHaveBeenCalledWith(true)
    expect(screen.queryByText('inside')).not.toBeInTheDocument()
    rerender(<Card collapsible title="Accounts" open onOpenChange={change}>inside</Card>)
    expect(screen.getByText('inside')).toBeVisible()
  })
})
