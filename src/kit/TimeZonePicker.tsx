import { useEffect, useMemo, useState } from 'react'
import { MapPin, Monitor } from 'lucide-react'
import { Button, cx } from './components'
import { useText } from './i18n'
import { Combobox } from './pickers'
import { TimeZoneMap, type TimeZoneMarker, type TimeZonePlaced } from './TimeZoneMap'
import { loadZones, offsetLabel, offsetOrStd, useMinute, zoneAtIn, zoneCity, zoneIndex, zonesIfLoaded, type ZoneData } from './timezones'

type Props = {
  /** Fuso IANA escolhido. */
  value?: string | null
  /** Recebe o fuso IANA. Quando a pessoa escolheu um lugar de `places`, ele vem no segundo argumento. */
  onChange: (zone: string, place?: TimeZonePlaced) => void
  /**
   * Lugares conhecidos, com nome: filiais, clientes, servidores. Aparecem como pinos no mapa e na busca, e
   * até quatro viram botões de atalho. Cada um pode vir com `zone`, com `lat` e `lon`, ou com os dois.
   */
  places?: TimeZoneMarker[]
  /** Tira os atalhos "Este computador" e "UTC". */
  noShortcuts?: boolean
  /** Momento usado nas horas e nos offsets. Sem ele vale a hora atual. */
  now?: Date
  className?: string
}

const MAX_PLACE_BUTTONS = 4
const PLACE = 'place:'

function listZones(data: ZoneData | null): string[] {
  try {
    const all = (Intl as unknown as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf?.('timeZone')
    if (all?.length) return all
  } catch {
    /* navegador antigo, vale a lista do mapa */
  }
  return data ? data.names.filter((n) => !n.startsWith('Etc/')) : []
}

/**
 * Escolha de fuso horário completa: o mapa, os atalhos e a busca por nome. O valor é sempre o fuso IANA.
 * Com `places`, a pessoa escolhe a filial ou o cliente pelo nome e o kit descobre o fuso do lugar.
 */
export function TimeZonePicker({ value, onChange, places, noShortcuts, now, className }: Props) {
  const { t, locale } = useText()
  const [data, setData] = useState<ZoneData | null>(zonesIfLoaded)
  const minute = useMinute(now)
  const at = useMemo(() => new Date(minute), [minute])

  useEffect(() => {
    if (data) return
    let live = true
    loadZones().then((d) => live && setData(d))
    return () => {
      live = false
    }
  }, [data])

  // Os lugares com o fuso já descoberto. Os que só têm lat e lon esperam os dados do mapa.
  const placed: TimeZonePlaced[] = useMemo(
    () =>
      (places ?? []).flatMap((p) => {
        if (p.zone) return [{ ...p, zone: p.zone }]
        if (!data || p.lat === undefined || p.lon === undefined) return []
        return [{ ...p, zone: zoneAtIn(data, p.lat, p.lon) }]
      }),
    [places, data],
  )

  const computer = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
    } catch {
      return 'UTC'
    }
  }, [])

  const clock = (zone: string) => {
    try {
      return new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', timeZone: zone }).format(at)
    } catch {
      return ''
    }
  }
  const offset = (zone: string) => {
    const minutes = offsetOrStd(data, zone, at)
    return minutes === undefined ? '' : offsetLabel(minutes)
  }
  // dois nomes do mesmo fuso, como Asia/Calcutta e Asia/Kolkata, contam como o mesmo
  const same = (a: string | null | undefined, b: string) => {
    if (!a) return false
    if (a.toLowerCase() === b.toLowerCase()) return true
    return !!data && zoneIndex(data, a) !== undefined && zoneIndex(data, a) === zoneIndex(data, b)
  }

  const options = useMemo(() => {
    const fromPlaces = placed.map((p) => ({ value: PLACE + p.id, label: p.label, hint: [zoneCity(p.zone) ?? p.zone, offset(p.zone)].filter(Boolean).join(', '), icon: <MapPin size={15} /> }))
    const zones = listZones(data).map((name) => ({ value: name, label: zoneCity(name) ?? name, hint: [name, offset(name)].filter(Boolean).join(', ') }))
    return [...fromPlaces, ...zones]
    // os offsets mudam com a hora, mas só duas vezes por ano; a lista é refeita quando os dados chegam
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placed, data])

  const picked = value ? (options.find((o) => !o.value.startsWith(PLACE) && same(value, o.value))?.value ?? null) : null

  const pick = (next: string | null) => {
    if (!next) return
    if (!next.startsWith(PLACE)) return onChange(next)
    const place = placed.find((p) => PLACE + p.id === next)
    if (place) onChange(place.zone, place)
  }

  const buttons = placed.length <= MAX_PLACE_BUTTONS ? placed : []

  return (
    <div className={cx('bz-tzpicker', className)}>
      <div>
        <TimeZoneMap value={value ?? undefined} onChange={(zone) => onChange(zone)} markers={places} onMarkerClick={(place) => onChange(place.zone, place)} now={now} />
        {/* os limites vêm do timezone-boundary-builder, e a licença (ODbL) pede esta linha */}
        <p className="bz-tzpicker__credit">{t.timeZoneCredit}</p>
      </div>
      {(buttons.length > 0 || !noShortcuts) && (
        <div className="bz-tzpicker__quick">
          {buttons.map((p) => (
            <Button key={p.id} type="button" size="sm" variant={same(value, p.zone) ? 'primary' : 'soft'} icon={<MapPin size={15} />} onClick={() => onChange(p.zone, p)}>
              {p.label} <span className="bz-tzpicker__time">{clock(p.zone)}</span>
            </Button>
          ))}
          {!noShortcuts && (
            <>
              <Button type="button" size="sm" variant={same(value, computer) ? 'primary' : 'soft'} icon={<Monitor size={15} />} onClick={() => onChange(computer)}>
                {t.timeZoneComputer} <span className="bz-tzpicker__time">{clock(computer)}</span>
              </Button>
              <Button type="button" size="sm" variant={same(value, 'UTC') ? 'primary' : 'soft'} onClick={() => onChange('UTC')}>
                UTC <span className="bz-tzpicker__time">{clock('UTC')}</span>
              </Button>
            </>
          )}
        </div>
      )}
      <Combobox label={t.timeZoneSearch} options={options} value={picked} onChange={pick} placeholder={t.timeZoneSearchHint} emptyText={t.timeZoneNone} />
    </div>
  )
}
