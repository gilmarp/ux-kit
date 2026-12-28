import { useEffect, useMemo, useState } from 'react'
import { MapPin, Monitor } from 'lucide-react'
import { Button, cx } from './components'
import { useText } from './i18n'
import { Combobox } from './pickers'
import { TimeZoneMap, type TimeZoneMarker, type TimeZonePlaced } from './TimeZoneMap'
import { loadZones, offsetLabel, offsetOrStd, useMinute, zoneAtIn, zoneCity, zoneIndex, zonesIfLoaded, type ZoneData } from './timezones'

type Props = {
  /** Chosen IANA time zone. */
  value?: string | null
  /** Gets the IANA time zone. When the person picked a place from `places`, it comes in the second argument. */
  onChange: (zone: string, place?: TimeZonePlaced) => void
  /**
   * Known places, with a name: branches, clients, servers. They show as pins on the map and in the search, and
   * up to four become shortcut buttons. Each one can have `zone`, `lat` and `lon`, or both.
   */
  places?: TimeZoneMarker[]
  /** Removes the shortcuts "This computer" and "UTC". */
  noShortcuts?: boolean
  /** Moment used for the times and the offsets. Without it the current time is used. */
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
    /* old browser, the list of the map is used */
  }
  return data ? data.names.filter((n) => !n.startsWith('Etc/')) : []
}

/**
 * Full time zone picker: the map, the shortcuts and the search by name. The value is always the IANA time zone.
 * With `places`, the person picks the branch or the client by name and the kit finds the time zone of the place.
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

  // The places with the time zone already found. The ones with only lat and lon wait for the map data.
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
  // two names of the same time zone, like Asia/Calcutta and Asia/Kolkata, count as the same
  const same = (a: string | null | undefined, b: string) => {
    if (!a) return false
    if (a.toLowerCase() === b.toLowerCase()) return true
    return !!data && zoneIndex(data, a) !== undefined && zoneIndex(data, a) === zoneIndex(data, b)
  }

  const options = useMemo(() => {
    const fromPlaces = placed.map((p) => ({ value: PLACE + p.id, label: p.label, hint: [zoneCity(p.zone) ?? p.zone, offset(p.zone)].filter(Boolean).join(', '), icon: <MapPin size={15} /> }))
    const zones = listZones(data).map((name) => ({ value: name, label: zoneCity(name) ?? name, hint: [name, offset(name)].filter(Boolean).join(', ') }))
    return [...fromPlaces, ...zones]
    // the offsets change with the time, but only twice a year; the list is done again when the data arrives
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
        {/* the boundaries come from timezone-boundary-builder, and the license (ODbL) asks for this line */}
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
