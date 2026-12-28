import { useState } from 'react'
import { Armchair, Car, Luggage, Plane, QrCode, Send, Users, Zap } from 'lucide-react'
import { AreaChart, Avatar, Badge, Barcode, Button, Card, Delta, Legend, Segmented, cx, type Tone } from '../kit'
import { BOOKINGS, BOOKING_COUNTS, CABIN_LABEL, TREND, type Booking, type BookingStatus } from './data'
import { Logo } from './Logo'
import { LOCALE, tr } from './lang'

const STATUS: Record<BookingStatus, { label: string; tone: Tone }> = {
  confirmed: { label: tr('Confirmed', 'Confirmada'), tone: 'primary' },
  pending: { label: tr('Pending', 'Pendente'), tone: 'amber' },
  canceled: { label: tr('Canceled', 'Cancelada'), tone: 'coral' },
}

type Filter = 'all' | BookingStatus
type Metric = 'bookings' | 'revenue'

function BoardingPass({ b }: { b: Booking }) {
  return (
    <Card flush className="pass" key={b.ref}>
      <div className="pass__top">
        <div className="pass__brand">
          <span>
            <Logo /> Rota
          </span>
          <small>
            {tr('Boarding pass', 'Cartão de embarque')} <i />
          </small>
        </div>
        <div className="pass__leg">
          <div>
            <strong>{b.from}</strong>
            <small>{b.fromCity}</small>
          </div>
          <svg viewBox="0 0 160 46" className="pass__arc" aria-hidden>
            <path d="M8 38Q80-14 152 38" fill="none" stroke="rgba(255,255,255,.7)" strokeWidth="1.5" strokeDasharray="2 5" strokeLinecap="round" />
            <circle cx="8" cy="38" r="3.5" fill="#fff" />
            <circle cx="152" cy="38" r="3.5" fill="none" stroke="#fff" strokeWidth="1.5" />
            <g transform="translate(80 12) rotate(45)">
              <Plane x={-9} y={-9} size={18} fill="#fff" color="#fff" />
            </g>
          </svg>
          <div style={{ textAlign: 'right' }}>
            <strong>{b.to}</strong>
            <small>{b.toCity}</small>
          </div>
        </div>
      </div>

      <div className="pass__body">
        <div className="pass__who">
          <Avatar name={b.name} size={38} />
          <div>
            <small>{tr('Passenger', 'Passageiro')}</small>
            <b>
              {b.name} {b.extra > 0 && <span>+{b.extra}</span>}
            </b>
          </div>
          <div>
            <small>{tr('Cabin', 'Cabine')}</small>
            <Badge tone={b.cabin === 'Economy' ? 'neutral' : 'dark'}>{CABIN_LABEL[b.cabin]}</Badge>
          </div>
        </div>
        <dl className="pass__grid">
          {[
            [tr('Flight', 'Voo'), b.flight],
            [tr('Date', 'Data'), b.day],
            [tr('Departure', 'Partida'), b.departs],
            [tr('Gate', 'Portão'), b.gate],
            [tr('Seat', 'Assento'), b.seat],
            [tr('Boarding', 'Embarque'), b.boarding],
          ].map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="pass__cut" />

      <div className="pass__body">
        <Barcode value={b.ref} />
        <div className="pass__ref">
          <div>
            <small>{tr('Booking code', 'Código da reserva')}</small>
            <b className="pass__code">{b.ref}</b>
          </div>
          <div style={{ textAlign: 'right' }}>
            <b className="pass__total">{b.total}</b>
            <div className="pass__meta">
              <span>
                <Luggage size={13} /> {b.bags} {tr('bags', 'malas')}
              </span>
              <Badge tone={STATUS[b.status].tone}>{STATUS[b.status].label}</Badge>
            </div>
          </div>
        </div>
        <small>{tr('Included', 'Incluído')}</small>
        <div className="pass__chips">
          <span>
            <Armchair size={13} /> {tr('VIP lounge', 'Sala VIP')}
          </span>
          <span>
            <Zap size={13} /> {tr('Priority boarding', 'Embarque prioritário')}
          </span>
          <span>
            <Car size={13} /> {tr('Transfer to', 'Transfer até')} {b.from}
          </span>
        </div>
        <div className="pass__actions">
          <Button block icon={<Send size={16} />}>
            {tr('Send to the passenger', 'Enviar ao passageiro')}
          </Button>
          <Button variant="ghost" icon={<QrCode size={16} />}>
            {tr('Fare and QR', 'Tarifa e QR')}
          </Button>
        </div>
      </div>
    </Card>
  )
}

export function Bookings() {
  const [metric, setMetric] = useState<Metric>('bookings')
  const [filter, setFilter] = useState<Filter>('all')
  const [selected, setSelected] = useState(BOOKINGS[0].ref)
  const m = TREND[metric]
  const rows = BOOKINGS.filter((b) => filter === 'all' || b.status === filter)
  const current = BOOKINGS.find((b) => b.ref === selected) ?? BOOKINGS[0]

  return (
    <div className="pg pg--2-1">
      <div className="pg-stack">
        <Card>
          <div className="trend__head">
            <div>
              <h3 className="bz-card__title">{tr('Bookings trend', 'Tendência de reservas')}</h3>
              <div className="trend__total">
                <strong>{m.total}</strong>
                <Delta value={m.delta} />
                <span>{tr('last 30 days against last year', 'últimos 30 dias contra o ano passado')}</span>
              </div>
            </div>
            <div className="trend__tools">
              <Legend color="var(--bz-primary-text)" label={tr('This year', 'Este ano')} line="solid" />
              <Legend color="#9db0b3" label={tr('Last year', 'Ano passado')} line="dashed" />
              <Segmented<Metric>
                value={metric}
                onChange={setMetric}
                items={[
                  { id: 'bookings', label: tr('Bookings', 'Reservas') },
                  { id: 'revenue', label: tr('Revenue', 'Receita') },
                ]}
              />
            </div>
          </div>
          <AreaChart
            key={metric}
            height={190}
            labels={TREND.labels}
            max={m.max}
            format={(v) => (metric === 'revenue' ? `${v.toLocaleString(LOCALE)}M` : v.toLocaleString(LOCALE))}
            series={[
              { id: 'prev', name: tr('Last year', 'Ano passado'), data: m.prev, variant: 'dashed' },
              { id: 'now', name: tr('This year', 'Este ano'), data: m.now, area: true, endDot: true },
            ]}
          />
        </Card>

        <Card
          title={tr('Recent bookings', 'Reservas recentes')}
          subtitle={tr('Pick a booking to open the boarding pass', 'Escolha uma reserva para abrir o cartão de embarque')}
          action={
            <Segmented<Filter>
              value={filter}
              onChange={setFilter}
              items={[
                { id: 'all', label: tr('All', 'Todas'), count: BOOKING_COUNTS.all },
                { id: 'confirmed', label: tr('Confirmed', 'Confirmadas'), count: BOOKING_COUNTS.confirmed },
                { id: 'pending', label: tr('Pending', 'Pendentes'), count: BOOKING_COUNTS.pending },
                { id: 'canceled', label: tr('Canceled', 'Canceladas'), count: BOOKING_COUNTS.canceled },
              ]}
            />
          }
        >
          <table className="tbl">
            <thead>
              <tr>
                <th>{tr('Passenger', 'Passageiro')}</th>
                <th>{tr('Route', 'Rota')}</th>
                <th>{tr('Departure', 'Partida')}</th>
                <th>Pax</th>
                <th>{tr('Cabin', 'Cabine')}</th>
                <th>{tr('Status', 'Situação')}</th>
                <th style={{ textAlign: 'right' }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr
                  key={b.ref}
                  className={cx(b.ref === current.ref && 'is-on')}
                  onClick={() => setSelected(b.ref)}
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && setSelected(b.ref)}
                >
                  <td>
                    <div className="tbl__who">
                      <Avatar name={b.name} size={34} />
                      <div>
                        <b>{b.name}</b>
                        <small>{b.ref}</small>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="tbl__route">
                      <b>{b.from}</b>
                      <Plane size={13} style={{ transform: 'rotate(45deg)' }} />
                      <b>{b.to}</b>
                    </span>
                  </td>
                  <td>{b.date}</td>
                  <td>
                    <span className="tbl__pax">
                      <Users size={14} /> {b.pax}
                    </span>
                  </td>
                  <td>
                    <Badge tone={b.cabin === 'Economy' ? 'neutral' : 'dark'}>{CABIN_LABEL[b.cabin]}</Badge>
                  </td>
                  <td>
                    <Badge tone={STATUS[b.status].tone}>{STATUS[b.status].label}</Badge>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <b>{b.total}</b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>

      <BoardingPass b={current} />
    </div>
  )
}
