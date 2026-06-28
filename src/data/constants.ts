// ─────────────────────────────────────────────────────────────────────────
// Re-skin the whole demo from this one file. Change the airport name, the
// three station codes, and the "manual cycle" lag, and the entire prototype
// re-themes for a new prospect in two minutes.
// ─────────────────────────────────────────────────────────────────────────

export interface Station {
  /** IATA-style code shown in the UI */
  code: string
  /** Full display name */
  name: string
  /** Primary international hub, or a regional station */
  kind: 'hub' | 'regional'
  /** Relative traffic weight — the hub carries most of the volume */
  weight: number
}

export const AIRPORT_GROUP_NAME = 'Selangor Airports Group'
export const AIRPORT_GROUP_SHORT = 'SAG'

// A mid-size Southeast Asian operator: one international hub + two regionals.
export const STATIONS: Station[] = [
  { code: 'SZB', name: 'Selangor International', kind: 'hub', weight: 0.62 },
  { code: 'IPH', name: 'Ipoh Regional', kind: 'regional', weight: 0.22 },
  { code: 'KBR', name: 'Kota Bharu Regional', kind: 'regional', weight: 0.16 },
]

export const HUB = STATIONS[0]

// Days of history the synthetic generator produces.
export const HISTORY_DAYS = 90

// "Today" for the demo. Fixed so the dataset is reproducible and the freshness
// stamp always reads the same on stage. Generated data ends on this date.
export const DEMO_TODAY = '2026-06-28'
export const DAILY_REFRESH_TIME = '06:00'

// The manual-cycle pain we are replacing.
export const MANUAL_LAG_DAYS = 12
export const MANUAL_NEXT_REFRESH = '~1 week'

// Month-end close: the headline Finance outcome.
export const CLOSE_DAYS_MANUAL = 10
export const CLOSE_DAYS_AUTOMATED = 2

// Fixed seed → reproducible-but-organic data.
export const DATA_SEED = 20260628

// Conversational analytics model.
export const ANTHROPIC_MODEL = 'claude-sonnet-4-6'

export const SOURCES = [
  { id: 'aodb', label: 'AODB', sub: 'RabbitMQ' },
  { id: 'pos', label: 'StoreSense', sub: 'Retail POS' },
  { id: 'sap', label: 'SAP S/4HANA', sub: 'Finance' },
  { id: 'sftp', label: 'SFTP files', sub: 'Daily drops' },
] as const

export const RETAIL_CATEGORIES = ['F&B', 'Duty-free', 'Convenience'] as const
export type RetailCategory = (typeof RETAIL_CATEGORIES)[number]

export const CHARGE_TYPES = [
  'Landing fees',
  'Aero charges',
  'Concession revenue',
] as const
export type ChargeType = (typeof CHARGE_TYPES)[number]

// Local reporting currency.
export const CURRENCY = 'MYR'
export const CURRENCY_SYMBOL = 'RM'
