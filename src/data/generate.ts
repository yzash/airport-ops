import {
  CHARGE_TYPES,
  DATA_SEED,
  DEMO_TODAY,
  HISTORY_DAYS,
  HUB,
  RETAIL_CATEGORIES,
  STATIONS,
} from './constants'
import { Rng } from './rng'
import type { Dataset, FinanceLine, FlightDay, RetailHour } from './types'

const AIRCRAFT = ['A320neo', 'A321', 'B737-800', 'ATR 72-600', 'A330-300']

// Airport operating window and a flight-bank-shaped hourly demand curve.
const OPEN_HOUR = 5
const CLOSE_HOUR = 23
// Relative passenger presence by hour (morning + evening banks).
const HOUR_CURVE: Record<number, number> = (() => {
  const peaks = [7, 12, 18] // morning, midday, evening banks
  const curve: Record<number, number> = {}
  for (let h = 0; h < 24; h++) {
    if (h < OPEN_HOUR || h > CLOSE_HOUR) {
      curve[h] = 0
      continue
    }
    const v = peaks.reduce((acc, p) => acc + Math.exp(-((h - p) ** 2) / 4), 0.15)
    curve[h] = v
  }
  return curve
})()

// Spend *per passenger* varies through the day even though footfall follows the
// flight banks: evening international departures dwell longer and skew to
// duty-free, so revenue-per-head peaks at night. Applied to spend but NOT to
// passenger counts, so the spend-per-pax curve genuinely curves.
function spendIntensity(h: number): number {
  const evening = 0.55 * Math.exp(-((h - 19.5) ** 2) / 9)
  const midday = 0.2 * Math.exp(-((h - 12) ** 2) / 6)
  return 0.78 + evening + midday
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

function buildDays(): string[] {
  const end = new Date(DEMO_TODAY + 'T00:00:00Z')
  const days: string[] = []
  for (let i = HISTORY_DAYS - 1; i >= 0; i--) {
    const d = new Date(end)
    d.setUTCDate(end.getUTCDate() - i)
    days.push(isoDate(d))
  }
  return days
}

function round(n: number): number {
  return Math.round(n)
}
function money(n: number): number {
  return Math.round(n * 100) / 100
}

export function generateDataset(seed: number = DATA_SEED): Dataset {
  const rng = new Rng(seed)
  const days = buildDays()
  const anomalies: string[] = []

  // ── Seed the deterministic anomalies up front ─────────────────────────────
  // 1) A load-factor dip on the hub (weather/IT disruption story). Placed
  //    inside the trailing 30-day reporting window so it surfaces on the Ops
  //    dashboard, not just in the 90-day anomaly question.
  const dipDate = days[days.length - 13]
  // 2) Finance reconciliation mismatch a few days before "today".
  const mismatchDate = days[days.length - 6]
  // 3) A regional station (IPH) that out-yields the hub on retail.
  const yieldStar = STATIONS[1].code

  const flights: FlightDay[] = []
  const retail: RetailHour[] = []
  const finance: FinanceLine[] = []

  days.forEach((date, dayIdx) => {
    const dow = new Date(date + 'T00:00:00Z').getUTCDay() // 0 Sun..6 Sat
    const isWeekend = dow === 0 || dow === 6
    // Gentle seasonal swell across the 90-day window.
    const seasonal = 1 + 0.08 * Math.sin((dayIdx / days.length) * Math.PI * 2)
    const weekendBoost = isWeekend ? 1.12 : 1.0

    STATIONS.forEach((station) => {
      const base = station.kind === 'hub' ? 132 : station.weight * 230
      let flightCount = round(base * seasonal * weekendBoost * (1 + rng.noise() * 0.12))
      flightCount = Math.max(8, flightCount)

      const intlShare =
        station.kind === 'hub'
          ? rng.range(0.46, 0.54)
          : rng.range(0.12, 0.2)

      const avgSeats = station.kind === 'hub' ? rng.range(178, 196) : rng.range(118, 150)
      const seats = round(flightCount * avgSeats)

      // Load factor: healthy 78–86%, with the seeded dip on the hub.
      let loadFactor = rng.range(0.78, 0.86) + (isWeekend ? 0.02 : 0)
      let anomaly: string | undefined
      if (date === dipDate && station.code === HUB.code) {
        loadFactor = rng.range(0.58, 0.62)
        anomaly = 'Load-factor dip — IT/weather disruption flagged'
        anomalies.push(`Load-factor dip at ${HUB.code} on ${date}`)
      }
      loadFactor = Math.min(0.95, Math.max(0.5, loadFactor))

      const pax = round(seats * loadFactor)
      const internationalPax = round(pax * intlShare)
      const domesticPax = pax - internationalPax
      const departingPax = round(pax * rng.range(0.48, 0.52))
      const arrivingPax = pax - departingPax

      const scheduled = flightCount
      const onTimePct = Math.min(
        0.97,
        Math.max(0.7, rng.range(0.84, 0.93) - (anomaly ? 0.18 : 0)),
      )
      const actual = round(scheduled * rng.range(0.97, 1.0))

      flights.push({
        date,
        station: station.code,
        flights: flightCount,
        scheduled,
        actual,
        domesticPax,
        internationalPax,
        arrivingPax,
        departingPax,
        seats,
        pax,
        loadFactor: Math.round(loadFactor * 1000) / 1000,
        onTimePct: Math.round(onTimePct * 1000) / 1000,
        primaryAircraft: rng.pick(AIRCRAFT),
        anomaly,
      })

      // ── Retail: distribute the day's pax across operating hours, then spend
      //    per pax per category. IPH out-yields everyone (the seeded insight).
      const yieldFactor =
        station.code === yieldStar ? rng.range(1.28, 1.4) : rng.range(0.92, 1.05)
      const curveSum = Object.values(HOUR_CURVE).reduce((a, b) => a + b, 0)

      for (let h = OPEN_HOUR; h <= CLOSE_HOUR; h++) {
        const w = HOUR_CURVE[h] / curveSum
        const paxInWindow = pax * w
        if (paxInWindow < 1) continue
        RETAIL_CATEGORIES.forEach((category) => {
          // Per-category spend-per-pax (MYR) and average ticket size.
          const spendPerPax =
            category === 'Duty-free'
              ? rng.range(7.5, 11) * intlShareWeight(category, intlShare)
              : category === 'F&B'
                ? rng.range(6, 9)
                : rng.range(3, 5)
          const avgTicket =
            category === 'Duty-free' ? rng.range(85, 140) : rng.range(14, 28)
          const amount =
            paxInWindow *
            spendPerPax *
            yieldFactor *
            spendIntensity(h) *
            (1 + rng.noise() * 0.18)
          if (amount <= 0) return
          const transactions = Math.max(1, round(amount / avgTicket))
          retail.push({
            date,
            station: station.code,
            hour: h,
            category,
            transactions,
            amount: money(amount),
            paxInWindow: Math.round(paxInWindow),
          })
        })
      }

      // ── Finance: charges keyed to ops. SAP "billed" should match the
      //    AODB-triggered expectation except on the seeded mismatch day.
      CHARGE_TYPES.forEach((chargeType) => {
        let aodbTriggered: number
        if (chargeType === 'Landing fees') {
          aodbTriggered = flightCount * rng.range(640, 720)
        } else if (chargeType === 'Aero charges') {
          aodbTriggered = pax * rng.range(11, 14)
        } else {
          // Concession revenue tracks the day's retail throughput.
          aodbTriggered = pax * rng.range(4.5, 6.5)
        }

        let billed = aodbTriggered * (1 + rng.noise() * 0.01)
        let exception: string | undefined
        if (
          date === mismatchDate &&
          station.code === HUB.code &&
          chargeType === 'Concession revenue'
        ) {
          // Seeded reconciliation break: SAP under-billed vs AODB triggers.
          billed = aodbTriggered * 0.82
          exception = 'SAP billing 18% below AODB-triggered concession revenue'
          anomalies.push(
            `Reconciliation mismatch at ${HUB.code} on ${date} (concession revenue)`,
          )
        }

        const delta = Math.abs(billed - aodbTriggered) / aodbTriggered
        const reconciled = delta <= 0.03
        finance.push({
          date,
          station: station.code,
          chargeType,
          billed: money(billed),
          aodbTriggered: money(aodbTriggered),
          reconciled,
          closeStatus: closeStatusFor(date, DEMO_TODAY),
          exception,
        })
      })
    })
  })

  const totalRecords = flights.length + retail.length + finance.length
  return {
    flights,
    retail,
    finance,
    meta: {
      days,
      today: DEMO_TODAY,
      totalRecords,
      anomalies,
    },
  }
}

// Duty-free skews international; nudge spend-per-pax by intl share.
function intlShareWeight(category: string, intlShare: number): number {
  if (category !== 'Duty-free') return 1
  return 0.6 + intlShare * 1.4
}

// Past months are closed; the month containing "today" is still in-progress.
function closeStatusFor(date: string, today: string): FinanceLine['closeStatus'] {
  const m = date.slice(0, 7)
  const cur = today.slice(0, 7)
  if (m < cur) return 'closed'
  if (m === cur) return 'in-progress'
  return 'open'
}
