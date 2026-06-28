import { useState } from 'react'
import { AskBar } from './components/AskBar'
import { BeforeAfterToggle } from './components/BeforeAfterToggle'
import { Pipeline } from './components/Pipeline'
import { TopBar } from './components/TopBar'
import { Pill } from './components/ui'
import {
  AIRPORT_GROUP_NAME,
  MANUAL_NEXT_REFRESH,
} from './data/constants'
import { getDataset } from './data/store'
import { FinanceDashboard } from './dashboards/FinanceDashboard'
import { OpsDashboard } from './dashboards/OpsDashboard'
import { RevenueDashboard } from './dashboards/RevenueDashboard'
import { fmtInt } from './lib/format'
import { AppProvider, useApp } from './state/AppContext'

type Tab = 'ops' | 'revenue' | 'finance'
const TABS: { id: Tab; label: string; audience: string }[] = [
  { id: 'ops', label: 'Operations', audience: 'Exec Ops' },
  { id: 'revenue', label: 'Commercial', audience: 'Commercial' },
  { id: 'finance', label: 'Finance', audience: 'Finance' },
]

function Shell() {
  const [tab, setTab] = useState<Tab>('ops')
  const { mode, staleDateLabel } = useApp()
  const manual = mode === 'manual'

  return (
    <div className="min-h-full bg-paper-2 text-ink">
      <TopBar />
      <main className="mx-auto max-w-[1240px] border-x border-rule bg-paper-2">
        <BeforeAfterToggle />
        <Pipeline />

        {/* Dashboard tabs */}
        <nav className="sticky top-[57px] z-20 flex items-center gap-px border-y border-rule bg-paper">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`group flex flex-col items-start gap-0.5 px-6 py-3 transition-colors ${
                tab === t.id ? 'bg-paper' : 'bg-paper-2 hover:bg-paper'
              }`}
            >
              <span
                className={`text-[14px] font-semibold tracking-tight ${
                  tab === t.id ? 'text-accent' : 'text-muted'
                }`}
              >
                {t.label}
              </span>
              <span className="mono text-[10px] uppercase tracking-wider text-muted-2">
                {t.audience}
              </span>
            </button>
          ))}
          <div className="ml-auto hidden pr-6 md:block">
            {manual ? (
              <Pill tone="warn">Stale view</Pill>
            ) : (
              <Pill tone="ok">
                <span className="live-dot inline-block h-1.5 w-1.5 rounded-full bg-ok" />
                Live
              </Pill>
            )}
          </div>
        </nav>

        {/* Stale banner (manual mode) */}
        {manual && (
          <div className="flex flex-wrap items-center gap-3 border-b border-warn/30 bg-warn/5 px-6 py-3">
            <Pill tone="warn">Manual cycle</Pill>
            <span className="mono text-[12px] text-warn">
              {staleDateLabel} · hand-consolidated in Excel · next refresh {MANUAL_NEXT_REFRESH}
            </span>
            <span className="mono ml-auto hidden text-[11px] text-muted-2 sm:inline">
              Flip “Automated platform” above to refresh →
            </span>
          </div>
        )}

        {/* Dashboard body — veiled/stale in manual mode */}
        <div className={manual ? 'stale-veil pointer-events-none select-none' : 'fresh-veil'}>
          {tab === 'ops' && <OpsDashboard />}
          {tab === 'revenue' && <RevenueDashboard />}
          {tab === 'finance' && <FinanceDashboard />}
        </div>

        <AskBar />
        <Footer />
      </main>
    </div>
  )
}

function Footer() {
  const ds = getDataset()
  return (
    <footer className="border-t border-rule bg-paper px-6 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2 w-2 bg-accent" />
          <span className="text-[12.5px] text-muted">
            <span className="font-medium text-ink-2">devx labs</span> — prototype for{' '}
            {AIRPORT_GROUP_NAME}. Synthetic data, generated locally.
          </span>
        </div>
        <span className="mono text-[10.5px] uppercase tracking-wider text-muted-2">
          {fmtInt(ds.meta.totalRecords)} records · {ds.meta.days.length} days · 3 stations · in
          partnership with Google Cloud
        </span>
      </div>
    </footer>
  )
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  )
}
