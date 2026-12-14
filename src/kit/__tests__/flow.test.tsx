import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { FlowDiagram, type FlowLink, type FlowNode } from '..'
import { curveAt, dotCount, flowLayout, laneShifts, linkCurve } from '../flowLayout'

// O jsdom não desenha em canvas, então o desenho é trocado por um que só guarda o que recebeu.
const drawing = vi.hoisted(() => ({ updates: [] as { nodes: { id: string }[]; width: number; height: number; clickable: boolean }[], focus: [] as (string | null)[], click: (_id: string) => {}, destroyed: 0 }))
vi.mock('../flowDraw', () => ({
  createFlow: (_el: HTMLElement, on: { click: (id: string) => void }) => {
    drawing.click = on.click
    return { update: (input: (typeof drawing.updates)[number]) => drawing.updates.push(input), setFocus: (id: string | null) => drawing.focus.push(id), destroy: () => drawing.destroyed++ }
  },
}))

beforeEach(() => {
  drawing.updates.length = 0
  drawing.focus.length = 0
  drawing.destroyed = 0
})

const NODES: FlowNode[] = [
  { id: 'a', column: 0, title: 'Site', text: 'Produção', value: '12/s' },
  { id: 'b', column: 0, title: 'Aplicativo' },
  { id: 'hub', column: 1, kind: 'hub', title: 'Controle' },
  { id: 'out', column: 2, kind: 'meter', title: 'Envio', meter: { value: 10, max: 100 } },
]
const LINKS: FlowLink[] = [
  { from: 'a', to: 'hub', rate: 12 },
  { from: 'b', to: 'hub', rate: 3 },
  { from: 'hub', to: 'out', label: 'Lote' },
  { from: 'hub', to: 'out', label: 'Urgente', tone: 'coral' },
]

describe('Layout do fluxo', () => {
  it('põe as colunas da esquerda para a direita, a primeira e a última nas bordas', () => {
    const { boxes, zoom } = flowLayout(NODES, 900, 400)
    const at = (id: string) => boxes.find((b) => b.id === id)!
    expect(zoom).toBe(1)
    expect(at('a').x).toBe(16)
    expect(at('a').x).toBe(at('b').x)
    expect(at('hub').x).toBeGreaterThan(at('a').x + at('a').w)
    expect(at('out').x + at('out').w).toBeCloseTo(900 - 16)
    // cada coluna fica no meio da altura
    expect(at('hub').cy).toBeCloseTo(200)
    expect((at('a').cy + at('b').cy) / 2).toBeCloseTo(200)
  })

  it('a ordem das colunas vem do número, não da ordem da lista', () => {
    const { boxes } = flowLayout([{ id: 'fim', column: 9, title: 'Fim' }, { id: 'ini', column: 2, title: 'Início' }], 800, 300)
    expect(boxes.find((b) => b.id === 'ini')!.x).toBeLessThan(boxes.find((b) => b.id === 'fim')!.x)
  })

  it('encolhe os cartões quando a coluna não cabe na altura, mas não passa da metade', () => {
    const many = (n: number, kind?: 'queue') => Array.from({ length: n }, (_, i) => ({ id: `n${i}`, column: 0, title: `Nó ${i}`, kind }))
    expect(flowLayout(many(3), 600, 400).boxes[0].scale).toBe(1)
    const tight = flowLayout(many(5), 600, 300).boxes
    expect(tight[0].scale).toBeLessThan(1)
    expect(tight[0].scale).toBeGreaterThan(0.7)
    const last = tight[tight.length - 1]
    expect(last.cy + (last.h * last.scale) / 2).toBeLessThanOrEqual(300 - 16 + 0.01)
    // uma coluna que não é só de cartões não vira grade, e encolhe até a metade
    expect(flowLayout(many(40, 'queue'), 600, 400).boxes[0].scale).toBe(0.5)
  })

  describe('grade', () => {
    const cards = (n: number, column = 0): FlowNode[] => Array.from({ length: n }, (_, i) => ({ id: `c${column}-${i}`, column, title: `Nó ${i}` }))
    const hub: FlowNode = { id: 'hub', column: 1, kind: 'hub', title: 'Controle' }
    const overlap = (a: { x: number; cy: number; w: number; h: number; scale: number }, b: typeof a) =>
      a.x < b.x + b.w * b.scale && b.x < a.x + a.w * a.scale && Math.abs(a.cy - b.cy) < ((a.h + b.h) * a.scale) / 2

    it('uma coluna com muitos cartões vira duas fileiras de cartões mais baixos', () => {
      const boxes = flowLayout([...cards(20), hub], 1100, 420).boxes.filter((b) => b.id !== 'hub')
      expect(new Set(boxes.map((b) => b.x)).size).toBe(2)
      expect(boxes.every((b) => b.scale === 1)).toBe(true)
      expect(boxes[0].h).toBeLessThan(54)
      expect(boxes[0].h).toBeGreaterThanOrEqual(22)
      // cabe na altura e ninguém fica em cima de ninguém
      for (const b of boxes) {
        expect(b.cy - b.h / 2).toBeGreaterThanOrEqual(16 - 0.01)
        expect(b.cy + b.h / 2).toBeLessThanOrEqual(420 - 16 + 0.01)
      }
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) expect(overlap(boxes[i], boxes[j])).toBe(false)
    })

    it('a fileira da frente fica do lado das ligações, e a de trás meia linha abaixo', () => {
      const boxes = flowLayout([...cards(12), hub], 1100, 420).boxes
      const [first, second, third] = boxes
      expect(first.level).toBe(1)
      expect(second.level).toBe(0)
      expect(first.x).toBeGreaterThan(second.x)
      // o meio do cartão de trás cai no vão entre dois da frente
      expect(second.cy).toBeCloseTo((first.cy + third.cy) / 2)
    })

    it('na última coluna a fileira da frente é a da esquerda', () => {
      const boxes = flowLayout([{ ...hub, column: 0 }, ...cards(12, 1)], 1100, 420).boxes.filter((b) => b.id !== 'hub')
      expect(boxes[0].level).toBe(1)
      expect(boxes[0].x).toBeLessThan(boxes[1].x)
    })

    it('poucos cartões, ou uma coluna com outro tipo de nó, ficam como antes', () => {
      expect(flowLayout([...cards(5), hub], 1100, 420).boxes.every((b) => b.level === undefined)).toBe(true)
      // com 6 já é grade, e com altura de sobra os cartões ficam do tamanho cheio
      const six = flowLayout([...cards(6), hub], 1100, 420).boxes.filter((b) => b.id !== 'hub')
      expect(new Set(six.map((b) => b.x)).size).toBe(2)
      expect(six.every((b) => b.h === 54 && b.scale === 1)).toBe(true)
      const mixed = flowLayout([...cards(12), { id: 'q', column: 0, kind: 'queue', title: 'Fila' }, hub], 1100, 420).boxes
      expect(mixed.every((b) => b.level === undefined)).toBe(true)
    })

    it('se nem os cartões mais baixos cabem, a grade inteira encolhe', () => {
      const boxes = flowLayout([...cards(60), hub], 1100, 420).boxes.filter((b) => b.id !== 'hub')
      expect(boxes[0].h).toBe(22)
      expect(boxes[0].scale).toBeLessThan(1)
      const last = boxes[boxes.length - 1]
      expect(last.cy + (last.h * last.scale) / 2).toBeLessThanOrEqual(420 - 16 + 0.01)
    })
  })

  it('o hub e o meter não encolhem', () => {
    const nodes: FlowNode[] = [...Array.from({ length: 9 }, (_, i) => ({ id: `n${i}`, column: 0, title: 'x' })), { id: 'hub', column: 0, kind: 'hub' as const, title: 'h' }]
    expect(flowLayout(nodes, 600, 300).boxes.find((b) => b.id === 'hub')!.scale).toBe(1)
  })

  it('com pouca largura as caixas ficam mais estreitas e depois o desenho inteiro encolhe', () => {
    const wide = flowLayout(NODES, 900, 400)
    const narrow = flowLayout(NODES, 640, 400)
    expect(narrow.zoom).toBe(1)
    expect(narrow.boxes[0].w).toBeLessThan(wide.boxes[0].w)
    const tiny = flowLayout(NODES, 300, 400)
    expect(tiny.zoom).toBeLessThan(1)
    const out = tiny.boxes.find((b) => b.id === 'out')!
    expect((out.x + out.w + 16) * tiny.zoom).toBeCloseTo(300)
  })

  it('ignora um id repetido e aguenta a lista vazia', () => {
    expect(flowLayout([NODES[0], NODES[0]], 600, 300).boxes).toHaveLength(1)
    expect(flowLayout([], 600, 300)).toEqual({ boxes: [], zoom: 1 })
  })

  it('ligações entre os mesmos nós viram faixas paralelas', () => {
    expect(laneShifts(LINKS)).toEqual([0, 0, -14, 14])
  })

  it('a ligação sai da borda de um nó e chega na borda do outro', () => {
    const { boxes } = flowLayout(NODES, 900, 400)
    const box = (id: string) => boxes.find((b) => b.id === id)!
    const spot = (id: string) => ({ x: box(id).x, cy: box(id).cy, scale: box(id).scale })
    const c = linkCurve(box('a'), spot('a'), box('hub'), spot('hub'), 0)
    expect(c.a).toEqual({ x: box('a').x + box('a').w, y: box('a').cy })
    expect(c.b.x).toBeCloseTo(box('hub').x)
    expect(curveAt(c, 0)).toEqual(c.a)
    expect(curveAt(c, 1)).toEqual(c.b)
    // de trás para a frente as bordas trocam
    const back = linkCurve(box('hub'), spot('hub'), box('a'), spot('a'), 0)
    expect(back.b.x).toBe(box('a').x + box('a').w)
  })

  it('mais pontos para uma taxa maior, nenhum na ligação parada', () => {
    expect(dotCount({ from: 'a', to: 'b', rate: 12 }, 12)).toBe(6)
    expect(dotCount({ from: 'a', to: 'b', rate: 1 }, 12)).toBe(1)
    expect(dotCount({ from: 'a', to: 'b', rate: 6 }, 12)).toBe(3)
    expect(dotCount({ from: 'a', to: 'b', rate: 12, held: true }, 12)).toBe(0)
    expect(dotCount({ from: 'a', to: 'b' }, 12)).toBe(0)
  })
})

describe('FlowDiagram', () => {
  it('manda os dados e o tamanho para o desenho', async () => {
    render(<FlowDiagram nodes={NODES} links={LINKS} height={300} />)
    await waitFor(() => expect(drawing.updates.length).toBeGreaterThan(0))
    const last = drawing.updates[drawing.updates.length - 1]
    expect(last.nodes.map((n) => n.id)).toEqual(['a', 'b', 'hub', 'out'])
    expect(last.width).toBe(600)
    expect(last.height).toBe(300)
    expect(last.clickable).toBe(false)
  })

  it('tem a lista dos nós e das ligações para o leitor de tela', () => {
    render(<FlowDiagram nodes={NODES} links={LINKS} aria-label="Envio" />)
    const list = screen.getByRole('list', { name: 'Envio' })
    expect(list).toHaveTextContent('Site, Produção, 12/s')
    expect(list).toHaveTextContent('Controle → Envio, Urgente')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('com onNodeClick os nós viram botões, e o clique no desenho chama o mesmo', async () => {
    const onNodeClick = vi.fn()
    render(<FlowDiagram nodes={NODES} links={LINKS} onNodeClick={onNodeClick} />)
    await waitFor(() => expect(drawing.updates.length).toBeGreaterThan(0))
    const button = screen.getByRole('button', { name: 'Aplicativo' })
    fireEvent.focus(button)
    expect(drawing.focus).toEqual(['b'])
    fireEvent.click(button)
    expect(onNodeClick).toHaveBeenLastCalledWith(NODES[1])
    drawing.click('hub')
    expect(onNodeClick).toHaveBeenLastCalledWith(NODES[2])
    fireEvent.blur(button)
    expect(drawing.focus).toEqual(['b', null])
  })

  it('um nó com clickable false não vira botão e não chama onNodeClick', async () => {
    const onNodeClick = vi.fn()
    const nodes = NODES.map((n) => (n.id === 'hub' ? { ...n, clickable: false } : n))
    render(<FlowDiagram nodes={nodes} links={LINKS} onNodeClick={onNodeClick} />)
    await waitFor(() => expect(drawing.updates.length).toBeGreaterThan(0))
    expect(screen.getAllByRole('button')).toHaveLength(nodes.length - 1)
    drawing.click('hub')
    expect(onNodeClick).not.toHaveBeenCalled()
    drawing.click('b')
    expect(onNodeClick).toHaveBeenCalledTimes(1)
  })

  it('não redesenha quando os dados são os mesmos em outra lista, e redesenha quando mudam', async () => {
    const { rerender } = render(<FlowDiagram nodes={NODES} links={LINKS} />)
    await waitFor(() => expect(drawing.updates.length).toBeGreaterThan(0))
    const before = drawing.updates.length
    rerender(<FlowDiagram nodes={[...NODES]} links={[...LINKS]} />)
    expect(drawing.updates.length).toBe(before)
    rerender(<FlowDiagram nodes={NODES.slice(1)} links={LINKS.slice(1)} />)
    expect(drawing.updates.length).toBe(before + 1)
  })

  it('desfaz o desenho ao sair da tela', async () => {
    const { unmount } = render(<FlowDiagram nodes={NODES} links={LINKS} />)
    await waitFor(() => expect(drawing.updates.length).toBeGreaterThan(0))
    unmount()
    expect(drawing.destroyed).toBe(1)
  })
})
