import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Breadcrumbs, IconButton, Input, NavTabs, PageHeader, Popover, Ring, Segmented, Tooltip } from '..'

describe('IconButton', () => {
  it('aceita tamanho e variante', () => {
    render(
      <IconButton size="sm" variant="ghost" aria-label="Ações">
        x
      </IconButton>,
    )
    const btn = screen.getByRole('button', { name: 'Ações' })
    expect(btn).toHaveClass('bz-iconbtn', 'bz-iconbtn--sm', 'bz-iconbtn--ghost')
  })

  it('carregando trava o clique e troca o ícone pelo giro', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(
      <IconButton loading aria-label="Atualizar" onClick={onClick}>
        <span data-testid="icone" />
      </IconButton>,
    )
    const btn = screen.getByRole('button', { name: 'Atualizar' })
    expect(btn).toBeDisabled()
    expect(btn).toHaveAttribute('aria-busy', 'true')
    expect(screen.queryByTestId('icone')).not.toBeInTheDocument()
    await user.click(btn)
    expect(onClick).not.toHaveBeenCalled()
  })
})

describe('Input', () => {
  it('aceita tamanho pequeno e letra de largura fixa', () => {
    render(<Input label="Chave" size="sm" mono />)
    const box = screen.getByLabelText('Chave').parentElement
    expect(box).toHaveClass('bz-input--sm', 'bz-input--mono')
  })
})

describe('Botões dentro de formulário', () => {
  it('Segmented e NavTabs não enviam o formulário', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault())
    render(
      <form onSubmit={onSubmit}>
        <Segmented items={[{ id: 'a', label: 'Dia' }, { id: 'b', label: 'Mês' }]} value="a" onChange={() => {}} />
        <NavTabs items={[{ id: 'x', label: 'Início' }, { id: 'y', label: 'Contas' }]} value="x" onChange={() => {}} />
      </form>,
    )
    await user.click(screen.getByRole('button', { name: 'Mês' }))
    await user.click(screen.getByRole('tab', { name: 'Contas' }))
    expect(onSubmit).not.toHaveBeenCalled()
  })
})

describe('Ring', () => {
  it('dois anéis não repetem o id do degradê', () => {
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

describe('Tooltip e Popover', () => {
  it('Tooltip sem texto não abre', async () => {
    const user = userEvent.setup()
    render(
      <Tooltip label={undefined}>
        <button type="button">Alvo</button>
      </Tooltip>,
    )
    await user.hover(screen.getByRole('button', { name: 'Alvo' }))
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })

  it('Tooltip com texto continua abrindo', async () => {
    const user = userEvent.setup()
    render(
      <Tooltip label="Atualizar">
        <button type="button">Alvo</button>
      </Tooltip>,
    )
    await user.hover(screen.getByRole('button', { name: 'Alvo' }))
    expect(screen.getByRole('tooltip')).toHaveTextContent('Atualizar')
  })

  it('o clique no gatilho do Popover não chega em quem está em volta', async () => {
    const user = userEvent.setup()
    const onRow = vi.fn()
    render(
      <div onClick={onRow}>
        <Popover trigger={<button type="button">Custo</button>}>Detalhe</Popover>
      </div>,
    )
    await user.click(screen.getByRole('button', { name: 'Custo' }))
    expect(screen.getByText('Detalhe')).toBeInTheDocument()
    expect(onRow).not.toHaveBeenCalled()
  })

  it('o clique dentro do Popover também não chega em quem está em volta', async () => {
    const user = userEvent.setup()
    const onRow = vi.fn()
    const onInner = vi.fn()
    render(
      <div onClick={onRow}>
        <Popover trigger={<button type="button">Custo</button>}>
          <button type="button" onClick={onInner}>
            Ver detalhe
          </button>
        </Popover>
      </div>,
    )
    await user.click(screen.getByRole('button', { name: 'Custo' }))
    await user.click(screen.getByRole('button', { name: 'Ver detalhe' }))
    expect(onInner).toHaveBeenCalledTimes(1)
    expect(onRow).not.toHaveBeenCalled()
  })
})

describe('Breadcrumbs', () => {
  const items = [{ label: 'Clientes', href: '/clientes' }, { label: 'Acme' }]

  it('com onNavigate o clique chama o roteador e não segue o link', async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()
    render(<Breadcrumbs items={items} onNavigate={onNavigate} />)
    const link = screen.getByRole('link', { name: 'Clientes' })
    expect(link).toHaveAttribute('href', '/clientes')
    await user.click(link)
    expect(onNavigate).toHaveBeenCalledWith('/clientes')
  })

  it('PageHeader repassa o onNavigate', async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()
    render(<PageHeader title="Acme" crumbs={items} onNavigate={onNavigate} />)
    await user.click(screen.getByRole('link', { name: 'Clientes' }))
    expect(onNavigate).toHaveBeenCalledWith('/clientes')
  })
})
