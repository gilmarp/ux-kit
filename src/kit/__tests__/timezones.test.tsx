import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { TimeZoneMap, TimeZonePicker, zoneAt, zoneCoords } from '..'
import { bandsOf, dotsFor, loadZones, offsetLabel, offsetOf, zoneCity, zoneIndex, zoneOffsets } from '../timezones'

const JULY = new Date(Date.UTC(2026, 6, 15, 12))
const DECEMBER = new Date(Date.UTC(2026, 11, 15, 12))

// jsdom does not draw in canvas; the map works without drawing.
beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
})

// In the test the map is 600 x 300 and starts at the corner of the screen.
const spot = (lat: number, lon: number) => ({ clientX: ((lon + 180) / 360) * 600, clientY: ((84 - lat) / 144) * 300 })

async function ready() {
  await waitFor(() => expect(screen.getAllByRole('option').length).toBeGreaterThan(30))
  return screen.getByRole('listbox')
}

describe('Time zone data', () => {
  it('finds the city of a time zone, also by the alias', async () => {
    expect(await zoneCoords('America/Toronto')).toEqual({ lat: 43.7, lon: -79.4 })
    expect(await zoneCoords('Asia/Calcutta')).toEqual(await zoneCoords('Asia/Kolkata'))
    expect(await zoneCoords('america/sao_paulo')).toBeDefined()
    expect(await zoneCoords('Etc/GMT+5')).toBeUndefined()
    expect(await zoneCoords('Not/Real')).toBeUndefined()
  })

  it('each grid cell knows the time zone of the place', async () => {
    const d = await loadZones()
    const at = (lat: number, lon: number) => d.names[d.zone[Math.floor(d.top - lat) * d.cols + Math.floor(lon + 180)]]
    expect(at(43.7, -79.4)).toBe('America/Toronto')
    expect(at(27.7, 85.3)).toBe('Asia/Kathmandu')
    expect(at(-23.5, -46.6)).toBe('America/Sao_Paulo')
    expect(at(21.3, -157.9)).toBe('Pacific/Honolulu')
    expect(at(30, -40)).toBe('Etc/GMT+3')
  })

  it('the offset follows daylight saving time', () => {
    expect(offsetOf('America/Toronto', JULY)).toBe(-240)
    expect(offsetOf('America/Toronto', DECEMBER)).toBe(-300)
    expect(offsetOf('Asia/Kathmandu', JULY)).toBe(345)
    expect(offsetOf('Asia/Kolkata', JULY)).toBe(330)
    expect(offsetOf('Etc/GMT+5', JULY)).toBe(-300)
    expect(offsetOf('UTC', JULY)).toBe(0)
    expect(offsetOf('Not/Real', JULY)).toBeUndefined()
  })

  it('no band goes away when the dots are further apart', async () => {
    const d = await loadZones()
    for (const when of [JULY, DECEMBER]) {
      const off = zoneOffsets(d, when)
      const all = new Set(Array.from(d.zone, (z) => off[z]))
      expect(all.has(345)).toBe(true)
      for (const step of [1, 2, 3, 4, 6]) {
        const seen = new Set(Array.from(dotsFor(d, step).zone, (z) => off[z]))
        expect([...all].filter((o) => !seen.has(o))).toEqual([])
      }
    }
  })

  it('the keyboard band prefers the value and then the big cities', async () => {
    const d = await loadZones()
    const off = zoneOffsets(d, JULY)
    const name = (bands: ReturnType<typeof bandsOf>, o: number) => d.names[bands.find((b) => b.offset === o)!.zone]
    expect(name(bandsOf(d, off, []), -240)).toBe('America/New_York')
    expect(name(bandsOf(d, off, [zoneIndex(d, 'America/Toronto')]), -240)).toBe('America/Toronto')
    expect(name(bandsOf(d, off, []), 345)).toBe('Asia/Kathmandu')
  })

  it('writes the band label and the city name', () => {
    expect(offsetLabel(-300)).toBe('UTC−05:00')
    expect(offsetLabel(330)).toBe('UTC+05:30')
    expect(offsetLabel(0)).toBe('UTC+00:00')
    expect(zoneCity('America/Argentina/Buenos_Aires')).toBe('Buenos Aires')
    expect(zoneCity('Etc/GMT+5')).toBeUndefined()
  })
})

describe('TimeZoneMap', () => {
  it('marks the band of the value', async () => {
    render(<TimeZoneMap value="America/Toronto" now={JULY} />)
    await ready()
    expect(screen.getByRole('listbox', { name: 'Time zone map' })).toBeInTheDocument()
    expect(screen.getByRole('option', { selected: true })).toHaveTextContent('UTC−04:00')
  })

  it('moves between bands with the arrow keys and picks with Enter', async () => {
    const onChange = vi.fn()
    render(<TimeZoneMap value="America/Toronto" onChange={onChange} now={JULY} />)
    const map = await ready()
    const current = () => document.getElementById(map.getAttribute('aria-activedescendant') ?? '')
    act(() => map.focus())
    // the first arrow key shows the band of the value
    fireEvent.keyDown(map, { key: 'ArrowRight' })
    expect(current()).toHaveTextContent('UTC−04:00')
    fireEvent.keyDown(map, { key: 'Enter' })
    expect(onChange).toHaveBeenLastCalledWith('America/Toronto')
    fireEvent.keyDown(map, { key: 'ArrowRight' })
    expect(current()).toHaveTextContent('UTC−03:00')
    fireEvent.keyDown(map, { key: 'Enter' })
    expect(onChange).toHaveBeenLastCalledWith('America/Sao_Paulo')
    fireEvent.keyDown(map, { key: 'ArrowLeft' })
    fireEvent.keyDown(map, { key: 'ArrowLeft' })
    expect(current()).toHaveTextContent('UTC−05:00')
  })

  it('a click on a dot picks the time zone of the place', async () => {
    const onChange = vi.fn()
    render(<TimeZoneMap onChange={onChange} now={JULY} />)
    const map = await ready()
    fireEvent.click(map, spot(43.7, -79.4))
    expect(onChange).toHaveBeenLastCalledWith('America/Toronto')
    fireEvent.click(map, spot(28.5, 82.5))
    expect(onChange).toHaveBeenLastCalledWith('Asia/Kathmandu')
    fireEvent.click(map, spot(30, -40))
    expect(onChange).toHaveBeenLastCalledWith('Etc/GMT+3')
  })

  it('joins the markers of the same time zone in one pin', async () => {
    const onMarkerClick = vi.fn()
    const a = { id: 'a', zone: 'America/Toronto', label: 'Acme' }
    const b = { id: 'b', zone: 'America/Montreal', label: 'Globex' }
    render(<TimeZoneMap markers={[a, b]} onMarkerClick={onMarkerClick} now={JULY} />)
    const map = await ready()
    fireEvent.click(map, spot(43.7, -79.4))
    expect(onMarkerClick).toHaveBeenCalledWith(a, [a, b])
  })

  it('the tooltip shows the offset, the time, the city and the markers of the band', async () => {
    const markers = [
      { id: 'a', zone: 'America/New_York', label: 'Acme' },
      { id: 'b', zone: 'Europe/Paris', label: 'Globex' },
    ]
    render(<TimeZoneMap markers={markers} now={JULY} />)
    const map = await ready()
    fireEvent.pointerMove(map, spot(-10, -60))
    const tip = screen.getByRole('status')
    expect(tip).toHaveTextContent('UTC−04:00')
    expect(tip).toHaveTextContent('08:00')
    expect(tip).toHaveTextContent('Acme')
    expect(tip).not.toHaveTextContent('Globex')
    fireEvent.pointerLeave(map)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('takes your own tooltip', async () => {
    render(<TimeZoneMap now={JULY} renderTip={(band, _m, zone) => `${band.label} ${band.offsetMinutes} ${zone}`} />)
    const map = await ready()
    fireEvent.pointerMove(map, spot(28.5, 82.5))
    expect(screen.getByRole('status')).toHaveTextContent('UTC+05:45 345 Asia/Kathmandu')
  })
})

describe('Places with latitude and longitude', () => {
  it('zoneAt finds the time zone of a place', async () => {
    expect(await zoneAt(-25.43, -49.27)).toBe('America/Sao_Paulo')
    expect(await zoneAt(-3.1, -60.02)).toBe('America/Manaus')
    expect(await zoneAt(38.72, -9.14)).toBe('Europe/Lisbon')
    expect(await zoneAt(30, -40)).toBe('Etc/GMT+3')
  })

  it('the pin is at the place, and the click returns the marker with the time zone found', async () => {
    const onMarkerClick = vi.fn()
    const curitiba = { id: 'cwb', label: 'Curitiba', lat: -25.43, lon: -49.27 }
    render(<TimeZoneMap markers={[curitiba]} onMarkerClick={onMarkerClick} now={JULY} />)
    const map = await ready()
    // another point of the same time zone (Salvador) has no pin, it is in Curitiba
    fireEvent.click(map, spot(-12.97, -38.5))
    expect(onMarkerClick).not.toHaveBeenCalled()
    fireEvent.click(map, spot(-25.43, -49.27))
    const placed = { ...curitiba, zone: 'America/Sao_Paulo' }
    expect(onMarkerClick).toHaveBeenCalledWith(placed, [placed])
  })

  it('without onMarkerClick, a click on the pin picks the time zone of the place', async () => {
    const onChange = vi.fn()
    render(<TimeZoneMap onChange={onChange} markers={[{ id: 'mao', label: 'Manaus', lat: -3.1, lon: -60.02 }]} now={JULY} />)
    fireEvent.click(await ready(), spot(-3.1, -60.02))
    expect(onChange).toHaveBeenLastCalledWith('America/Manaus')
  })

  it('two places of the same time zone, far from each other, get separate pins', async () => {
    const onMarkerClick = vi.fn()
    const sul = { id: 'poa', label: 'Porto Alegre', lat: -30.03, lon: -51.23 }
    const norte = { id: 'for', label: 'Brasília', lat: -15.78, lon: -47.93 }
    render(<TimeZoneMap markers={[sul, norte]} onMarkerClick={onMarkerClick} now={JULY} />)
    fireEvent.click(await ready(), spot(-30.03, -51.23))
    expect(onMarkerClick.mock.calls[0][1]).toHaveLength(1)
    expect(onMarkerClick.mock.calls[0][0].id).toBe('poa')
  })

  it('with the time zone and the place, the given time zone is used', async () => {
    const onMarkerClick = vi.fn()
    render(<TimeZoneMap markers={[{ id: 'x', label: 'Server', zone: 'UTC', lat: -25.43, lon: -49.27 }]} onMarkerClick={onMarkerClick} now={JULY} />)
    fireEvent.click(await ready(), spot(-25.43, -49.27))
    expect(onMarkerClick.mock.calls[0][0].zone).toBe('UTC')
  })
})

describe('TimeZonePicker', () => {
  const PLACES = [
    { id: 'cwb', label: 'Curitiba office', lat: -25.43, lon: -49.27 },
    { id: 'tor', label: 'Toronto client', zone: 'America/Toronto' },
  ]

  it('the places become buttons, and the click returns the time zone and the place', async () => {
    const onChange = vi.fn()
    render(<TimeZonePicker value={null} onChange={onChange} places={PLACES} now={JULY} />)
    // the button of the place with only lat and lon shows when the map data arrives
    fireEvent.click(await screen.findByRole('button', { name: /Curitiba office/ }))
    expect(onChange).toHaveBeenLastCalledWith('America/Sao_Paulo', { ...PLACES[0], zone: 'America/Sao_Paulo' })
    fireEvent.click(screen.getByRole('button', { name: /Toronto client/ }))
    expect(onChange).toHaveBeenLastCalledWith('America/Toronto', PLACES[1])
  })

  it('shows the time of each shortcut and the map credit', async () => {
    render(<TimeZonePicker value="UTC" onChange={() => {}} places={PLACES} now={JULY} />)
    expect(await screen.findByRole('button', { name: /Curitiba office 09:00/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Toronto client 08:00/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /UTC 12:00/ })).toBeInTheDocument()
    expect(screen.getByText(/OpenStreetMap/)).toBeInTheDocument()
  })

  it('UTC and This computer return only the time zone', () => {
    const onChange = vi.fn()
    render(<TimeZonePicker value={null} onChange={onChange} now={JULY} />)
    fireEvent.click(screen.getByRole('button', { name: /UTC/ }))
    expect(onChange).toHaveBeenLastCalledWith('UTC')
    fireEvent.click(screen.getByRole('button', { name: /This computer/ }))
    expect(onChange).toHaveBeenLastCalledWith(Intl.DateTimeFormat().resolvedOptions().timeZone)
  })

  it('with more than four places they are only on the map and in the search', async () => {
    const many = Array.from({ length: 5 }, (_, i) => ({ id: `p${i}`, label: `Place ${i}`, zone: 'Europe/Lisbon' }))
    render(<TimeZonePicker value={null} onChange={() => {}} places={many} now={JULY} />)
    await ready()
    expect(screen.queryByRole('button', { name: /Place 0/ })).toBeNull()
    expect(screen.getByRole('button', { name: /UTC/ })).toBeInTheDocument()
  })

  it('noShortcuts removes This computer and UTC', () => {
    render(<TimeZonePicker value={null} onChange={() => {}} noShortcuts now={JULY} />)
    expect(screen.queryByRole('button', { name: /UTC/ })).toBeNull()
  })

  it('the search finds the place by name and returns its time zone', async () => {
    const onChange = vi.fn()
    render(<TimeZonePicker value={null} onChange={onChange} places={PLACES} now={JULY} />)
    await screen.findByRole('button', { name: /Curitiba office/ })
    const input = screen.getByRole('combobox')
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: 'curitiba off' } })
    // the bands of the map are options too and name the place; the one in the search list is used
    const found = await screen.findAllByRole('option', { name: /Curitiba office/ })
    fireEvent.click(found.find((el) => !el.classList.contains('bz-tzmap__option'))!)
    expect(onChange).toHaveBeenLastCalledWith('America/Sao_Paulo', { ...PLACES[0], zone: 'America/Sao_Paulo' })
  })
})
