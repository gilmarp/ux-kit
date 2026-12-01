import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { AreaChart, BarChart, Donut, HeatGrid, SkylineChart } from '..'

const box = { left: 0, top: 0, right: 600, bottom: 220, width: 600, height: 220, x: 0, y: 0, toJSON: () => ({}) }
const svgOf = (container: HTMLElement) => {
  const svg = container.querySelector('svg')!
  svg.getBoundingClientRect = () => box as DOMRect
  return svg
}

describe('Gráficos', () => {
  it('AreaChart mostra na dica só as séries com nome', () => {
    const { container } = render(
      <AreaChart
        labels={['jan', 'fev', 'mar']}
        max={100}
        format={(v) => `${v}M`}
        series={[
          { id: 'a', name: 'Este ano', data: [10, 40, 80] },
          { id: 'b', data: [5, 20, 60], variant: 'dashed' },
        ]}
      />,
    )
    const svg = svgOf(container)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    fireEvent.pointerMove(svg, { clientX: 320 })
    const tip = screen.getByRole('status')
    expect(tip).toHaveTextContent('fev')
    expect(tip).toHaveTextContent('Este ano')
    expect(tip).toHaveTextContent('40M')
    expect(tip).not.toHaveTextContent('20M')
    fireEvent.pointerLeave(svg)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('AreaChart com muitos pontos desenha só os rótulos que cabem e mantém a dica', () => {
    const labels = Array.from({ length: 30 }, (_, i) => `Nov ${String(i + 1).padStart(2, '0')}`)
    const { container } = render(<AreaChart labels={labels} max={100} boldLabel={13} series={[{ id: 'a', name: 'CPU', data: labels.map((_, i) => i) }]} />)
    const svg = svgOf(container)
    const drawn = [...svg.querySelectorAll('text')].filter((t) => /^Nov /.test(t.textContent ?? ''))
    expect(drawn.length).toBeGreaterThan(2)
    expect(drawn.length).toBeLessThan(15)
    const texts = drawn.map((t) => t.textContent)
    expect(texts).toContain('Nov 01')
    expect(texts).toContain('Nov 30')
    expect(texts).toContain('Nov 14')
    expect(drawn[0]).toHaveAttribute('text-anchor', 'start')
    expect(drawn[drawn.length - 1]).toHaveAttribute('text-anchor', 'end')
    // os rótulos desenhados não ficam um em cima do outro
    const xs = drawn.map((t) => Number(t.getAttribute('x')))
    xs.slice(1).forEach((v, i) => expect(v - xs[i]).toBeGreaterThan(40))
    // a dica de um ponto sem rótulo no eixo continua com a data dele
    expect(texts).not.toContain('Nov 02')
    const w = Number(svg.getAttribute('width'))
    fireEvent.pointerMove(svg, { clientX: 44 + (w - 58) / 29 })
    expect(screen.getByRole('status')).toHaveTextContent('Nov 02')
  })

  it('AreaChart com poucos pontos desenha todos os rótulos no meio', () => {
    const { container } = render(<AreaChart labels={['jan', 'fev', 'mar']} max={100} series={[{ id: 'a', data: [1, 2, 3] }]} />)
    const drawn = [...container.querySelectorAll('svg text')].filter((t) => ['jan', 'fev', 'mar'].includes(t.textContent ?? ''))
    expect(drawn).toHaveLength(3)
    drawn.forEach((t) => expect(t).toHaveAttribute('text-anchor', 'middle'))
  })

  it('BarChart desenha uma barra por item e mostra a dica', () => {
    const data = [
      { label: 'Set', value: 44 },
      { label: 'Out', value: 52 },
      { label: 'Nov', value: 61 },
    ]
    const { container } = render(<BarChart data={data} format={(v) => `${v}k`} />)
    expect(container.querySelectorAll('rect.bz-chart__bar')).toHaveLength(3)
    fireEvent.pointerMove(svgOf(container), { clientX: 60 })
    expect(screen.getByRole('status')).toHaveTextContent('Set44k')
  })

  it('SkylineChart separa passado e previsão e mostra o esperado na dica', () => {
    const { container } = render(
      <SkylineChart
        now={2}
        nowLabel="AGORA"
        format={(v) => `${v} min`}
        data={[
          { value: 10, label: '08:00' },
          { value: 30, label: '08:30', expected: 50, live: true },
          { value: 12, label: '09:00' },
          { value: 8, label: '09:30' },
        ]}
      />,
    )
    expect(container.querySelectorAll('.bz-sky__box')).toHaveLength(2)
    expect(container.querySelectorAll('.bz-sky__ghost:not(.bz-sky__ghost--over)')).toHaveLength(2)
    expect(screen.getByText('AGORA')).toBeInTheDocument()
    const slot = (600 - 8 - 10) / 4.9
    fireEvent.pointerMove(svgOf(container), { clientX: 8 + slot * 1.4 })
    const tip = screen.getByRole('status')
    expect(tip).toHaveTextContent('08:30')
    expect(tip).toHaveTextContent('30 min')
    expect(tip).toHaveTextContent('Esperado50 min')
  })

  it('Donut e HeatGrid desenham os dados', () => {
    const { container } = render(
      <>
        <Donut label="Total" value="100" slices={[{ label: 'A', value: 60, color: 'red' }, { label: 'B', value: 40, color: 'blue' }]} />
        <HeatGrid cols={[{ top: 'sáb', bottom: '28' }, { top: 'dom', bottom: '29' }]} rows={[{ label: 'Pousada', values: [100, 72] }]} />
      </>,
    )
    expect(screen.getByText('Cheio')).toBeInTheDocument()
    expect(screen.getByText('72')).toBeInTheDocument()
    expect(container.querySelectorAll('.bz-donut circle').length).toBeGreaterThanOrEqual(2)
  })
})
