import { useState } from 'react'
import { AreaChart, Card, Delta, Gauge, Legend, RouteBars, Segmented, Sparkline } from '../kit'
import { ANCILLARY, MONTHS, REVENUE, ROUTE_REVENUE, UNIT } from './data'
import { fig, tr } from './lang'

type Sort = 'revenue' | 'growth'

export function Revenue() {
  const [sort, setSort] = useState<Sort>('revenue')
  const rows = [...ROUTE_REVENUE].sort((a, b) => (sort === 'revenue' ? b.value - a.value : b.delta - a.delta))

  return (
    <div className="pg-stack">
      <div className="pg pg--2-1">
        <Card>
          <div className="trend__head">
            <div>
              <h3 className="bz-card__title">{tr('Revenue by month', 'Receita por mês')}</h3>
              <p className="bz-card__sub">{tr('2026 against 2025, in millions of R$', '2026 contra 2025, em milhões de R$')}</p>
            </div>
            <div className="trend__tools">
              <Legend color="var(--bz-primary-text)" label="2026" line="solid" />
              <Legend color="#e0aa2e" label={tr('Forecast', 'Previsão')} line="dashed" />
              <Legend color="#9db0b3" label="2025" line="dashed" />
              <div className="rev-total">
                <small>{tr('Year to date', 'Ano até hoje')}</small>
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
            forecastLabel={tr('Forecast', 'Previsão')}
            boldLabel={10}
            series={[
              { id: '2025', name: '2025', data: REVENUE.last, variant: 'dashed' },
              { id: 'prev', name: tr('Forecast', 'Previsão'), data: REVENUE.forecast, variant: 'forecast', endDot: true },
              { id: '2026', name: '2026', data: REVENUE.year, area: true, dots: true },
            ]}
          />
        </Card>

        <Card variant="dark" title={tr('Extras revenue', 'Receita de extras')} subtitle={tr('Month to date, by product', 'No mês até hoje, por produto')}>
          <Gauge slices={ANCILLARY} label="Total" value={fig('R$ 13.1M')} />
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
          title={tr('Revenue by route', 'Receita por rota')}
          subtitle={tr('Month to date, in millions of R$', 'No mês até hoje, em milhões de R$')}
          action={
            <Segmented<Sort>
              value={sort}
              onChange={setSort}
              items={[
                { id: 'revenue', label: tr('Revenue', 'Receita') },
                { id: 'growth', label: tr('Growth', 'Crescimento') },
              ]}
            />
          }
        >
          <RouteBars key={sort} rows={rows} max={16} />
        </Card>

        <Card title={tr('Unit revenue', 'Receita unitária')} subtitle={tr('8 week moving average', 'Média móvel de 8 semanas')}>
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
