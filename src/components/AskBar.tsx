import { useState } from 'react'
import { ask, hasApiKey, type AskOutcome } from '../lib/anthropic'
import type { ChartSpec } from '../lib/query'
import { fmtMoney } from '../lib/format'
import { CategoryBars, StackedArea, TrendArea, TrendLine, type ValueFormat } from './charts'
import { Pill } from './ui'

const SUGGESTIONS = [
  'What was load factor at the main hub last week?',
  'Which station has the best retail spend per passenger?',
  'Show me domestic vs international passengers this month.',
  'How long is our month-end close taking now vs before?',
  'Were there any days with unusually low load factor?',
]

export function AskBar() {
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(false)
  const [answer, setAnswer] = useState<AskOutcome | null>(null)

  async function submit(question: string) {
    const text = question.trim()
    if (!text || loading) return
    setQ(text)
    setLoading(true)
    try {
      setAnswer(await ask(text))
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="border-t border-rule bg-paper-3">
      <div className="px-6 py-7">
        <div className="flex items-center gap-2">
          <div className="label">Ask the platform</div>
          <span className="mono text-[10px] text-muted-2">
            {hasApiKey() ? 'Claude · claude-sonnet-4-6' : 'offline keyword engine'}
          </span>
        </div>
        <p className="mt-1 max-w-2xl text-[13.5px] text-muted">
          Plain-English questions, answered with a sentence and a chart —{' '}
          <span className="serif-accent">no analyst in the loop</span>.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            submit(q)
          }}
          className="mt-4 flex gap-px border border-ink bg-ink"
        >
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="e.g. Which station has the best retail spend per passenger?"
            className="num w-full bg-paper px-4 py-3 text-[14px] text-ink outline-none placeholder:text-muted-2"
          />
          <button
            type="submit"
            disabled={loading}
            className="mono shrink-0 bg-ink px-5 text-[11.5px] uppercase tracking-wider text-paper disabled:opacity-50"
          >
            {loading ? 'Thinking…' : 'Ask'}
          </button>
        </form>

        <div className="mt-3 flex flex-wrap gap-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => submit(s)}
              className="mono border border-rule bg-paper px-3 py-1.5 text-[11px] text-muted transition-colors hover:border-accent hover:text-accent"
            >
              {s}
            </button>
          ))}
        </div>

        {answer && !loading && (
          <div className="fade-up mt-6 border border-rule bg-paper p-5">
            <div className="mb-3 flex items-start justify-between gap-4">
              <p className="max-w-3xl text-[16px] font-medium leading-snug text-ink">
                {answer.headline}
              </p>
              <Pill tone={answer.source === 'claude' ? 'ok' : 'muted'}>
                {answer.source === 'claude' ? 'Claude' : 'Offline'}
              </Pill>
            </div>
            <AnswerChart chart={answer.chart} />
          </div>
        )}
      </div>
    </section>
  )
}

function AnswerChart({ chart }: { chart: ChartSpec }) {
  const vf = chart.valueFormat as ValueFormat | undefined

  if (chart.type === 'number') {
    return (
      <div className="flex items-baseline gap-3 py-4">
        <span className="num text-[44px] font-semibold leading-none text-ink">{chart.big}</span>
        <span className="text-[13px] text-muted">{chart.caption}</span>
      </div>
    )
  }

  if (chart.type === 'list') {
    return (
      <div className="border border-rule">
        {chart.data.length === 0 && (
          <div className="px-4 py-3 text-[13px] text-muted">No exceptions in range.</div>
        )}
        {chart.data.map((row, i) => (
          <div
            key={i}
            className="flex items-center justify-between gap-4 border-b border-rule-2 px-4 py-3 last:border-b-0"
          >
            <div className="flex items-center gap-3">
              <span className="mono text-[11px] text-muted-2">{String(row.date)}</span>
              <span className="mono text-[11px] font-medium text-ink-2">{String(row.station)}</span>
              <span className="text-[13px] text-ink">{String(row.detail)}</span>
            </div>
            {row.gap !== undefined && (
              <span className="num text-[13px] font-medium text-warn">
                {fmtMoney(Number(row.gap))} gap
              </span>
            )}
          </div>
        ))}
      </div>
    )
  }

  const xKey = chart.xKey ?? 'label'
  const series = chart.series ?? []
  if (chart.type === 'line')
    return <TrendLine data={chart.data} xKey={xKey} series={series} valueFormat={vf} />
  if (chart.type === 'area')
    return <TrendArea data={chart.data} xKey={xKey} series={series} valueFormat={vf} />
  if (chart.type === 'stacked_area')
    return <StackedArea data={chart.data} xKey={xKey} series={series} valueFormat={vf} />
  return (
    <CategoryBars
      data={chart.data}
      xKey={xKey}
      series={series}
      valueFormat={vf}
      highlightKey={chart.highlight ? String(chart.highlight.key) : undefined}
      highlightValue={chart.data.some((d) => 'anomaly' in d) ? 'anomaly' : undefined}
    />
  )
}
