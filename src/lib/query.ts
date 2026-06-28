import {
  CLOSE_DAYS_AUTOMATED,
  CLOSE_DAYS_MANUAL,
  HUB,
  STATIONS,
} from '../data/constants'
import {
  financeExceptions,
  financeKpis,
  flightTrend,
  flightsIn,
  lastNDays,
  loadFactorByStation,
  lowestLoadFactorDays,
  opsKpis,
  paxSplitSeries,
  retailYieldByStation,
  revenueByCategory,
  revenueByChargeType,
  revenueKpis,
  spendPerPaxByHour,
} from '../data/store'
import { fmtDate, fmtInt, fmtMoney, fmtMoney2, fmtPct } from './format'

// The structured query spec Claude returns (and the fallback synthesizes).
// Kept to bounded enums so execution is deterministic and safe.
export type Metric =
  | 'load_factor'
  | 'passengers'
  | 'flights'
  | 'on_time'
  | 'retail_revenue'
  | 'spend_per_pax'
  | 'retail_yield'
  | 'days_to_close'
  | 'reconciled_pct'
  | 'billed'
  | 'exceptions'

export type Dimension = 'time' | 'station' | 'category' | 'hour' | 'charge_type' | 'none'
export type TimeRange = 'today' | 'last_week' | 'last_month' | 'last_30_days' | 'all'
export type ChartType = 'line' | 'area' | 'stacked_area' | 'bar' | 'number' | 'list'

export interface QuerySpec {
  metric: Metric
  dimension: Dimension
  station: string // station code or 'all'
  timeRange: TimeRange
  chartType: ChartType
}

export interface ChartSpec {
  type: ChartType
  data: Array<Record<string, string | number>>
  xKey?: string
  series?: { key: string; label: string; color?: string }[]
  valueFormat?: 'money' | 'pct' | 'int' | 'money2'
  highlight?: { key: string; value: string | number; reason?: string }
  // For 'number' cards.
  big?: string
  caption?: string
}

export interface AnswerResult {
  headline: string
  chart: ChartSpec
  spec: QuerySpec
  source: 'claude' | 'fallback'
}

const ACCENT = '#1E6FFF'
const INK2 = '#1A1A1A'

function rangeFor(t: TimeRange): string[] {
  switch (t) {
    case 'today':
      return lastNDays(1)
    case 'last_week':
      return lastNDays(7)
    case 'last_month':
    case 'last_30_days':
      return lastNDays(30)
    case 'all':
    default:
      return lastNDays(90)
  }
}

function rangeLabel(t: TimeRange): string {
  return {
    today: 'today',
    last_week: 'over the last week',
    last_month: 'this month',
    last_30_days: 'over the last 30 days',
    all: 'across the full 90-day window',
  }[t]
}

function stationName(code: string): string {
  if (code === 'all') return 'group-wide'
  return STATIONS.find((s) => s.code === code)?.name ?? code
}

export function executeQuery(
  spec: QuerySpec,
  source: 'claude' | 'fallback',
): AnswerResult {
  const range = rangeFor(spec.timeRange)
  const station = spec.station === 'all' ? undefined : spec.station
  const where = spec.station === 'all' ? '' : ` at ${stationName(spec.station)}`
  const when = rangeLabel(spec.timeRange)
  const build = (headline: string, chart: ChartSpec): AnswerResult => ({
    headline,
    chart,
    spec,
    source,
  })

  switch (spec.metric) {
    case 'load_factor': {
      if (spec.dimension === 'station') {
        const data = loadFactorByStation(range).map((d) => ({
          station: d.station,
          loadFactor: +(d.loadFactor * 100).toFixed(1),
          anomaly: d.anomaly ? 1 : 0,
        }))
        return build(
          `Average load factor by station ${when}: ${data
            .map((d) => `${d.station} ${d.loadFactor}%`)
            .join(', ')}.`,
          {
            type: 'bar',
            data,
            xKey: 'station',
            valueFormat: 'pct',
            series: [{ key: 'loadFactor', label: 'Load factor', color: ACCENT }],
          },
        )
      }
      // Trend / single number.
      const k = opsKpis(range, station)
      const trend = flightsIn(range, station).reduce<Record<string, { p: number; s: number }>>(
        (acc, f) => {
          const e = acc[f.date] ?? { p: 0, s: 0 }
          e.p += f.pax
          e.s += f.seats
          acc[f.date] = e
          return acc
        },
        {},
      )
      const data = Object.entries(trend).map(([date, v]) => ({
        date: fmtDate(date),
        loadFactor: +((v.p / v.s) * 100).toFixed(1),
      }))
      return build(
        `Load factor${where} was ${fmtPct(k.avgLoadFactor)} ${when}, ${
          k.loadFactorVsBudget >= 0 ? 'above' : 'below'
        } the 82% budget.`,
        {
          type: 'line',
          data,
          xKey: 'date',
          valueFormat: 'pct',
          series: [{ key: 'loadFactor', label: 'Load factor', color: ACCENT }],
        },
      )
    }

    case 'passengers': {
      if (spec.dimension === 'time' || spec.chartType === 'stacked_area') {
        const series = paxSplitSeries(range).map((d) => ({
          date: fmtDate(d.date),
          Domestic: d.domestic,
          International: d.international,
        }))
        const tot = paxSplitSeries(range).reduce(
          (a, d) => ({ dom: a.dom + d.domestic, intl: a.intl + d.international }),
          { dom: 0, intl: 0 },
        )
        return build(
          `${when[0].toUpperCase() + when.slice(1)}${where}, the airport handled ${fmtInt(
            tot.dom + tot.intl,
          )} passengers — ${fmtInt(tot.dom)} domestic and ${fmtInt(tot.intl)} international.`,
          {
            type: 'stacked_area',
            data: series,
            xKey: 'date',
            valueFormat: 'int',
            series: [
              { key: 'Domestic', label: 'Domestic', color: '#1A1A1A' },
              { key: 'International', label: 'International', color: ACCENT },
            ],
          },
        )
      }
      const k = opsKpis(range, station)
      return build(
        `Total passengers${where} ${when}: ${fmtInt(k.totalPax)}.`,
        {
          type: 'number',
          data: [],
          big: fmtInt(k.totalPax),
          caption: `passengers${where} ${when}`,
        },
      )
    }

    case 'flights': {
      const data = flightTrend(range).map((d) => ({ date: fmtDate(d.date), flights: d.flights }))
      const total = flightTrend(range).reduce((a, d) => a + d.flights, 0)
      return build(`${fmtInt(total)} flights${where} ${when}.`, {
        type: 'line',
        data,
        xKey: 'date',
        valueFormat: 'int',
        series: [{ key: 'flights', label: 'Flights', color: ACCENT }],
      })
    }

    case 'on_time': {
      const k = opsKpis(range, station)
      return build(`On-time performance${where} ran at ${fmtPct(k.onTimePct)} ${when}.`, {
        type: 'number',
        data: [],
        big: fmtPct(k.onTimePct),
        caption: `on-time departures ${when}`,
      })
    }

    case 'retail_revenue': {
      if (spec.dimension === 'category' || spec.chartType === 'bar') {
        const data = revenueByCategory(range, station)
          .map((d) => ({ category: d.category, amount: Math.round(d.amount) }))
          .sort((a, b) => b.amount - a.amount)
        return build(
          `Retail revenue${where} ${when} was led by ${data[0].category} at ${fmtMoney(
            data[0].amount,
            { compact: true },
          )}.`,
          {
            type: 'bar',
            data,
            xKey: 'category',
            valueFormat: 'money',
            series: [{ key: 'amount', label: 'Revenue', color: ACCENT }],
          },
        )
      }
      const k = revenueKpis(range, station)
      return build(`Total retail revenue${where} ${when}: ${fmtMoney(k.totalRevenue)}.`, {
        type: 'number',
        data: [],
        big: fmtMoney(k.totalRevenue, { compact: true }),
        caption: `retail revenue ${when}`,
      })
    }

    case 'spend_per_pax': {
      if (spec.dimension === 'hour' || spec.chartType === 'line' || spec.chartType === 'area') {
        const data = spendPerPaxByHour(range, station).map((d) => ({
          label: d.label,
          spend: +d.spendPerPax.toFixed(2),
        }))
        const peak = data.reduce((a, b) => (b.spend > a.spend ? b : a), data[0])
        return build(
          `Spend per passenger${where} peaks at ${fmtMoney2(peak.spend)} around ${peak.label}, tracking the evening retail bank.`,
          {
            type: 'area',
            data,
            xKey: 'label',
            valueFormat: 'money2',
            series: [{ key: 'spend', label: 'Spend / pax', color: ACCENT }],
            highlight: { key: peak.label, value: peak.spend, reason: 'peak' },
          },
        )
      }
      const k = revenueKpis(range, station)
      return build(`Spend per passenger${where} averaged ${fmtMoney2(k.spendPerPax)} ${when}.`, {
        type: 'number',
        data: [],
        big: fmtMoney2(k.spendPerPax),
        caption: `spend per passenger ${when}`,
      })
    }

    case 'retail_yield': {
      const rows = retailYieldByStation(range).sort((a, b) => b.yield - a.yield)
      const data = rows.map((d) => ({ station: d.station, yield: +d.yield.toFixed(2) }))
      const best = rows[0]
      return build(
        `${stationName(best.station)} (${best.station}) leads on retail yield at ${fmtMoney2(
          best.yield,
        )} per passenger — well above the group average.`,
        {
          type: 'bar',
          data,
          xKey: 'station',
          valueFormat: 'money2',
          series: [{ key: 'yield', label: 'Spend / pax', color: ACCENT }],
          highlight: { key: best.station, value: +best.yield.toFixed(2) },
        },
      )
    }

    case 'days_to_close': {
      return build(
        `Month-end close now runs in ~${CLOSE_DAYS_AUTOMATED} days, down from ~${CLOSE_DAYS_MANUAL} days under the manual Excel process.`,
        {
          type: 'bar',
          data: [
            { label: 'Manual (before)', days: CLOSE_DAYS_MANUAL },
            { label: 'Automated (now)', days: CLOSE_DAYS_AUTOMATED },
          ],
          xKey: 'label',
          valueFormat: 'int',
          series: [{ key: 'days', label: 'Days to close', color: ACCENT }],
          highlight: { key: 'Automated (now)', value: CLOSE_DAYS_AUTOMATED },
        },
      )
    }

    case 'reconciled_pct': {
      const k = financeKpis(range)
      return build(
        `${fmtPct(k.reconciledPct)} of billing lines reconciled automatically ${when}, with ${k.exceptions} exception${k.exceptions === 1 ? '' : 's'} flagged for review.`,
        {
          type: 'number',
          data: [],
          big: fmtPct(k.reconciledPct),
          caption: `billing lines auto-reconciled ${when}`,
        },
      )
    }

    case 'billed': {
      const data = revenueByChargeType(range)
        .map((d) => ({ chargeType: d.chargeType, billed: Math.round(d.billed) }))
        .sort((a, b) => b.billed - a.billed)
      const total = data.reduce((a, d) => a + d.billed, 0)
      return build(`Total billed ${when}: ${fmtMoney(total)}, led by ${data[0].chargeType}.`, {
        type: 'bar',
        data,
        xKey: 'chargeType',
        valueFormat: 'money',
        series: [{ key: 'billed', label: 'Billed', color: ACCENT }],
      })
    }

    case 'exceptions': {
      const ex = financeExceptions(range)
      const data = ex.map((e) => ({
        date: fmtDate(e.date),
        station: e.station,
        detail: e.exception ?? '',
        gap: Math.round(e.aodbTriggered - e.billed),
      }))
      return build(
        ex.length
          ? `${ex.length} reconciliation exception${ex.length === 1 ? '' : 's'} flagged ${when} — the platform caught a ${fmtMoney(
              data[0].gap as number,
            )} concession-revenue gap at ${ex[0].station} that the manual process would have missed.`
          : `No reconciliation exceptions ${when} — all billing lines tie out.`,
        { type: 'list', data, valueFormat: 'money' },
      )
    }

    default:
      return loadFactorOverview()
  }
}

function loadFactorOverview(): AnswerResult {
  const spec: QuerySpec = {
    metric: 'load_factor',
    dimension: 'station',
    station: 'all',
    timeRange: 'last_30_days',
    chartType: 'bar',
  }
  return executeQuery(spec, 'fallback')
}

// Lowest-load-factor days as a dedicated answer (anomaly question).
export function lowLoadFactorAnswer(source: 'claude' | 'fallback'): AnswerResult {
  const range = lastNDays(90)
  const worst = lowestLoadFactorDays(range, 5)
  const data = worst.map((w) => ({
    label: `${fmtDate(w.date)} · ${w.station}`,
    loadFactor: +(w.loadFactor * 100).toFixed(1),
    anomaly: w.anomaly ? 1 : 0,
  }))
  const dip = worst[0]
  return {
    headline: `Yes — ${fmtDate(dip.date)} at ${dip.station} stands out at ${fmtPct(
      dip.loadFactor,
    )} load factor (${dip.anomaly ?? 'well below the ~82% norm'}). The platform flags it automatically.`,
    chart: {
      type: 'bar',
      data,
      xKey: 'label',
      valueFormat: 'pct',
      series: [{ key: 'loadFactor', label: 'Load factor', color: INK2 }],
      highlight: { key: data[0].label, value: data[0].loadFactor, reason: 'anomaly' },
    },
    spec: {
      metric: 'load_factor',
      dimension: 'time',
      station: 'all',
      timeRange: 'all',
      chartType: 'bar',
    },
    source,
  }
}

export const HUB_CODE = HUB.code
