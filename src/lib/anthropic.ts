import { ANTHROPIC_MODEL, STATIONS } from '../data/constants'
import { fallbackAnswer } from './fallback'
import {
  executeQuery,
  lowLoadFactorAnswer,
  type AnswerResult,
  type ChartType,
  type Dimension,
  type Metric,
  type QuerySpec,
  type TimeRange,
} from './query'

const API_KEY = import.meta.env.VITE_ANTHROPIC_API_KEY as string | undefined

export function hasApiKey(): boolean {
  return !!API_KEY && API_KEY.trim().length > 0
}

const METRICS: Metric[] = [
  'load_factor',
  'passengers',
  'flights',
  'on_time',
  'retail_revenue',
  'spend_per_pax',
  'retail_yield',
  'days_to_close',
  'reconciled_pct',
  'billed',
  'exceptions',
]
const DIMENSIONS: Dimension[] = ['time', 'station', 'category', 'hour', 'charge_type', 'none']
const TIME_RANGES: TimeRange[] = ['today', 'last_week', 'last_month', 'last_30_days', 'all']
const CHARTS: ChartType[] = ['line', 'area', 'stacked_area', 'bar', 'number', 'list']

const SCHEMA_PROMPT = `You translate an airport operator's plain-English analytics question into a single JSON query spec over an in-memory dataset. Reply with ONLY the JSON object, no prose, no code fences.

The dataset covers ~90 days for ${STATIONS.length} stations: ${STATIONS.map(
  (s) => `${s.code} (${s.name}${s.kind === 'hub' ? ', main international hub' : ', regional'})`,
).join('; ')}. It joins flights/passengers (Ops), retail POS (Revenue), and SAP billing (Finance).

Return JSON with exactly these keys:
- "metric": one of ${METRICS.join(', ')}
- "dimension": one of ${DIMENSIONS.join(', ')}  (how to break it down; use "time" for trends, "hour" for time-of-day, "none" for a single number)
- "station": a station code (${STATIONS.map((s) => s.code).join(', ')}) or "all"
- "timeRange": one of ${TIME_RANGES.join(', ')}
- "chartType": one of ${CHARTS.join(', ')}

Guidance: spend-per-passenger by time of day → metric spend_per_pax, dimension hour, chartType area. domestic vs international → metric passengers, dimension time, chartType stacked_area. best retail station → metric retail_yield, dimension station, bar. month-end close duration → metric days_to_close, bar. reconciliation problems → metric exceptions, list.`

function isAnomalyQuestion(q: string): boolean {
  const s = q.toLowerCase()
  return (
    /(load|factor)/.test(s) &&
    /(low|unusual|anomal|dip|worst|strange|odd|problem)/.test(s)
  )
}

function validateSpec(raw: unknown): QuerySpec | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  const metric = o.metric as Metric
  const dimension = o.dimension as Dimension
  const timeRange = o.timeRange as TimeRange
  const chartType = o.chartType as ChartType
  let station = (o.station as string) ?? 'all'
  if (!METRICS.includes(metric)) return null
  if (!DIMENSIONS.includes(dimension)) return null
  if (!TIME_RANGES.includes(timeRange)) return null
  if (!CHARTS.includes(chartType)) return null
  if (station !== 'all' && !STATIONS.some((s) => s.code === station)) station = 'all'
  return { metric, dimension, station, timeRange, chartType }
}

async function askClaude(question: string): Promise<QuerySpec | null> {
  if (!hasApiKey()) return null
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': API_KEY as string,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: ANTHROPIC_MODEL,
        max_tokens: 256,
        system: SCHEMA_PROMPT,
        messages: [{ role: 'user', content: question }],
      }),
    })
    if (!res.ok) return null
    const json = await res.json()
    const text: string =
      json?.content?.find((c: { type: string }) => c.type === 'text')?.text ?? ''
    const match = text.match(/\{[\s\S]*\}/)
    if (!match) return null
    return validateSpec(JSON.parse(match[0]))
  } catch {
    return null
  }
}

export interface AskOutcome extends AnswerResult {
  // True when the live Claude path could not be used at all.
  usedFallback: boolean
}

/**
 * Orchestrates the conversational query: tries Claude first (if a key is set),
 * falls back to deterministic keyword matching, and always returns something.
 */
export async function ask(question: string): Promise<AskOutcome> {
  // The anomaly question gets its dedicated, polished answer on either path.
  const anomaly = isAnomalyQuestion(question)

  const spec = await askClaude(question)
  if (spec) {
    const result = anomaly ? lowLoadFactorAnswer('claude') : executeQuery(spec, 'claude')
    return { ...result, usedFallback: false }
  }

  const fb = fallbackAnswer(question)
  if (fb) return { ...fb, usedFallback: true }

  // Last-resort graceful default so the demo never shows an error.
  const def = executeQuery(
    {
      metric: 'load_factor',
      dimension: 'station',
      station: 'all',
      timeRange: 'last_30_days',
      chartType: 'bar',
    },
    'fallback',
  )
  return {
    ...def,
    headline:
      "Here's a group-wide load-factor snapshot. Try one of the suggested questions for a sharper answer.",
    usedFallback: true,
  }
}
