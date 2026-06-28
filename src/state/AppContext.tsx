import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import {
  DAILY_REFRESH_TIME,
  DEMO_TODAY,
  MANUAL_LAG_DAYS,
} from '../data/constants'
import { fmtDateLong } from '../lib/format'

export type Mode = 'manual' | 'automated'

interface AppState {
  mode: Mode
  setMode: (m: Mode) => void
  /** True once the pipeline animation has completed at least once. */
  pipelineRun: boolean
  setPipelineRun: (v: boolean) => void
  freshnessLabel: string
  staleDateLabel: string
}

const Ctx = createContext<AppState | null>(null)

function staleDate(): string {
  const d = new Date(DEMO_TODAY + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() - MANUAL_LAG_DAYS)
  return d.toISOString().slice(0, 10)
}

export function AppProvider({ children }: { children: ReactNode }) {
  // Default to manual on load so the rep can flip it live (PRD 6.2).
  const [mode, setMode] = useState<Mode>('manual')
  const [pipelineRun, setPipelineRun] = useState(false)

  const value = useMemo<AppState>(
    () => ({
      mode,
      setMode,
      pipelineRun,
      setPipelineRun,
      freshnessLabel: `Last refreshed: today ${DAILY_REFRESH_TIME}`,
      staleDateLabel: `Data as of ${fmtDateLong(staleDate())} — ${MANUAL_LAG_DAYS} days ago`,
    }),
    [mode, pipelineRun],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useApp(): AppState {
  const v = useContext(Ctx)
  if (!v) throw new Error('useApp must be used within AppProvider')
  return v
}
