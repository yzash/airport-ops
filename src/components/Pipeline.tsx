import { useEffect, useRef, useState } from 'react'
import { DAILY_REFRESH_TIME, SOURCES } from '../data/constants'
import { getDataset } from '../data/store'
import { useApp } from '../state/AppContext'
import { fmtInt } from '../lib/format'
import { Pill } from './ui'

const STAGES = [
  { id: 'ingest', label: 'Ingest', sub: 'land raw' },
  { id: 'bronze', label: 'Bronze', sub: 'raw, typed' },
  { id: 'silver', label: 'Silver', sub: 'cleaned, joined' },
  { id: 'gold', label: 'Gold', sub: 'marts' },
] as const

const RUN_MS = 5200

export function Pipeline() {
  const { setMode, pipelineRun, setPipelineRun } = useApp()
  const total = getDataset().meta.totalRecords
  const [progress, setProgress] = useState(pipelineRun ? 1 : 0)
  const [running, setRunning] = useState(false)
  const raf = useRef<number | null>(null)
  const start = useRef<number>(0)

  useEffect(() => () => void (raf.current && cancelAnimationFrame(raf.current)), [])

  function run() {
    if (running) return
    setMode('automated')
    setRunning(true)
    setProgress(0)
    start.current = performance.now()
    const tick = (now: number) => {
      const p = Math.min(1, (now - start.current) / RUN_MS)
      setProgress(p)
      if (p < 1) {
        raf.current = requestAnimationFrame(tick)
      } else {
        setRunning(false)
        setPipelineRun(true)
      }
    }
    raf.current = requestAnimationFrame(tick)
  }

  // Stage i becomes "active" then "done" as the wave passes through it.
  const stageState = (i: number): 'idle' | 'active' | 'done' => {
    const span = 1 / (STAGES.length + 1)
    const enter = (i + 0.5) * span
    const exit = (i + 1.5) * span
    if (progress >= exit) return 'done'
    if (progress >= enter) return 'active'
    return 'idle'
  }

  const done = progress >= 1
  const processed = Math.round(total * Math.min(1, progress * 1.05))

  return (
    <section className="border-t border-rule bg-paper">
      <div className="flex flex-col gap-2 px-6 pt-6 pb-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-[19px] font-semibold tracking-tight text-ink">
            Daily pipeline <span className="serif-accent">run</span>
          </h2>
          <p className="mt-1 max-w-2xl text-[13px] text-muted">
            Medallion architecture — sources land in Bronze, are cleaned and joined in Silver, and
            published as Gold marts. One scheduled run a day; no third party in the loop.
          </p>
        </div>
        <button
          onClick={run}
          disabled={running}
          className="mono w-fit border border-accent bg-accent px-4 py-2.5 text-[11.5px] uppercase tracking-wider text-paper transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {running ? 'Running…' : done ? 'Re-run daily pipeline' : 'Run daily pipeline'}
        </button>
      </div>

      <div className="px-6 pb-6">
        <div className="flex items-stretch gap-2 overflow-x-auto border border-rule bg-paper-2 p-4">
          {/* Sources */}
          <div className="flex min-w-[150px] flex-col justify-center gap-1.5 pr-2">
            <div className="label mb-1">Sources</div>
            {SOURCES.map((s) => (
              <div key={s.id} className="flex items-baseline justify-between gap-2">
                <span className="text-[12px] font-medium text-ink-2">{s.label}</span>
                <span className="mono text-[10px] text-muted-2">{s.sub}</span>
              </div>
            ))}
          </div>

          <Arrow active={progress > 0.05} />

          {/* Stages */}
          {STAGES.map((stage, i) => {
            const st = stageState(i)
            const target =
              stage.id === 'ingest'
                ? total
                : stage.id === 'bronze'
                  ? total
                  : stage.id === 'silver'
                    ? Math.round(total * 0.94)
                    : Math.round(total * 0.32)
            const count = Math.round(target * Math.min(1, Math.max(0, (progress - i * 0.16) * 3)))
            return (
              <div key={stage.id} className="flex items-stretch gap-2">
                <div
                  className={`flex min-w-[132px] flex-col justify-between border p-3 transition-colors ${
                    st === 'done'
                      ? 'border-ok/40 bg-ok/5'
                      : st === 'active'
                        ? 'border-accent bg-accent-soft'
                        : 'border-rule bg-paper'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-semibold text-ink">{stage.label}</span>
                    {st === 'done' ? (
                      <span className="text-ok">✓</span>
                    ) : st === 'active' ? (
                      <span className="live-dot inline-block h-1.5 w-1.5 rounded-full bg-accent" />
                    ) : null}
                  </div>
                  <span className="label mt-0.5">{stage.sub}</span>
                  <span className="num mt-3 text-[18px] font-semibold tabular-nums text-ink-2">
                    {fmtInt(count)}
                  </span>
                  <span className="mono text-[9.5px] uppercase tracking-wider text-muted-2">rows</span>
                </div>
                {i < STAGES.length - 1 && <Arrow active={progress > (i + 1) * 0.16} />}
              </div>
            )
          })}

          <Arrow active={progress > 0.82} />

          {/* Dashboards */}
          <div
            className={`flex min-w-[124px] flex-col justify-center border p-3 transition-colors ${
              done ? 'border-accent bg-accent-soft' : 'border-rule bg-paper'
            }`}
          >
            <span className="text-[13px] font-semibold text-ink">Dashboards</span>
            <span className="label mt-0.5">Ops · Rev · Fin</span>
            <span className="mono mt-3 text-[11px] text-muted-2">
              {done ? 'refreshed' : 'awaiting run'}
            </span>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          {done ? (
            <>
              <Pill tone="ok">Pipeline complete</Pill>
              <span className="mono text-[12px] text-ink-2">
                {fmtInt(processed)} records processed · dashboards refreshed · today {DAILY_REFRESH_TIME}
              </span>
            </>
          ) : running ? (
            <span className="mono text-[12px] text-accent">
              Processing {fmtInt(processed)} / {fmtInt(total)} records…
            </span>
          ) : (
            <span className="mono text-[12px] text-muted-2">
              Idle · last successful run today {DAILY_REFRESH_TIME}
            </span>
          )}
        </div>
      </div>
    </section>
  )
}

function Arrow({ active }: { active: boolean }) {
  return (
    <div className="relative flex w-7 items-center justify-center self-center">
      <div className={`h-px w-full ${active ? 'bg-accent' : 'bg-rule'}`} />
      {active && (
        <span
          className="absolute left-0 h-1.5 w-1.5 rounded-full bg-accent"
          style={{ ['--flow-distance' as string]: '24px', animation: 'flowDot 0.9s linear infinite' }}
        />
      )}
    </div>
  )
}
