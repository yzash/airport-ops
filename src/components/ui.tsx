import type { ReactNode } from 'react'

export function Pill({
  children,
  tone = 'ok',
}: {
  children: ReactNode
  tone?: 'ok' | 'warn' | 'muted'
}) {
  const tones = {
    ok: 'text-ok border-ok/30 bg-ok/5',
    warn: 'text-warn border-warn/30 bg-warn/5',
    muted: 'text-muted border-rule bg-paper-3',
  }
  return (
    <span
      className={`pill mono inline-flex items-center gap-1.5 border px-2.5 py-1 text-[10.5px] font-medium uppercase tracking-wider ${tones[tone]}`}
    >
      {children}
    </span>
  )
}

export function Section({
  title,
  accentWord,
  desc,
  right,
  children,
}: {
  title: string
  accentWord?: string
  desc?: string
  right?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="border-t border-rule bg-paper">
      <header className="flex items-end justify-between gap-4 px-6 pt-6 pb-4">
        <div>
          <h2 className="text-[19px] font-semibold leading-tight tracking-tight text-ink">
            {title} {accentWord && <span className="serif-accent">{accentWord}</span>}
          </h2>
          {desc && <p className="mt-1 max-w-2xl text-[13px] leading-snug text-muted">{desc}</p>}
        </div>
        {right}
      </header>
      <div className="px-6 pb-6">{children}</div>
    </section>
  )
}

export function StatCallout({
  label,
  value,
  delta,
  deltaTone,
  sub,
}: {
  label: string
  value: string
  delta?: string
  deltaTone?: 'ok' | 'warn' | 'muted'
  sub?: string
}) {
  const tone =
    deltaTone === 'warn' ? 'text-warn' : deltaTone === 'ok' ? 'text-ok' : 'text-muted'
  return (
    <div className="flex flex-col gap-2 border-l border-rule pl-4 first:border-l-0 first:pl-0">
      <div className="label">{label}</div>
      <div className="num text-[34px] font-semibold leading-none text-ink">{value}</div>
      <div className="flex items-baseline gap-2">
        {delta && <span className={`mono text-[12px] font-medium ${tone}`}>{delta}</span>}
        {sub && <span className="text-[12px] text-muted-2">{sub}</span>}
      </div>
    </div>
  )
}

export function CardGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-px border border-rule bg-rule md:grid-cols-2">{children}</div>
}

export function ChartFrame({
  title,
  note,
  children,
  full,
}: {
  title: string
  note?: ReactNode
  children: ReactNode
  full?: boolean
}) {
  return (
    <div className={`bg-paper p-5 ${full ? 'md:col-span-2' : ''}`}>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h3 className="text-[13.5px] font-semibold tracking-tight text-ink-2">{title}</h3>
        {note && <div className="mono text-[11px] text-muted-2">{note}</div>}
      </div>
      {children}
    </div>
  )
}
