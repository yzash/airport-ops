import { CURRENCY_SYMBOL } from '../data/constants'

export function fmtInt(n: number): string {
  return Math.round(n).toLocaleString('en-US')
}

export function fmtMoney(n: number, opts: { compact?: boolean } = {}): string {
  if (opts.compact && Math.abs(n) >= 1_000_000)
    return `${CURRENCY_SYMBOL} ${(n / 1_000_000).toFixed(2)}M`
  if (opts.compact && Math.abs(n) >= 1_000)
    return `${CURRENCY_SYMBOL} ${(n / 1_000).toFixed(1)}k`
  return `${CURRENCY_SYMBOL} ${n.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`
}

export function fmtMoney2(n: number): string {
  return `${CURRENCY_SYMBOL} ${n.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function fmtPct(n: number, digits = 1): string {
  return `${(n * 100).toFixed(digits)}%`
}

export function fmtPctDelta(n: number, digits = 1): string {
  const v = (n * 100).toFixed(digits)
  return `${n >= 0 ? '+' : ''}${v} pp`
}

export function fmtDate(iso: string): string {
  const d = new Date(iso + 'T00:00:00Z')
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC',
  })
}

export function fmtDateLong(iso: string): string {
  const d = new Date(iso + 'T00:00:00Z')
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
}
