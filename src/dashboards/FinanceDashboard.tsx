import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { CategoryBars } from '../components/charts'
import { CardGrid, ChartFrame, Pill, Section, StatCallout } from '../components/ui'
import { CLOSE_DAYS_MANUAL } from '../data/constants'
import {
  closeProgress,
  financeExceptions,
  financeKpis,
  lastNDays,
  reconciliationByStation,
  REPORT_WINDOW,
  revenueByChargeType,
} from '../data/store'
import { fmtDate, fmtMoney, fmtPct } from '../lib/format'

export function FinanceDashboard() {
  const range = lastNDays(REPORT_WINDOW)
  const k = financeKpis(range)

  const recon = reconciliationByStation(range).map((d) => ({
    station: d.station,
    Billed: Math.round(d.billed),
    'AODB-triggered': Math.round(d.aodbTriggered),
  }))
  const byCharge = revenueByChargeType(range)
    .map((d) => ({ chargeType: d.chargeType, billed: Math.round(d.billed) }))
    .sort((a, b) => b.billed - a.billed)
  const steps = closeProgress()
  const exceptions = financeExceptions(range)

  return (
    <Section
      title="Finance"
      accentWord="close"
      desc="SAP billing reconciled against AODB-triggered charges, with month-end close compressed from weeks to days."
      right={
        <span className="mono hidden text-[11px] text-muted-2 sm:inline">
          Finance Mart · refreshed today 06:00
        </span>
      }
    >
      <div className="mb-6 grid grid-cols-2 gap-6 border-b border-rule pb-6 md:grid-cols-4">
        <StatCallout
          label="Total billed · 30d"
          value={fmtMoney(k.totalBilled, { compact: true })}
          sub="all charge types"
        />
        <StatCallout label="Auto-reconciled" value={fmtPct(k.reconciledPct)} sub="of billing lines" />
        <StatCallout
          label="Days to close"
          value={`~${k.daysToClose}`}
          delta={`−${CLOSE_DAYS_MANUAL - k.daysToClose} days`}
          deltaTone="ok"
          sub={`from ~${CLOSE_DAYS_MANUAL} manual`}
        />
        <StatCallout
          label="Exceptions"
          value={String(k.exceptions)}
          delta={k.exceptions ? 'review' : 'clear'}
          deltaTone={k.exceptions ? 'warn' : 'ok'}
          sub="flagged for sign-off"
        />
      </div>

      <CardGrid>
        <ChartFrame
          title="SAP billing vs AODB-triggered charges"
          note="reconciliation · 30d"
          full
        >
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={recon} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
              <CartesianGrid stroke="#F0F0F0" vertical={false} />
              <XAxis
                dataKey="station"
                tick={{ fontSize: 11, fill: '#8A8F96', fontFamily: 'JetBrains Mono, monospace' }}
                axisLine={{ stroke: '#E5E5E5' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#8A8F96', fontFamily: 'JetBrains Mono, monospace' }}
                axisLine={{ stroke: '#E5E5E5' }}
                tickLine={false}
                width={50}
                tickFormatter={(v) =>
                  v >= 1_000_000
                    ? `${(v / 1_000_000).toFixed(1)}M`
                    : v >= 1_000
                      ? `${Math.round(v / 1_000)}k`
                      : String(v)
                }
              />
              <Tooltip
                cursor={{ fill: '#FAFAF8' }}
                formatter={(v: number) => fmtMoney(v, { compact: true })}
                contentStyle={{
                  border: '1px solid #E5E5E5',
                  borderRadius: 0,
                  fontFamily: 'Inter Tight, sans-serif',
                  fontSize: 12,
                }}
              />
              <Legend wrapperStyle={{ fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }} />
              <Bar dataKey="AODB-triggered" fill="#1A1A1A" maxBarSize={36} isAnimationActive={false} />
              <Bar dataKey="Billed" fill="#1E6FFF" maxBarSize={36} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
          {exceptions.map((e) => (
            <div
              key={e.date + e.station}
              className="mt-3 flex items-center justify-between gap-3 border border-warn/30 bg-warn/5 px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <Pill tone="warn">Exception</Pill>
                <span className="text-[13px] text-ink">
                  {fmtDate(e.date)} · {e.station} — {e.exception}
                </span>
              </div>
              <span className="num text-[13px] font-medium text-warn">
                {fmtMoney(e.aodbTriggered - e.billed)} gap
              </span>
            </div>
          ))}
        </ChartFrame>

        <ChartFrame title="Month-end close progress" note="June 2026 · in-progress">
          <ol className="divide-y divide-rule-2 border border-rule">
            {steps.map((s, i) => (
              <li key={i} className="flex items-center gap-3 px-4 py-3">
                <span
                  className={`flex h-5 w-5 items-center justify-center text-[11px] ${
                    s.done ? 'bg-ok/10 text-ok' : 'border border-rule text-muted-2'
                  }`}
                >
                  {s.done ? '✓' : i + 1}
                </span>
                <span className={`text-[13px] ${s.done ? 'text-ink-2' : 'text-muted'}`}>
                  {s.step}
                </span>
                <span className="mono ml-auto text-[10.5px] uppercase tracking-wider text-muted-2">
                  {s.done ? 'done' : 'pending'}
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-[12px] text-muted">
            Close now lands in <span className="font-medium text-ok">~2 days</span> — down from
            ~10 under the manual Excel process.
          </p>
        </ChartFrame>

        <ChartFrame title="Revenue by charge type" note="billed · 30d">
          <CategoryBars
            data={byCharge}
            xKey="chargeType"
            valueFormat="money"
            series={[{ key: 'billed', label: 'Billed' }]}
          />
        </ChartFrame>
      </CardGrid>
    </Section>
  )
}
