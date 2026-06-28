import { CategoryBars, TrendArea } from '../components/charts'
import { CardGrid, ChartFrame, Section, StatCallout } from '../components/ui'
import {
  lastNDays,
  REPORT_WINDOW,
  retailYieldByStation,
  revenueByCategory,
  revenueKpis,
  spendPerPaxByHour,
} from '../data/store'
import { fmtMoney, fmtMoney2 } from '../lib/format'

export function RevenueDashboard() {
  const range = lastNDays(REPORT_WINDOW)
  const k = revenueKpis(range)

  const hourly = spendPerPaxByHour(range).map((d) => ({
    label: d.label,
    spend: +d.spendPerPax.toFixed(2),
  }))
  const byCat = revenueByCategory(range)
    .map((d) => ({ category: d.category, amount: Math.round(d.amount) }))
    .sort((a, b) => b.amount - a.amount)
  const yieldRows = retailYieldByStation(range).sort((a, b) => b.yield - a.yield)
  const yieldData = yieldRows.map((d) => ({ station: d.station, yield: +d.yield.toFixed(2) }))
  const best = yieldRows[0]
  const peak = hourly.reduce((a, b) => (b.spend > a.spend ? b : a), hourly[0])

  return (
    <Section
      title="Commercial"
      accentWord="yield"
      desc="Retail throughput joined to passenger volume — the spend-per-passenger story per hour and per station."
      right={
        <span className="mono hidden text-[11px] text-muted-2 sm:inline">
          Revenue Mart · refreshed today 06:00
        </span>
      }
    >
      <div className="mb-6 grid grid-cols-2 gap-6 border-b border-rule pb-6 md:grid-cols-4">
        <StatCallout
          label="Retail revenue · 30d"
          value={fmtMoney(k.totalRevenue, { compact: true })}
          sub="all categories"
        />
        <StatCallout label="Spend per passenger" value={fmtMoney2(k.spendPerPax)} sub="blended" />
        <StatCallout label="Top category" value={k.topCategory} sub="by revenue" />
        <StatCallout
          label="Best-yield station"
          value={k.bestYieldStation}
          delta={fmtMoney2(best.yield)}
          deltaTone="ok"
          sub="spend / pax"
        />
      </div>

      <CardGrid>
        <ChartFrame
          title="Spend per passenger by hour"
          note={`peak ${fmtMoney2(peak.spend)} @ ${peak.label}`}
          full
        >
          <TrendArea
            data={hourly}
            xKey="label"
            valueFormat="money2"
            series={[{ key: 'spend', label: 'Spend / pax' }]}
          />
          <p className="mt-2 text-[12px] text-muted">
            The flagship commercial insight — POS joined to flight banks. Evening departures drive
            the highest spend per head.
          </p>
        </ChartFrame>
        <ChartFrame title="Revenue by category" note="last 30 days">
          <CategoryBars
            data={byCat}
            xKey="category"
            valueFormat="money"
            series={[{ key: 'amount', label: 'Revenue' }]}
          />
        </ChartFrame>
        <ChartFrame title="Retail yield by station" note={`${best.station} leads`}>
          <CategoryBars
            data={yieldData}
            xKey="station"
            valueFormat="money2"
            series={[{ key: 'yield', label: 'Spend / pax' }]}
            highlightKey={best.station}
          />
          <p className="mt-2 text-[12px] text-ok">
            {best.station} out-yields the hub on spend per passenger — a concession-mix opportunity.
          </p>
        </ChartFrame>
      </CardGrid>
    </Section>
  )
}
