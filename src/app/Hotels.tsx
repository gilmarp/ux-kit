import { MapPin, Star } from 'lucide-react'
import { Avatar, Badge, Card, Delta, HEAT_SCALE, HeatGrid, SegmentBar, Stars } from '../kit'
import { FORECAST, FORECAST_COLS, HOTELS, REVIEWS } from './data'
import { Scene } from './scenes'
import { LOCALE, fig, tr } from './lang'

export function Hotels() {
  return (
    <div className="pg-stack">
      <div className="hotels">
        {HOTELS.map((h) => (
          <Card key={h.name} flush className="hotel">
            <div className="hotel__img">
              <Scene id={h.scene} />
              <span className="hotel__rating">
                <Star size={12} fill="var(--bz-amber)" strokeWidth={0} /> <b>{h.rating.toLocaleString(LOCALE)}</b> ({h.reviews})
              </span>
              {h.alert && (
                <span className="hotel__alert">
                  <Badge tone="solid-coral" dot>
                    {tr('Almost full', 'Quase cheio')}
                  </Badge>
                </span>
              )}
            </div>
            <div className="hotel__body">
              <div className="hotel__row">
                <h3 className="bz-card__title">{h.name}</h3>
                <Delta value={h.delta} />
              </div>
              <p className="hotel__place">
                <MapPin size={13} /> {h.place}
              </p>
              <div className="hotel__row hotel__row--occ">
                <span>{tr('Occupancy today', 'Ocupação hoje')}</span>
                <b>{h.occ}%</b>
              </div>
              <SegmentBar value={h.occ} segments={22} alert={h.alert} />
              <p className="hotel__note">{h.note}</p>
              <div className="hotel__row">
                <span className="hotel__price">
                  <b>{h.price}</b> {tr('per night', 'por noite')}
                </span>
                <a href="#/hotels" className="hotel__link">
                  {tr('See stays', 'Ver estadias')}
                </a>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="pg pg--2-1">
        <Card
          title={tr('Occupancy forecast', 'Previsão de ocupação')}
          subtitle={tr('Next 14 nights, rooms booked for Rota customers', 'Próximas 14 noites, quartos reservados para clientes Rota')}
          action={
            <div className="heat-scale">
              <span>60%</span>
              {HEAT_SCALE.map((c, i) => (
                <i key={i} style={{ background: c }} />
              ))}
              <span>{tr('Sold out', 'Esgotado')}</span>
            </div>
          }
        >
          <HeatGrid cols={FORECAST_COLS} rows={FORECAST} />
        </Card>

        <Card
          title={tr('Reviews', 'Avaliações')}
          subtitle={tr('Latest stays booked with Rota', 'Últimas estadias reservadas pela Rota')}
          action={
            <span className="rev__score">
              <Star size={15} fill="var(--bz-amber)" strokeWidth={0} /> {fig('4.8')}
            </span>
          }
        >
          <ul className="revs">
            {REVIEWS.map((r) => (
              <li key={r.name}>
                <Avatar name={r.name} size={34} />
                <div>
                  <div className="revs__head">
                    <b>{r.name}</b> <Stars value={r.stars} /> <small>{r.hotel}</small>
                  </div>
                  <p>{r.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  )
}
