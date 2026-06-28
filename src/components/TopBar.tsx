import {
  AIRPORT_GROUP_NAME,
  AIRPORT_GROUP_SHORT,
} from '../data/constants'
import { useApp } from '../state/AppContext'
import { Pill } from './ui'

export function TopBar() {
  const { mode, freshnessLabel, staleDateLabel } = useApp()
  const automated = mode === 'automated'
  return (
    <header className="sticky top-0 z-30 border-b border-rule bg-paper/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-6 py-3">
        <div className="flex items-center gap-5">
          <div className="flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 bg-accent" />
            <span className="text-[15px] font-semibold tracking-tight text-ink">
              devx<span className="text-muted-2"> </span>labs
            </span>
          </div>
          <div className="hidden h-5 w-px bg-rule sm:block" />
          <div className="hidden flex-col leading-tight sm:flex">
            <span className="text-[12.5px] font-medium text-ink-2">
              {AIRPORT_GROUP_NAME}
            </span>
            <span className="mono text-[10px] uppercase tracking-wider text-muted-2">
              {AIRPORT_GROUP_SHORT} · Data &amp; Analytics Platform · in partnership with Google Cloud
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden flex-col items-end leading-tight md:flex">
            <span
              className={`mono text-[11.5px] ${automated ? 'text-ink-2' : 'text-warn'}`}
            >
              {automated ? freshnessLabel : staleDateLabel}
            </span>
            <span className="mono text-[10px] uppercase tracking-wider text-muted-2">
              {automated ? 'Automated daily pipeline' : 'Manual Excel consolidation'}
            </span>
          </div>
          {automated ? (
            <Pill tone="ok">
              <span className="live-dot inline-block h-1.5 w-1.5 rounded-full bg-ok" />
              Live · Daily
            </Pill>
          ) : (
            <Pill tone="warn">Stale · ~1 wk lag</Pill>
          )}
        </div>
      </div>
    </header>
  )
}
