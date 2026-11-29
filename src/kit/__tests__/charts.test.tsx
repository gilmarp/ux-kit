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
