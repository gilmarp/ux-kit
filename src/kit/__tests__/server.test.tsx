// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import * as kit from '..'

// O kit precisa renderizar no servidor (Next e outros) sem tocar em document ou window.
describe('Renderização no servidor', () => {
  it('não existe document neste teste', () => {
    expect(typeof document).toBe('undefined')
  })

  it('renderiza os componentes sem quebrar', () => {
    const html = renderToString(
      <kit.ToastProvider>
        <kit.ConfirmProvider>
          <kit.Card title="Teste">
            <kit.Button variant="primary">Ok</kit.Button>
            <kit.Input label="Nome" />
            <kit.Select label="Base" options={[{ value: 'a', label: 'A' }]} value={null} onChange={() => {}} searchable />
            <kit.Combobox label="Pessoa" options={[{ value: 'a', label: 'A' }]} value={null} onChange={() => {}} />
            <kit.DatePicker label="Data" value={null} onChange={() => {}} />
            <kit.DateRangePicker label="Período" value={{ from: null, to: null }} onChange={() => {}} />
            <kit.TimePicker label="Hora" value={null} onChange={() => {}} />
            <kit.Modal open onClose={() => {}} title="Janela" />
            <kit.Drawer open onClose={() => {}} title="Gaveta" />
            <kit.CommandPalette open onClose={() => {}} commands={[]} />
            <kit.Menu trigger={<button>Ações</button>} items={[]} />
            <kit.Tooltip label="Dica">
              <button>Alvo</button>
            </kit.Tooltip>
            <kit.StickyBar show lead="Resumo" />
            <kit.StickyBarExtra>extra</kit.StickyBarExtra>
            <kit.ScrollHint target={{ current: null }} label="Mais embaixo" icon="v" />
            <kit.ThemePicker />
            <kit.ModeSwitch />
            <kit.AreaChart labels={['a', 'b']} max={10} series={[{ id: 's', data: [1, 2] }]} />
            <kit.SkylineChart now={1} data={[{ value: 1 }, { value: 2 }]} />
            <kit.Globe points={[]} routes={[]} />
            <kit.TimeZoneMap value="America/Toronto" markers={[{ id: 'a', zone: 'America/Toronto', label: 'A' }]} />
            <kit.AppShell groups={[{ items: [{ id: 'a', label: 'A' }] }]} value="a" onChange={() => {}}>
              conteúdo
            </kit.AppShell>
          </kit.Card>
        </kit.ConfirmProvider>
      </kit.ToastProvider>,
    )
    expect(html).toContain('bz-card')
    expect(html).toContain('bz-shell')
  })
})
