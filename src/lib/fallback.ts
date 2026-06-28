import { HUB } from '../data/constants'
import { executeQuery, lowLoadFactorAnswer, type AnswerResult, type QuerySpec } from './query'

// Deterministic keyword-matching fallback. Works with NO API key and NO
// network — covers the obvious demo asks so the rep is never stranded.
interface Rule {
  // All listed keyword groups must match (each group = OR of synonyms).
  needs: string[][]
  spec?: QuerySpec
  special?: 'low_load_factor'
}

const RULES: Rule[] = [
  // "Were there any days with unusually low load factor?"
  {
    needs: [['low', 'unusual', 'anomal', 'dip', 'worst'], ['load', 'factor']],
    special: 'low_load_factor',
  },
  // "What was load factor at the main hub last week?"
  {
    needs: [['load', 'factor'], ['hub', 'main', HUB.code.toLowerCase(), 'week']],
    spec: {
      metric: 'load_factor',
      dimension: 'time',
      station: HUB.code,
      timeRange: 'last_week',
      chartType: 'line',
    },
  },
  // generic load factor
  {
    needs: [['load', 'factor']],
    spec: {
      metric: 'load_factor',
      dimension: 'station',
      station: 'all',
      timeRange: 'last_30_days',
      chartType: 'bar',
    },
  },
  // "Which station has the best retail spend per passenger?" (yield)
  {
    needs: [['yield', 'best', 'which station', 'top station', 'highest'], ['retail', 'spend', 'pax', 'passenger']],
    spec: {
      metric: 'retail_yield',
      dimension: 'station',
      station: 'all',
      timeRange: 'last_30_days',
      chartType: 'bar',
    },
  },
  // hourly spend per passenger
  {
    needs: [['spend', 'spend per'], ['hour', 'hourly', 'time of day', 'curve', 'passenger', 'pax']],
    spec: {
      metric: 'spend_per_pax',
      dimension: 'hour',
      station: 'all',
      timeRange: 'last_30_days',
      chartType: 'area',
    },
  },
  // "Show me domestic vs international passengers this month."
  {
    needs: [['domestic', 'international', 'split'], ['passenger', 'pax']],
    spec: {
      metric: 'passengers',
      dimension: 'time',
      station: 'all',
      timeRange: 'last_month',
      chartType: 'stacked_area',
    },
  },
  // revenue by category
  {
    needs: [['revenue', 'sales'], ['category', 'duty', 'f&b', 'fnb', 'food', 'convenience']],
    spec: {
      metric: 'retail_revenue',
      dimension: 'category',
      station: 'all',
      timeRange: 'last_30_days',
      chartType: 'bar',
    },
  },
  // total retail revenue
  {
    needs: [['retail', 'revenue', 'sales']],
    spec: {
      metric: 'retail_revenue',
      dimension: 'none',
      station: 'all',
      timeRange: 'last_30_days',
      chartType: 'number',
    },
  },
  // "How long is our month-end close taking now vs before?"
  {
    needs: [['close', 'closing'], ['month', 'end', 'long', 'days', 'time', 'now', 'before']],
    spec: {
      metric: 'days_to_close',
      dimension: 'none',
      station: 'all',
      timeRange: 'all',
      chartType: 'bar',
    },
  },
  // reconciliation / exceptions
  {
    needs: [['reconcil', 'mismatch', 'exception', 'discrepan']],
    spec: {
      metric: 'exceptions',
      dimension: 'none',
      station: 'all',
      timeRange: 'all',
      chartType: 'list',
    },
  },
  // billed / charges
  {
    needs: [['billed', 'billing', 'charge', 'landing', 'aero', 'concession']],
    spec: {
      metric: 'billed',
      dimension: 'charge_type',
      station: 'all',
      timeRange: 'last_30_days',
      chartType: 'bar',
    },
  },
  // on-time
  {
    needs: [['on-time', 'on time', 'punctual', 'delay']],
    spec: {
      metric: 'on_time',
      dimension: 'none',
      station: 'all',
      timeRange: 'last_30_days',
      chartType: 'number',
    },
  },
  // passengers total
  {
    needs: [['passenger', 'pax', 'traffic', 'how many']],
    spec: {
      metric: 'passengers',
      dimension: 'time',
      station: 'all',
      timeRange: 'last_month',
      chartType: 'stacked_area',
    },
  },
  // flights
  {
    needs: [['flight', 'movement', 'aircraft']],
    spec: {
      metric: 'flights',
      dimension: 'time',
      station: 'all',
      timeRange: 'last_30_days',
      chartType: 'line',
    },
  },
]

function groupMatches(q: string, group: string[]): boolean {
  return group.some((kw) => q.includes(kw))
}

export function fallbackAnswer(question: string): AnswerResult | null {
  const q = question.toLowerCase()
  for (const rule of RULES) {
    if (rule.needs.every((group) => groupMatches(q, group))) {
      if (rule.special === 'low_load_factor') return lowLoadFactorAnswer('fallback')
      if (rule.spec) return executeQuery(rule.spec, 'fallback')
    }
  }
  return null
}
