import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { FlowDiagram3D, type FlowLink, type FlowNode } from '..'

// O jsdom não tem WebGL, então o desenho é trocado por um que só guarda o que recebeu.
type Update = { nodes: { id: string }[]; width: number; height: number; clickable: boolean; sway: boolean; tilt: number }
const drawing = vi.hoisted(() => ({
  updates: [] as Update[],
  focus: [] as (string | null)[],
  detail: [] as [string | null, number][],
  click: (_id: string) => {},
  away: () => {},
  destroyed: 0,
}))
vi.mock('../flowDraw3d', () => ({
  createFlow3D: (_el: HTMLElement, on: { click: (id: string) => void; away: () => void }) => {
    drawing.click = on.click
    drawing.away = on.away
    return {
      update: (input: Update) => drawing.updates.push(input),
      setFocus: (id: string | null) => drawing.focus.push(id),
      setDetail: (id: string | null, inset: number) => drawing.detail.push([id, inset]),
      destroy: () => drawing.destroyed++,
    }
  },
}))

beforeEach(() => {
  drawing.updates.length = 0
  drawing.focus.length = 0
  drawing.detail.length = 0
  drawing.destroyed = 0
})

const NODES: FlowNode[] = [
  { id: 'a', column: 0, title: 'Site', text: 'Produção', value: '12/s' },
  { id: 'b', column: 0, title: 'Aplicativo' },
  { id: 'hub', column: 1, kind: 'hub', title: 'Controle' },
]
const LINKS: FlowLink[] = [
  { from: 'a', to: 'hub', rate: 12 },
  { from: 'b', to: 'hub', rate: 3, label: 'Lote' },
]
const ready = () => waitFor(() => expect(drawing.updates.length).toBeGreaterThan(0))
const lastDetail = () => drawing.detail[drawing.detail.length - 1]

describe('FlowDiagram3D', () => {
  it('manda os dados, o tamanho e a câmera para o desenho', async () => {
    render(<FlowDiagram3D nodes={NODES} links={LINKS} height={300} tilt={45} sway={false} />)
    await ready()
    const last = drawing.updates[drawing.updates.length - 1]
    expect(last.nodes.map((n) => n.id)).toEqual(['a', 'b', 'hub'])
    expect(last.width).toBe(600)
    expect(last.height).toBe(300)
    expect(last.clickable).toBe(false)
    expect(last.sway).toBe(false)
    expect(last.tilt).toBeCloseTo(Math.PI / 4)
  })

  it('tem a lista dos nós e das ligações para o leitor de tela', () => {
    render(<FlowDiagram3D nodes={NODES} links={LINKS} aria-label="Envio" />)
    const list = screen.getByRole('list', { name: 'Envio' })
    expect(list).toHaveTextContent('Site, Produção, 12/s')
    expect(list).toHaveTextContent('Aplicativo → Controle, Lote')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('com onNodeClick os nós viram botões, e o clique no desenho chama o mesmo', async () => {
    const onNodeClick = vi.fn()
    render(<FlowDiagram3D nodes={NODES} links={LINKS} onNodeClick={onNodeClick} />)
    await ready()
    const button = screen.getByRole('button', { name: 'Aplicativo' })
    fireEvent.focus(button)
    expect(drawing.focus).toEqual(['b'])
    fireEvent.click(button)
    expect(onNodeClick).toHaveBeenLastCalledWith(NODES[1])
    act(() => drawing.click('hub'))
    expect(onNodeClick).toHaveBeenLastCalledWith(NODES[2])
    // sem renderDetail não tem painel
    expect(screen.queryByRole('complementary')).toBeNull()
  })

  it('com renderDetail o clique abre o painel e leva a câmera para o nó', async () => {
    render(<FlowDiagram3D nodes={NODES} links={LINKS} renderDetail={(n) => <p>Detalhes de {n.title}</p>} />)
    await ready()
    expect(drawing.updates[drawing.updates.length - 1].clickable).toBe(true)
    act(() => drawing.click('a'))
    expect(screen.getByRole('complementary', { name: 'Site' })).toHaveTextContent('Detalhes de Site')
    // o teste tem 600px de largura, então o painel fica embaixo e não tira espaço do lado
    await waitFor(() => expect(lastDetail()).toEqual(['a', 0]))
    // outro nó troca o conteúdo sem fechar
    act(() => drawing.click('hub'))
    expect(screen.getByRole('complementary', { name: 'Controle' })).toHaveTextContent('Detalhes de Controle')
    await waitFor(() => expect(lastDetail()).toEqual(['hub', 0]))
  })

  it('um nó com clickable false não abre o painel, e clicar nele fecha o que está aberto', async () => {
    const onNodeClick = vi.fn()
    const nodes = NODES.map((n) => (n.id === 'hub' ? { ...n, clickable: false } : n))
    render(<FlowDiagram3D nodes={nodes} links={LINKS} onNodeClick={onNodeClick} renderDetail={(n) => <p>{n.title}</p>} />)
    await ready()
    expect(screen.getAllByRole('button', { hidden: true }).filter((b) => b.closest('.bz-flow__list'))).toHaveLength(nodes.length - 1)
    act(() => drawing.click('hub'))
    expect(onNodeClick).not.toHaveBeenCalled()
    expect(screen.queryByRole('complementary')).toBeNull()
    act(() => drawing.click('a'))
    expect(screen.getByRole('complementary', { name: 'Site' })).toBeInTheDocument()
    act(() => drawing.click('hub'))
    await waitFor(() => expect(lastDetail()).toEqual([null, 0]))
    expect(onNodeClick).toHaveBeenCalledTimes(1)
  })

  it('detailWidth muda a largura do painel, sem passar de 60% do diagrama', async () => {
    const detail = (n: FlowNode) => <p>{n.title}</p>
    const { rerender } = render(<FlowDiagram3D nodes={NODES} links={LINKS} renderDetail={detail} />)
    await ready()
    act(() => drawing.click('a'))
    const panel = screen.getByRole('complementary', { name: 'Site' })
    expect(panel.style.getPropertyValue('--bz-flow3d-panel')).toBe('296px')
    rerender(<FlowDiagram3D nodes={NODES} links={LINKS} renderDetail={detail} detailWidth={340} />)
    expect(panel.style.getPropertyValue('--bz-flow3d-panel')).toBe('340px')
    // o teste tem 600px de largura
    rerender(<FlowDiagram3D nodes={NODES} links={LINKS} renderDetail={detail} detailWidth={520} />)
    expect(panel.style.getPropertyValue('--bz-flow3d-panel')).toBe('360px')
  })

  it('o painel fecha no botão, com Esc, clicando fora e clicando de novo no nó', async () => {
    render(<FlowDiagram3D nodes={NODES} links={LINKS} renderDetail={(n) => <p>{n.title}</p>} />)
    await ready()
    const closed = () => waitFor(() => expect(lastDetail()).toEqual([null, 0]))
    const open = async () => {
      act(() => drawing.click('a'))
      await waitFor(() => expect(lastDetail()).toEqual(['a', 0]))
    }
    await open()
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    await closed()
    await open()
    fireEvent.keyDown(document, { key: 'Escape' })
    await closed()
    await open()
    act(() => drawing.away())
    await closed()
    await open()
    act(() => drawing.click('a'))
    await closed()
  })

  it('o painel fecha quando o nó aberto sai dos dados', async () => {
    const view = render(<FlowDiagram3D nodes={NODES} links={LINKS} renderDetail={(n) => <p>{n.title}</p>} />)
    await ready()
    act(() => drawing.click('b'))
    await waitFor(() => expect(lastDetail()).toEqual(['b', 0]))
    view.rerender(<FlowDiagram3D nodes={NODES.filter((n) => n.id !== 'b')} links={[LINKS[0]]} renderDetail={(n) => <p>{n.title}</p>} />)
    await waitFor(() => expect(lastDetail()).toEqual([null, 0]))
  })

  it('desmonta o desenho junto', async () => {
    const view = render(<FlowDiagram3D nodes={NODES} links={LINKS} />)
    await ready()
    view.unmount()
    expect(drawing.destroyed).toBe(1)
  })
})
