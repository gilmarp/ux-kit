import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { TimeZoneMap, zoneCoords } from '..'
import { bandsOf, dotsFor, loadZones, offsetLabel, offsetOf, zoneCity, zoneIndex, zoneOffsets } from '../timezones'

const JULY = new Date(Date.UTC(2026, 6, 15, 12))
const DECEMBER = new Date(Date.UTC(2026, 11, 15, 12))

// O jsdom não desenha em canvas; o mapa funciona sem desenhar.
beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
})

// No teste o mapa mede 600 x 300 e começa no canto da tela.
const spot = (lat: number, lon: number) => ({ clientX: ((lon + 180) / 360) * 600, clientY: ((84 - lat) / 144) * 300 })

async function ready() {
  await waitFor(() => expect(screen.getAllByRole('option').length).toBeGreaterThan(30))
  return screen.getByRole('listbox')
}

describe('Dados dos fusos', () => {
  it('acha a cidade de um fuso, também pelo apelido', async () => {
    expect(await zoneCoords('America/Toronto')).toEqual({ lat: 43.7, lon: -79.4 })
    expect(await zoneCoords('Asia/Calcutta')).toEqual(await zoneCoords('Asia/Kolkata'))
    expect(await zoneCoords('america/sao_paulo')).toBeDefined()
    expect(await zoneCoords('Etc/GMT+5')).toBeUndefined()
    expect(await zoneCoords('Nada/Disso')).toBeUndefined()
  })

  it('cada célula da grade sabe o fuso do lugar', async () => {
    const d = await loadZones()
    const at = (lat: number, lon: number) => d.names[d.zone[Math.floor(d.top - lat) * d.cols + Math.floor(lon + 180)]]
    expect(at(43.7, -79.4)).toBe('America/Toronto')
    expect(at(27.7, 85.3)).toBe('Asia/Kathmandu')
    expect(at(-23.5, -46.6)).toBe('America/Sao_Paulo')
    expect(at(21.3, -157.9)).toBe('Pacific/Honolulu')
    expect(at(30, -40)).toBe('Etc/GMT+3')
  })

  it('o offset segue o horário de verão', () => {
    expect(offsetOf('America/Toronto', JULY)).toBe(-240)
    expect(offsetOf('America/Toronto', DECEMBER)).toBe(-300)
    expect(offsetOf('Asia/Kathmandu', JULY)).toBe(345)
    expect(offsetOf('Asia/Kolkata', JULY)).toBe(330)
    expect(offsetOf('Etc/GMT+5', JULY)).toBe(-300)
    expect(offsetOf('UTC', JULY)).toBe(0)
    expect(offsetOf('Nada/Disso', JULY)).toBeUndefined()
  })

  it('nenhuma faixa some quando os pontos ficam mais espaçados', async () => {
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

  it('a faixa do teclado prefere o valor e depois as cidades grandes', async () => {
    const d = await loadZones()
    const off = zoneOffsets(d, JULY)
    const name = (bands: ReturnType<typeof bandsOf>, o: number) => d.names[bands.find((b) => b.offset === o)!.zone]
    expect(name(bandsOf(d, off, []), -240)).toBe('America/New_York')
    expect(name(bandsOf(d, off, [zoneIndex(d, 'America/Toronto')]), -240)).toBe('America/Toronto')
    expect(name(bandsOf(d, off, []), 345)).toBe('Asia/Kathmandu')
  })

  it('escreve o rótulo da faixa e o nome da cidade', () => {
    expect(offsetLabel(-300)).toBe('UTC−05:00')
    expect(offsetLabel(330)).toBe('UTC+05:30')
    expect(offsetLabel(0)).toBe('UTC+00:00')
    expect(zoneCity('America/Argentina/Buenos_Aires')).toBe('Buenos Aires')
    expect(zoneCity('Etc/GMT+5')).toBeUndefined()
  })
})

describe('TimeZoneMap', () => {
  it('marca a faixa do valor', async () => {
    render(<TimeZoneMap value="America/Toronto" now={JULY} />)
    await ready()
    expect(screen.getByRole('listbox', { name: 'Mapa de fusos horários' })).toBeInTheDocument()
    expect(screen.getByRole('option', { selected: true })).toHaveTextContent('UTC−04:00')
  })

  it('passa de faixa com as setas e escolhe com Enter', async () => {
    const onChange = vi.fn()
    render(<TimeZoneMap value="America/Toronto" onChange={onChange} now={JULY} />)
    const map = await ready()
    const current = () => document.getElementById(map.getAttribute('aria-activedescendant') ?? '')
    act(() => map.focus())
    // a primeira seta mostra a faixa do valor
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

  it('clique num ponto escolhe o fuso do lugar', async () => {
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

  it('junta os marcadores do mesmo fuso num pino', async () => {
    const onMarkerClick = vi.fn()
    const a = { id: 'a', zone: 'America/Toronto', label: 'Acme' }
    const b = { id: 'b', zone: 'America/Montreal', label: 'Globex' }
    render(<TimeZoneMap markers={[a, b]} onMarkerClick={onMarkerClick} now={JULY} />)
    const map = await ready()
    fireEvent.click(map, spot(43.7, -79.4))
    expect(onMarkerClick).toHaveBeenCalledWith(a, [a, b])
  })

  it('a dica mostra o offset, a hora, a cidade e os marcadores da faixa', async () => {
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

  it('aceita uma dica própria', async () => {
    render(<TimeZoneMap now={JULY} renderTip={(band, _m, zone) => `${band.label} ${band.offsetMinutes} ${zone}`} />)
    const map = await ready()
    fireEvent.pointerMove(map, spot(28.5, 82.5))
    expect(screen.getByRole('status')).toHaveTextContent('UTC+05:45 345 Asia/Kathmandu')
  })
})
