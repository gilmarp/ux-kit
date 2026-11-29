import { useState } from 'react'
import { Hand, Plane } from 'lucide-react'
import { Badge, Card, Globe, Legend, ProgressBar, Ring, SeatMap, Segmented, type Tone } from '../kit'
import { AIRPORTS, DEPARTURES, LOAD, ROUTES, SEATS, type DepStatus } from './data'

const STATUS: Record<DepStatus, { label: string; tone: Tone }> = {
  embarque: { label: 'Embarque', tone: 'primary' },
  pontual: { label: 'No horário', tone: 'primary' },
  atrasado: { label: 'Atrasado', tone: 'coral' },
}

type Filter = 'todos' | 'embarque' | 'atrasado'

export function Flights() {
  const [filter, setFilter] = useState<Filter>('todos')
  const list = DEPARTURES.filter((d) => filter === 'todos' || d.status === filter).slice(0, 3)
  const count = (s: DepStatus) => DEPARTURES.filter((d) => d.status === s).length

  return (
    <div className="pg pg--2-1">
      <Card variant="dark" className="net">
        <Globe points={AIRPORTS} routes={ROUTES} />

        <header className="net__head">
          <div>
            <h3 className="bz-card__title">Malha hoje</h3>
            <p className="bz-card__sub">13 rotas saindo de São Paulo e Recife</p>
          </div>
          <div className="net__status bz-glass">
            <span>
              <i style={{ background: 'var(--bz-coral)' }} /> 11 no ar
            </span>
            <span className="net__status-late">2 atrasados</span>
          </div>
        </header>

        <div className="net__load bz-glass">
          <div className="net__row">
            <b>Taxa de ocupação</b>
            <Badge tone="glass">+{LOAD.delta.toLocaleString('pt-BR')} pt</Badge>
          </div>
          <div className="net__load-body">
            <Ring value={LOAD.total} label="malha" />
            <div className="net__cabins">
              {LOAD.cabins.map((c) => (
                <div key={c.label}>
                  <div className="net__row net__row--sm">
                    <span>{c.label}</span>
                    <b>{c.value}%</b>
                  </div>
                  <ProgressBar value={c.value} tone={c.tone} />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="net__flight bz-glass">
          <div className="net__row">
            <span>
              <b className="net__code">RT 902</b> <small>B787-9</small>
            </span>
            <Badge tone="glass" dot>
              No horário
            </Badge>
          </div>
          <div className="net__leg">
            <div>
              <strong>GRU</strong>
              <small>São Paulo, 08:40</small>
            </div>
            <div className="net__leg-line">
              <span className="net__leg-plane">
                <Plane size={12} fill="currentColor" style={{ transform: 'rotate(45deg)' }} />
              </span>
              <small>9h 55m</small>
            </div>
            <div style={{ textAlign: 'right' }}>
              <strong>LIS</strong>
              <small>Lisboa, 21:35</small>
            </div>
          </div>
          <div className="net__facts">
            <div>
              <small>Altitude</small>
              <b>40.980 ft</b>
            </div>
            <div>
              <small>Velocidade</small>
              <b>905 km/h</b>
            </div>
            <div>
              <small>Posição</small>
              <b>Sobre o Atlântico</b>
            </div>
          </div>
        </div>

        <div className="net__foot">
          <span className="net__hint">
            <Hand size={14} /> Arraste para girar
          </span>
          <div className="net__legend bz-glass">
            <span>
              <i className="net__dot net__dot--hub" /> Base
            </span>
            <span>
              <i className="net__dot" /> Destino
            </span>
            <span>
              <i className="net__dot net__dot--late" /> Atraso
            </span>
          </div>
        </div>
      </Card>

      <div className="pg-stack">
        <Card title="Partidas" subtitle="Hoje, São Paulo e Recife">
          <Segmented<Filter>
            value={filter}
            onChange={setFilter}
            items={[
              { id: 'todos', label: 'Todas', count: 13 },
              { id: 'embarque', label: 'Embarque', count: count('embarque') },
              { id: 'atrasado', label: 'Atrasadas', count: count('atrasado') },
            ]}
          />
          <ul className="deps">
            {list.map((d) => (
              <li key={d.code} className="dep">
                <div className="dep__code">
                  <b>{d.code}</b>
                  <small>{d.plane}</small>
                </div>
                <div className="dep__route">
                  <div className="dep__line">
                    <b>{d.from}</b>
                    <span className="dep__track">
                      <i style={{ left: `${d.progress * 100}%`, background: d.status === 'atrasado' ? 'var(--bz-coral)' : 'var(--bz-primary-600)' }} />
                    </span>
                    <b>{d.to}</b>
                  </div>
                  <small>{d.time}</small>
                </div>
                <div className="dep__status">
                  <Badge tone={STATUS[d.status].tone} dot>
                    {STATUS[d.status].label}
                  </Badge>
                  <small style={d.status === 'atrasado' ? { color: 'var(--bz-danger)' } : undefined}>{d.note}</small>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card
          title="Próxima partida"
          subtitle="RT 508 para Lisboa, portão B12"
          action={
            <Badge tone="primary" dot>
              Embarque
            </Badge>
          }
        >
          <SeatMap boarded={SEATS.boarded} checked={SEATS.checked} free={SEATS.free} />
          <div className="seat-legend">
            <span>
              <Legend color="var(--bz-primary-700)" label="Embarcados" /> <b>{SEATS.boarded}</b>
            </span>
            <span>
              <Legend color="var(--bz-primary-300)" label="Check-in" /> <b>{SEATS.checked}</b>
            </span>
            <span>
              <Legend color="var(--bz-line-strong)" label="Livres" /> <b>{SEATS.free}</b>
            </span>
            <b className="seat-legend__full">{SEATS.full}% cheio</b>
          </div>
        </Card>
      </div>
    </div>
  )
}
