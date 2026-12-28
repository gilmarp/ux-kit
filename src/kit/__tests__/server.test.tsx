// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import * as kit from '..'

// The kit has to render on the server (Next and others) without touching document or window.
describe('Server rendering', () => {
  it('there is no document in this test', () => {
    expect(typeof document).toBe('undefined')
  })

  it('renders the components without breaking', () => {
    const html = renderToString(
      <kit.ToastProvider>
        <kit.ConfirmProvider>
          <kit.Card title="Test">
            <kit.Button variant="primary">Ok</kit.Button>
            <kit.Input label="Name" />
            <kit.Select label="Base" options={[{ value: 'a', label: 'A' }]} value={null} onChange={() => {}} searchable />
            <kit.Combobox label="Person" options={[{ value: 'a', label: 'A' }]} value={null} onChange={() => {}} />
            <kit.DatePicker label="Date" value={null} onChange={() => {}} />
            <kit.DateRangePicker label="Period" value={{ from: null, to: null }} onChange={() => {}} />
            <kit.TimePicker label="Hour" value={null} onChange={() => {}} />
            <kit.Modal open onClose={() => {}} title="Window" />
            <kit.Drawer open onClose={() => {}} title="Drawer" />
            <kit.CommandPalette open onClose={() => {}} commands={[]} />
            <kit.Menu trigger={<button>Actions</button>} items={[]} />
            <kit.Tooltip label="Tip">
              <button>Target</button>
            </kit.Tooltip>
            <kit.StickyBar show lead="Summary" />
            <kit.StickyBarExtra>extra</kit.StickyBarExtra>
            <kit.ScrollHint target={{ current: null }} label="More below" icon="v" />
            <kit.ThemePicker />
            <kit.ModeSwitch />
            <kit.AreaChart labels={['a', 'b']} max={10} series={[{ id: 's', data: [1, 2] }]} />
            <kit.SkylineChart now={1} data={[{ value: 1 }, { value: 2 }]} />
            <kit.Globe points={[]} routes={[]} />
            <kit.LiveScene load={async () => () => ({ update() {}, stop() {} })} state={1} label="Scene" />
            <kit.TimeZoneMap value="America/Toronto" markers={[{ id: 'a', zone: 'America/Toronto', label: 'A' }]} />
            <kit.AppShell groups={[{ items: [{ id: 'a', label: 'A' }] }]} value="a" onChange={() => {}}>
              content
            </kit.AppShell>
          </kit.Card>
        </kit.ConfirmProvider>
      </kit.ToastProvider>,
    )
    expect(html).toContain('bz-card')
    expect(html).toContain('bz-shell')
  })
})
