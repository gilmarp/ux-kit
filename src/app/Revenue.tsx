import { useState } from 'react'
import { AreaChart, Card, Delta, Gauge, Legend, RouteBars, Segmented, Sparkline } from '../kit'
import { ANCILLARY, MONTHS, REVENUE, ROUTE_REVENUE, UNIT } from './data'

type Sort = 'receita' | 'crescimento'

export function Revenue() {
  const [sort, setSort] = useState<Sort>('receita')
  const rows = [...ROUTE_REVENUE].sort((a, b) => (sort === 'receita' ? b.value - a.value : b.delta - a.delta))

  return (
    <div className="pg-stack">
      <div className="pg pg--2-1">
        <Card>
          <div className="trend__head">
            <div>
              <h3 className="bz-card__title">Receita por mês</h3>
              <p className="bz-card__sub">2026 contra 2025, em milhões de R$</p>
            </div>
            <div className="trend__tools">
              <Legend color="var(--bz-primary-text)" label="2026" line="solid" />
              <Legend color="#e0aa2e" label="Previsão" line="dashed" />
              <Legend color="#9db0b3" label="2025" line="dashed" />
              <div className="rev-total">
                <small>Ano até hoje</small>
                <div>
                  <strong>{REVENUE.total}</strong> <Delta value={REVENUE.delta} />
                </div>
              </div>
            </div>
          </div>
          <AreaChart
            height={230}
            labels={MONTHS}
            max={120}
            format={(v) => `${v}M`}
            forecastFrom={10}
            forecastLabel="Previsão"
            boldLabel={10}
            series={[
              { id: '2025', name: '2025', data: REVENUE.last, variant: 'dashed' },
              { id: 'prev', name: 'Previsão', data: REVENUE.forecast, variant: 'forecast', endDot: true },
              { id: '2026', name: '2026', data: REVENUE.year, area: true, dots: true },
            ]}
          />
        </Card>

        <Card variant="dark" title="Receita de extras" subtitle="No mês até hoje, por produto">
          <Gauge slices={ANCILLARY} label="Total" value="R$ 13,1M" />
          <ul className="anc">
            {ANCILLARY.map((s) => (
              <li key={s.label}>
                <i style={{ background: s.color }} />
                <span>{s.label}</span>
                <b>{s.value}%</b>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="pg pg--2-1">
        <Card
          title="Receita por rota"
          subtitle="No mês até hoje, em milhões de R$"
          action={
            <Segmented<Sort>
              value={sort}
              onChange={setSort}
              items={[
                { id: 'receita', label: 'Receita' },
                { id: 'crescimento', label: 'Crescimento' },
              ]}
            />
          }
        >
          <RouteBars key={sort} rows={rows} max={16} />
        </Card>

        <Card title="Receita unitária" subtitle="Média móvel de 8 semanas">
          <ul className="unit">
            {UNIT.map((u) => (
              <li key={u.label}>
                <div>
                  <small>{u.label}</small>
                  <div>
                    <span>R$</span> <strong>{u.value}</strong> <Delta value={u.delta} />
                  </div>
                </div>
                <Sparkline data={u.data} />
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  )
}
