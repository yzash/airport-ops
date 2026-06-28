import { CLOSE_DAYS_AUTOMATED, HUB } from './constants'
import { generateDataset } from './generate'
import type { Dataset, FinanceLine, FlightDay, RetailHour } from './types'

// Build once, deterministically, and keep in memory. No fetch, no backend —
// the demo is fully offline.
let _dataset: Dataset | null = null
export function getDataset(): Dataset {
  if (!_dataset) _dataset = generateDataset()
  return _dataset
}

// The reporting period the KPIs summarise (trailing N days incl. today).
export const REPORT_WINDOW = 30

export function lastNDays(n: number): string[] {
  const { days } = getDataset().meta
  return days.slice(Math.max(0, days.length - n))
}

export function inRange(date: string, range: string[]): boolean {
  return date >= range[0] && date <= range[range.length - 1]
}

function sum(arr: number[]): number {
  return arr.reduce((a, b) => a + b, 0)
}

// ── Ops selectors ──────────────────────────────────────────────────────────
export function flightsIn(range: string[], station?: string): FlightDay[] {
  return getDataset().flights.filter(
    (f) => inRange(f.date, range) && (!station || f.station === station),
  )
}

export interface OpsKpis {
  totalFlights: number
  totalPax: number
  avgLoadFactor: number
  loadFactorVsBudget: number // pct points vs an 82% budget
  onTimePct: number
}

const LOAD_FACTOR_BUDGET = 0.82

export function opsKpis(range: string[], station?: string): OpsKpis {
  const rows = flightsIn(range, station)
  const totalFlights = sum(rows.map((r) => r.flights))
  const totalPax = sum(rows.map((r) => r.pax))
  const totalSeats = sum(rows.map((r) => r.seats))
  const avgLoadFactor = totalSeats ? totalPax / totalSeats : 0
  const onTimePct = rows.length
    ? sum(rows.map((r) => r.onTimePct * r.flights)) / (totalFlights || 1)
    : 0
  return {
    totalFlights,
    totalPax,
    avgLoadFactor,
    loadFactorVsBudget: avgLoadFactor - LOAD_FACTOR_BUDGET,
    onTimePct,
  }
}

/** Daily pax split (domestic vs international) summed across stations. */
export function paxSplitSeries(range: string[]) {
  const byDate = new Map<string, { domestic: number; international: number }>()
  for (const f of flightsIn(range)) {
    const e = byDate.get(f.date) ?? { domestic: 0, international: 0 }
    e.domestic += f.domesticPax
    e.international += f.internationalPax
    byDate.set(f.date, e)
  }
  return range
    .filter((d) => byDate.has(d))
    .map((date) => ({ date, ...byDate.get(date)! }))
}

/** Avg load factor per station over the range (flags the anomaly day). */
export function loadFactorByStation(range: string[]) {
  const byStation = new Map<string, { pax: number; seats: number; anomaly?: string }>()
  for (const f of flightsIn(range)) {
    const e = byStation.get(f.station) ?? { pax: 0, seats: 0 }
    e.pax += f.pax
    e.seats += f.seats
    if (f.anomaly) e.anomaly = f.anomaly
    byStation.set(f.station, e)
  }
  return [...byStation.entries()].map(([station, v]) => ({
    station,
    loadFactor: v.seats ? v.pax / v.seats : 0,
    anomaly: v.anomaly,
  }))
}

export function flightTrend(range: string[]) {
  const byDate = new Map<string, number>()
  for (const f of flightsIn(range)) {
    byDate.set(f.date, (byDate.get(f.date) ?? 0) + f.flights)
  }
  return range
    .filter((d) => byDate.has(d))
    .map((date) => ({ date, flights: byDate.get(date)! }))
}

/** Worst load-factor days across the window — powers the anomaly question. */
export function lowestLoadFactorDays(range: string[], limit = 5) {
  return flightsIn(range)
    .slice()
    .sort((a, b) => a.loadFactor - b.loadFactor)
    .slice(0, limit)
}

// ── Revenue selectors ────────────────────────────────────────────────────────
export function retailIn(range: string[], station?: string): RetailHour[] {
  return getDataset().retail.filter(
    (r) => inRange(r.date, range) && (!station || r.station === station),
  )
}

export interface RevenueKpis {
  totalRevenue: number
  spendPerPax: number
  topCategory: string
  bestYieldStation: string
}

export function revenueKpis(range: string[], station?: string): RevenueKpis {
  const rows = retailIn(range, station)
  const totalRevenue = sum(rows.map((r) => r.amount))
  const totalPax = sum(flightsIn(range, station).map((f) => f.pax))
  const byCat = new Map<string, number>()
  for (const r of rows) byCat.set(r.category, (byCat.get(r.category) ?? 0) + r.amount)
  const topCategory =
    [...byCat.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '—'
  return {
    totalRevenue,
    spendPerPax: totalPax ? totalRevenue / totalPax : 0,
    topCategory,
    bestYieldStation: bestYieldStation(range),
  }
}

/** Spend-per-passenger by hour — the flagship commercial insight. */
export function spendPerPaxByHour(range: string[], station?: string) {
  const rev = new Array(24).fill(0)
  const pax = new Array(24).fill(0)
  for (const r of retailIn(range, station)) {
    rev[r.hour] += r.amount
    pax[r.hour] += r.paxInWindow
  }
  const out: { hour: number; spendPerPax: number; label: string }[] = []
  for (let h = 0; h < 24; h++) {
    if (pax[h] < 1) continue
    out.push({
      hour: h,
      spendPerPax: rev[h] / pax[h],
      label: `${String(h).padStart(2, '0')}:00`,
    })
  }
  return out
}

export function revenueByCategory(range: string[], station?: string) {
  const byCat = new Map<string, number>()
  for (const r of retailIn(range, station))
    byCat.set(r.category, (byCat.get(r.category) ?? 0) + r.amount)
  return [...byCat.entries()].map(([category, amount]) => ({ category, amount }))
}

/** Retail yield = revenue per passenger, by station. */
export function retailYieldByStation(range: string[]) {
  const rev = new Map<string, number>()
  const pax = new Map<string, number>()
  for (const r of retailIn(range)) rev.set(r.station, (rev.get(r.station) ?? 0) + r.amount)
  for (const f of flightsIn(range)) pax.set(f.station, (pax.get(f.station) ?? 0) + f.pax)
  return [...rev.entries()].map(([station, amount]) => ({
    station,
    yield: (pax.get(station) ?? 1) ? amount / (pax.get(station) ?? 1) : 0,
    revenue: amount,
  }))
}

export function bestYieldStation(range: string[]): string {
  return (
    retailYieldByStation(range).sort((a, b) => b.yield - a.yield)[0]?.station ?? '—'
  )
}

// ── Finance selectors ────────────────────────────────────────────────────────
export function financeIn(range: string[], station?: string): FinanceLine[] {
  return getDataset().finance.filter(
    (r) => inRange(r.date, range) && (!station || r.station === station),
  )
}

export interface FinanceKpis {
  totalBilled: number
  reconciledPct: number
  daysToClose: number
  exceptions: number
}

export function financeKpis(range: string[]): FinanceKpis {
  const rows = financeIn(range)
  const totalBilled = sum(rows.map((r) => r.billed))
  const reconciledPct = rows.length
    ? rows.filter((r) => r.reconciled).length / rows.length
    : 0
  return {
    totalBilled,
    reconciledPct,
    daysToClose: CLOSE_DAYS_AUTOMATED,
    exceptions: rows.filter((r) => r.exception).length,
  }
}

export function reconciliationByStation(range: string[]) {
  const out = new Map<string, { billed: number; aodb: number }>()
  for (const r of financeIn(range)) {
    const e = out.get(r.station) ?? { billed: 0, aodb: 0 }
    e.billed += r.billed
    e.aodb += r.aodbTriggered
    out.set(r.station, e)
  }
  return [...out.entries()].map(([station, v]) => ({
    station,
    billed: v.billed,
    aodbTriggered: v.aodb,
    gap: v.aodb - v.billed,
  }))
}

export function revenueByChargeType(range: string[]) {
  const byType = new Map<string, number>()
  for (const r of financeIn(range))
    byType.set(r.chargeType, (byType.get(r.chargeType) ?? 0) + r.billed)
  return [...byType.entries()].map(([chargeType, billed]) => ({ chargeType, billed }))
}

export function financeExceptions(range: string[]): FinanceLine[] {
  return financeIn(range).filter((r) => r.exception)
}

/** Month-end close tracker: ordered tasks with completion state. */
export function closeProgress() {
  return [
    { step: 'AODB billing trigger reconciliation', done: true },
    { step: 'SAP S/4HANA charge posting', done: true },
    { step: 'Concession revenue match', done: true },
    { step: 'Exception review & sign-off', done: false },
    { step: 'Management accounts published', done: false },
  ]
}

export const HUB_CODE = HUB.code
