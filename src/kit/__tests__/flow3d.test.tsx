import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { FlowDiagram3D, type FlowLink, type FlowNode } from '..'

// jsdom has no WebGL, so the drawing is replaced by one that only keeps what it got.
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
  { id: 'a', column: 0, title: 'Site', text: 'Production', value: '12/s' },
  { id: 'b', column: 0, title: 'App' },
  { id: 'hub', column: 1, kind: 'hub', title: 'Control' },
]
const LINKS: FlowLink[] = [
  { from: 'a', to: 'hub', rate: 12 },
  { from: 'b', to: 'hub', rate: 3, label: 'Batch' },
]
const ready = () => waitFor(() => expect(drawing.updates.length).toBeGreaterThan(0))
const lastDetail = () => drawing.detail[drawing.detail.length - 1]

describe('FlowDiagram3D', () => {
  it('sends the data, the size and the camera to the drawing', async () => {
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

  it('has the list of nodes and links for the screen reader', () => {
    render(<FlowDiagram3D nodes={NODES} links={LINKS} aria-label="Delivery" />)
    const list = screen.getByRole('list', { name: 'Delivery' })
    expect(list).toHaveTextContent('Site, Production, 12/s')
    expect(list).toHaveTextContent('App → Control, Batch')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('with onNodeClick the nodes become buttons, and a click on the drawing calls the same function', async () => {
    const onNodeClick = vi.fn()
    render(<FlowDiagram3D nodes={NODES} links={LINKS} onNodeClick={onNodeClick} />)
    await ready()
    const button = screen.getByRole('button', { name: 'App' })
    fireEvent.focus(button)
    expect(drawing.focus).toEqual(['b'])
    fireEvent.click(button)
    expect(onNodeClick).toHaveBeenLastCalledWith(NODES[1])
    act(() => drawing.click('hub'))
    expect(onNodeClick).toHaveBeenLastCalledWith(NODES[2])
    // without renderDetail there is no panel
    expect(screen.queryByRole('complementary')).toBeNull()
  })

  it('with renderDetail the click opens the panel and takes the camera to the node', async () => {
    render(<FlowDiagram3D nodes={NODES} links={LINKS} renderDetail={(n) => <p>Details of {n.title}</p>} />)
    await ready()
    expect(drawing.updates[drawing.updates.length - 1].clickable).toBe(true)
    act(() => drawing.click('a'))
    expect(screen.getByRole('complementary', { name: 'Site' })).toHaveTextContent('Details of Site')
    // the test is 600px wide, so the panel is at the bottom and takes no space from the side
    await waitFor(() => expect(lastDetail()).toEqual(['a', 0]))
    // another node changes the content without closing
    act(() => drawing.click('hub'))
    expect(screen.getByRole('complementary', { name: 'Control' })).toHaveTextContent('Details of Control')
    await waitFor(() => expect(lastDetail()).toEqual(['hub', 0]))
  })

  it('a node with clickable false does not open the panel, and a click on it closes the open one', async () => {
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

  it('detailWidth changes the panel width, up to 60% of the diagram', async () => {
    const detail = (n: FlowNode) => <p>{n.title}</p>
    const { rerender } = render(<FlowDiagram3D nodes={NODES} links={LINKS} renderDetail={detail} />)
    await ready()
    act(() => drawing.click('a'))
    const panel = screen.getByRole('complementary', { name: 'Site' })
    expect(panel.style.getPropertyValue('--bz-flow3d-panel')).toBe('296px')
    rerender(<FlowDiagram3D nodes={NODES} links={LINKS} renderDetail={detail} detailWidth={340} />)
    expect(panel.style.getPropertyValue('--bz-flow3d-panel')).toBe('340px')
    // the test is 600px wide
    rerender(<FlowDiagram3D nodes={NODES} links={LINKS} renderDetail={detail} detailWidth={520} />)
    expect(panel.style.getPropertyValue('--bz-flow3d-panel')).toBe('360px')
  })

  it('the panel closes with the button, with Esc, with a click outside and with another click on the node', async () => {
    render(<FlowDiagram3D nodes={NODES} links={LINKS} renderDetail={(n) => <p>{n.title}</p>} />)
    await ready()
    const closed = () => waitFor(() => expect(lastDetail()).toEqual([null, 0]))
    const open = async () => {
      act(() => drawing.click('a'))
      await waitFor(() => expect(lastDetail()).toEqual(['a', 0]))
    }
    await open()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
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

  it('the panel closes when the open node leaves the data', async () => {
    const view = render(<FlowDiagram3D nodes={NODES} links={LINKS} renderDetail={(n) => <p>{n.title}</p>} />)
    await ready()
    act(() => drawing.click('b'))
    await waitFor(() => expect(lastDetail()).toEqual(['b', 0]))
    view.rerender(<FlowDiagram3D nodes={NODES.filter((n) => n.id !== 'b')} links={[LINKS[0]]} renderDetail={(n) => <p>{n.title}</p>} />)
    await waitFor(() => expect(lastDetail()).toEqual([null, 0]))
  })

  it('removes the drawing on unmount', async () => {
    const view = render(<FlowDiagram3D nodes={NODES} links={LINKS} />)
    await ready()
    view.unmount()
    expect(drawing.destroyed).toBe(1)
  })
})
