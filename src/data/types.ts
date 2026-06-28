import type { ChargeType, RetailCategory } from './constants'

export interface FlightDay {
  date: string // YYYY-MM-DD
  station: string
  flights: number
  scheduled: number
  actual: number
  domesticPax: number
  internationalPax: number
  arrivingPax: number
  departingPax: number
  seats: number
  pax: number
  loadFactor: number // pax / seats, 0..1
  onTimePct: number // 0..1
  primaryAircraft: string
  anomaly?: string // set when this row is a seeded anomaly
}

export interface RetailHour {
  date: string
  station: string
  hour: number // 0..23
  category: RetailCategory
  transactions: number
  amount: number // total MYR for the hour/category/station
  paxInWindow: number // passengers attributable to the hour, for spend-per-pax
}

export interface FinanceLine {
  date: string
  station: string
  chargeType: ChargeType
  billed: number // MYR billed in SAP
  aodbTriggered: number // MYR expected from AODB triggers
  reconciled: boolean
  closeStatus: 'closed' | 'in-progress' | 'open'
  exception?: string // populated when billed vs aodb mismatch flagged
}

export interface Dataset {
  flights: FlightDay[]
  retail: RetailHour[]
  finance: FinanceLine[]
  meta: {
    days: string[] // sorted YYYY-MM-DD
    today: string
    totalRecords: number
    anomalies: string[]
  }
}
