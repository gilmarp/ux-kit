import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Breadcrumbs, IconButton, Input, NavTabs, PageHeader, Popover, Ring, Segmented, Tooltip } from '..'

describe('IconButton', () => {
  it('takes size and variant', () => {
    render(
      <IconButton size="sm" variant="ghost" aria-label="Actions">
        x
      </IconButton>,
    )
    const btn = screen.getByRole('button', { name: 'Actions' })
    expect(btn).toHaveClass('bz-iconbtn', 'bz-iconbtn--sm', 'bz-iconbtn--ghost')
  })

  it('loading blocks the click and puts the spinner in place of the icon', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(
      <IconButton loading aria-label="Refresh" onClick={onClick}>
        <span data-testid="icon" />
      </IconButton>,
    )
    const btn = screen.getByRole('button', { name: 'Refresh' })
    expect(btn).toBeDisabled()
    expect(btn).toHaveAttribute('aria-busy', 'true')
    expect(screen.queryByTestId('icon')).not.toBeInTheDocument()
    await user.click(btn)
    expect(onClick).not.toHaveBeenCalled()
  })
})

describe('Input', () => {
  it('takes the small size and the fixed width font', () => {
    render(<Input label="Key" size="sm" mono />)
    const box = screen.getByLabelText('Key').parentElement
    expect(box).toHaveClass('bz-input--sm', 'bz-input--mono')
  })
})

describe('Buttons inside a form', () => {
  it('Segmented and NavTabs do not submit the form', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault())
    render(
      <form onSubmit={onSubmit}>
        <Segmented items={[{ id: 'a', label: 'Day' }, { id: 'b', label: 'Month' }]} value="a" onChange={() => {}} />
        <NavTabs items={[{ id: 'x', label: 'Home' }, { id: 'y', label: 'Accounts' }]} value="x" onChange={() => {}} />
      </form>,
    )
    await user.click(screen.getByRole('button', { name: 'Month' }))
    await user.click(screen.getByRole('tab', { name: 'Accounts' }))
    expect(onSubmit).not.toHaveBeenCalled()
  })
})

describe('Ring', () => {
  it('two rings do not repeat the gradient id', () => {
    const { container } = render(
      <>
        <Ring value={40} />
        <Ring value={80} />
      </>,
    )
    const ids = [...container.querySelectorAll('linearGradient')].map((g) => g.id)
    expect(ids).toHaveLength(2)
    expect(new Set(ids).size).toBe(2)
    const strokes = [...container.querySelectorAll('circle[stroke^="url"]')].map((c) => c.getAttribute('stroke'))
    expect(strokes).toEqual(ids.map((id) => `url(#${id})`))
  })
})

describe('Tooltip and Popover', () => {
  it('Tooltip with no text does not open', async () => {
    const user = userEvent.setup()
    render(
      <Tooltip label={undefined}>
        <button type="button">Target</button>
      </Tooltip>,
    )
    await user.hover(screen.getByRole('button', { name: 'Target' }))
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })

  it('Tooltip with text still opens', async () => {
    const user = userEvent.setup()
    render(
      <Tooltip label="Refresh">
        <button type="button">Target</button>
      </Tooltip>,
    )
    await user.hover(screen.getByRole('button', { name: 'Target' }))
    expect(screen.getByRole('tooltip')).toHaveTextContent('Refresh')
  })

  it('a click on the Popover trigger does not reach what is around it', async () => {
    const user = userEvent.setup()
    const onRow = vi.fn()
    render(
      <div onClick={onRow}>
        <Popover trigger={<button type="button">Cost</button>}>Detail</Popover>
      </div>,
    )
    await user.click(screen.getByRole('button', { name: 'Cost' }))
    expect(screen.getByText('Detail')).toBeInTheDocument()
    expect(onRow).not.toHaveBeenCalled()
  })

  it('a click inside the Popover also does not reach what is around it', async () => {
    const user = userEvent.setup()
    const onRow = vi.fn()
    const onInner = vi.fn()
    render(
      <div onClick={onRow}>
        <Popover trigger={<button type="button">Cost</button>}>
          <button type="button" onClick={onInner}>
            See detail
          </button>
        </Popover>
      </div>,
    )
    await user.click(screen.getByRole('button', { name: 'Cost' }))
    await user.click(screen.getByRole('button', { name: 'See detail' }))
    expect(onInner).toHaveBeenCalledTimes(1)
    expect(onRow).not.toHaveBeenCalled()
  })
})

describe('Breadcrumbs', () => {
  const items = [{ label: 'Clients', href: '/clients' }, { label: 'Acme' }]

  it('with onNavigate the click calls the router and does not follow the link', async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()
    render(<Breadcrumbs items={items} onNavigate={onNavigate} />)
    const link = screen.getByRole('link', { name: 'Clients' })
    expect(link).toHaveAttribute('href', '/clients')
    await user.click(link)
    expect(onNavigate).toHaveBeenCalledWith('/clients')
  })

  it('PageHeader passes onNavigate on', async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()
    render(<PageHeader title="Acme" crumbs={items} onNavigate={onNavigate} />)
    await user.click(screen.getByRole('link', { name: 'Clients' }))
    expect(onNavigate).toHaveBeenCalledWith('/clients')
  })
})
