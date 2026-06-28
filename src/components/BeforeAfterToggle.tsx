import {
  CLOSE_DAYS_AUTOMATED,
  CLOSE_DAYS_MANUAL,
  MANUAL_LAG_DAYS,
  MANUAL_NEXT_REFRESH,
} from '../data/constants'
import { useApp } from '../state/AppContext'

export function BeforeAfterToggle() {
  const { mode, setMode } = useApp()
  const automated = mode === 'automated'
  return (
    <div className="border-b border-rule bg-paper-3">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-5 px-6 py-7 md:flex-row md:items-center md:justify-between">
        <div className="max-w-xl">
          <div className="label mb-2">The pitch, in one switch</div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-tight text-ink">
            The same numbers, <span className="serif-accent">automated daily</span>, owned
            in-house.
          </h1>
          <p className="mt-2 text-[13.5px] leading-snug text-muted">
            {automated
              ? 'Same-day fresh, consolidated across flights, retail and finance, queryable in plain English — no analyst in the loop.'
              : `Today: CSV exports hand-consolidated in Excel, dashboards owned by a third party, a ${MANUAL_LAG_DAYS}-day reporting lag. Flip the switch.`}
          </p>
        </div>

        <div className="flex flex-col items-start gap-3 md:items-end">
          <div className="inline-flex border border-rule bg-paper p-1">
            <button
              onClick={() => setMode('manual')}
              className={`mono px-4 py-2 text-[11.5px] uppercase tracking-wider transition-colors ${
                !automated ? 'bg-ink text-paper' : 'text-muted hover:text-ink'
              }`}
            >
              Manual cycle
            </button>
            <button
              onClick={() => setMode('automated')}
              className={`mono px-4 py-2 text-[11.5px] uppercase tracking-wider transition-colors ${
                automated ? 'bg-accent text-paper' : 'text-muted hover:text-ink'
              }`}
            >
              Automated platform
            </button>
          </div>
          <div className="mono text-[11px] text-muted-2">
            {automated ? (
              <span className="text-ok">Refreshed today 06:00 · next refresh in 24h</span>
            ) : (
              <span className="text-warn">Next manual refresh: {MANUAL_NEXT_REFRESH}</span>
            )}
            {' · '}
            close {automated ? `~${CLOSE_DAYS_AUTOMATED}d` : `~${CLOSE_DAYS_MANUAL}d`}
          </div>
        </div>
      </div>
    </div>
  )
}
