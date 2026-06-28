import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { fmtInt, fmtMoney, fmtMoney2 } from '../lib/format'

const GRID = '#F0F0F0'
const AXIS = '#8A8F96'
const ACCENT = '#1E6FFF'
const INK2 = '#1A1A1A'

export type ValueFormat = 'money' | 'money2' | 'pct' | 'int'

function fmt(v: number, f?: ValueFormat): string {
  switch (f) {
    case 'money':
      return fmtMoney(v, { compact: true })
    case 'money2':
      return fmtMoney2(v)
    case 'pct':
      return `${v.toFixed(1)}%`
    default:
      return fmtInt(v)
  }
}

// Compact, narrow tick labels so wide values never clip against the axis.
function axisFmt(v: number, f?: ValueFormat): string {
  switch (f) {
    case 'pct':
      return `${Math.round(v)}%`
    case 'money2':
      // Bare number (no symbol/space) — title and tooltip carry the unit.
      return v >= 10 ? String(Math.round(v)) : v.toFixed(1)
    case 'money':
    case 'int':
    default: {
      const abs = Math.abs(v)
      if (abs >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`
      if (abs >= 1_000) return `${Math.round(v / 1_000)}k`
      return String(Math.round(v))
    }
  }
}

const axisProps = {
  tick: { fontSize: 11, fill: AXIS, fontFamily: 'JetBrains Mono, monospace' },
  axisLine: { stroke: '#E5E5E5' },
  tickLine: false as const,
}

function ChartTooltip({
  active,
  payload,
  label,
  valueFormat,
}: {
  active?: boolean
  payload?: Array<{ name: string; value: number; color: string }>
  label?: string
  valueFormat?: ValueFormat
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="border border-rule bg-paper px-3 py-2 shadow-card">
      <div className="mono mb-1 text-[10.5px] uppercase tracking-wider text-muted-2">{label}</div>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2 text-[12px]">
          <span className="inline-block h-2 w-2" style={{ background: p.color }} />
          <span className="text-muted">{p.name}</span>
          <span className="num ml-auto font-medium text-ink">{fmt(p.value, valueFormat)}</span>
        </div>
      ))}
    </div>
  )
}

export interface SeriesDef {
  key: string
  label: string
  color?: string
}

interface BaseProps {
  data: Array<Record<string, string | number>>
  xKey: string
  series: SeriesDef[]
  valueFormat?: ValueFormat
  height?: number
}

const tip = (valueFormat?: ValueFormat) => (
  <Tooltip
    cursor={{ stroke: '#E5E5E5' }}
    content={<ChartTooltip valueFormat={valueFormat} />}
  />
)

export function TrendLine({ data, xKey, series, valueFormat, height = 220 }: BaseProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey={xKey} {...axisProps} minTickGap={28} />
        <YAxis {...axisProps} width={50} tickFormatter={(v) => axisFmt(v, valueFormat)} />
        {tip(valueFormat)}
        {series.map((s) => (
          <Line
            key={s.key}
            type="monotone"
            isAnimationActive={false}
            dataKey={s.key}
            name={s.label}
            stroke={s.color ?? ACCENT}
            strokeWidth={1.75}
            dot={false}
            activeDot={{ r: 3, fill: s.color ?? ACCENT }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}

export function TrendArea({ data, xKey, series, valueFormat, height = 220 }: BaseProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey={xKey} {...axisProps} minTickGap={28} />
        <YAxis {...axisProps} width={50} tickFormatter={(v) => axisFmt(v, valueFormat)} />
        {tip(valueFormat)}
        {series.map((s) => (
          <Area
            key={s.key}
            type="monotone"
            isAnimationActive={false}
            dataKey={s.key}
            name={s.label}
            stroke={s.color ?? ACCENT}
            strokeWidth={1.75}
            fill={s.color ?? ACCENT}
            fillOpacity={0.08}
            dot={false}
            activeDot={{ r: 3, fill: s.color ?? ACCENT }}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function StackedArea({ data, xKey, series, valueFormat, height = 220 }: BaseProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey={xKey} {...axisProps} minTickGap={28} />
        <YAxis {...axisProps} width={50} tickFormatter={(v) => axisFmt(v, valueFormat)} />
        {tip(valueFormat)}
        {series.map((s) => (
          <Area
            key={s.key}
            type="monotone"
            isAnimationActive={false}
            stackId="1"
            dataKey={s.key}
            name={s.label}
            stroke={s.color ?? ACCENT}
            strokeWidth={1.25}
            fill={s.color ?? ACCENT}
            fillOpacity={s.color === INK2 ? 0.1 : 0.16}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function CategoryBars({
  data,
  xKey,
  series,
  valueFormat,
  height = 220,
  highlightKey,
  highlightValue,
}: BaseProps & { highlightKey?: string; highlightValue?: string }) {
  const s = series[0]
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey={xKey} {...axisProps} interval={0} minTickGap={0} />
        <YAxis {...axisProps} width={50} tickFormatter={(v) => axisFmt(v, valueFormat)} />
        {tip(valueFormat)}
        <Bar dataKey={s.key} name={s.label} maxBarSize={64} isAnimationActive={false}>
          {data.map((row, i) => {
            const isHi =
              (highlightKey && String(row[xKey]) === highlightKey) ||
              (highlightValue !== undefined && String(row[highlightValue]) === '1')
            return <Cell key={i} fill={isHi ? '#C0392B' : (s.color ?? ACCENT)} />
          })}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
