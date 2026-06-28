import { CategoryBars, StackedArea, TrendLine } from '../components/charts'
import { CardGrid, ChartFrame, Section, StatCallout } from '../components/ui'
import {
  flightTrend,
  lastNDays,
  loadFactorByStation,
  opsKpis,
  paxSplitSeries,
  REPORT_WINDOW,
} from '../data/store'
import { fmtDate, fmtInt, fmtPct, fmtPctDelta } from '../lib/format'

export function OpsDashboard() {
  const range = lastNDays(REPORT_WINDOW)
  const k = opsKpis(range)

  const split = paxSplitSeries(range).map((d) => ({
    date: fmtDate(d.date),
    Domestic: d.domestic,
    International: d.international,
  }))
  const lfByStation = loadFactorByStation(range).map((d) => ({
    station: d.station,
    loadFactor: +(d.loadFactor * 100).toFixed(1),
    anomaly: d.anomaly ? 1 : 0,
  }))
  const trend = flightTrend(range).map((d) => ({ date: fmtDate(d.date), flights: d.flights }))
  const flagged = loadFactorByStation(range).find((d) => d.anomaly)

  return (
    <Section
      title="Operations"
      accentWord="cockpit"
      desc="Flights, passengers and load factor across all three stations — same-day fresh."
      right={<Stamp />}
    >
      <div className="mb-6 grid grid-cols-2 gap-6 border-b border-rule pb-6 md:grid-cols-4">
        <StatCallout label="Total flights · 30d" value={fmtInt(k.totalFlights)} sub="movements" />
        <StatCallout label="Total passengers · 30d" value={fmtInt(k.totalPax)} sub="boarded" />
        <StatCallout
          label="Avg load factor"
          value={fmtPct(k.avgLoadFactor)}
          delta={fmtPctDelta(k.loadFactorVsBudget)}
          deltaTone={k.loadFactorVsBudget >= 0 ? 'ok' : 'warn'}
          sub="vs 82% budget"
        />
        <StatCallout label="On-time departures" value={fmtPct(k.onTimePct)} sub="last 30 days" />
      </div>

      <CardGrid>
        <ChartFrame title="Domestic vs international passengers" note="stacked · daily" full>
          <StackedArea
            data={split}
            xKey="date"
            valueFormat="int"
            series={[
              { key: 'Domestic', label: 'Domestic', color: '#1A1A1A' },
              { key: 'International', label: 'International', color: '#1E6FFF' },
            ]}
          />
        </ChartFrame>
        <ChartFrame
          title="Load factor by station"
          note={flagged ? `⚑ ${flagged.station} flagged` : undefined}
        >
          <CategoryBars
            data={lfByStation}
            xKey="station"
            valueFormat="pct"
            series={[{ key: 'loadFactor', label: 'Load factor' }]}
            highlightValue="anomaly"
          />
          {flagged && (
            <p className="mt-2 text-[12px] text-warn">
              {flagged.station}: {flagged.anomaly}
            </p>
          )}
        </ChartFrame>
        <ChartFrame title="Flight count trend" note="daily movements">
          <TrendLine
            data={trend}
            xKey="date"
            valueFormat="int"
            series={[{ key: 'flights', label: 'Flights' }]}
          />
        </ChartFrame>
      </CardGrid>
    </Section>
  )
}

function Stamp() {
  return (
    <span className="mono hidden text-[11px] text-muted-2 sm:inline">
      Ops Mart · refreshed today 06:00
    </span>
  )
}
