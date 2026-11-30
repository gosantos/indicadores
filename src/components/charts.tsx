import { useId, useMemo, useRef, useState } from 'react'
import type { Point } from '#/lib/finance'

export function Sparkline({
  values,
  color,
  width = 120,
  height = 32,
}: {
  values: number[]
  color: string
  width?: number
  height?: number
}) {
  if (values.length < 2) return <svg width={width} height={height} aria-hidden />
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const x = (i: number) => (i / (values.length - 1)) * (width - 4) + 2
  const y = (v: number) => height - 3 - ((v - min) / span) * (height - 6)
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')
  const last = values[values.length - 1]
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden className="overflow-visible">
      <path d={d} fill="none" stroke={color} strokeWidth={1.25} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(values.length - 1)} cy={y(last)} r={2.25} fill={color} />
    </svg>
  )
}

export type ChartSeries = { name: string; color: string; points: Point[]; width?: number }

type Props = {
  series: ChartSeries[]
  format: (v: number) => string
  formatDate: (iso: string) => string
  height?: number
  zeroLine?: boolean
  /** Fill the area between the first line and zero, positive and negative in different tones. */
  areaToZero?: boolean
  label: string
}

function niceTicks(min: number, max: number, count = 5): number[] {
  const span = max - min || Math.abs(max) || 1
  const raw = span / count
  const pow = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? raw
  const start = Math.ceil(min / step) * step
  const ticks: number[] = []
  for (let v = start; v <= max + step * 1e-9; v += step) ticks.push(Math.round(v / step) * step)
  return ticks
}

const PAD = { top: 16, right: 64, bottom: 28, left: 8 }

export function LineChart({ series, format, formatDate, height = 340, zeroLine, areaToZero, label }: Props) {
  const width = 960
  const clipId = useId()
  const svgRef = useRef<SVGSVGElement>(null)
  const [hover, setHover] = useState<number | null>(null)

  const geo = useMemo(() => {
    const all = series.flatMap((s) => s.points)
    if (!all.length) return null
    const dates = [...new Set(all.map((p) => p.date))].sort()
    const t0 = Date.parse(dates[0])
    const t1 = Date.parse(dates[dates.length - 1])
    let min = Math.min(...all.map((p) => p.value))
    let max = Math.max(...all.map((p) => p.value))
    if (zeroLine || areaToZero) {
      min = Math.min(min, 0)
      max = Math.max(max, 0)
    }
    const padY = (max - min) * 0.06 || 1
    const ticks = niceTicks(min - padY, max + padY)
    const lo = Math.min(ticks[0], min)
    const hi = Math.max(ticks[ticks.length - 1], max)
    const x = (iso: string) => PAD.left + ((Date.parse(iso) - t0) / (t1 - t0 || 1)) * (width - PAD.left - PAD.right)
    const y = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo || 1)) * (height - PAD.top - PAD.bottom)
    const years = Number(dates[dates.length - 1].slice(0, 4)) - Number(dates[0].slice(0, 4))
    const yearStep = years > 20 ? 5 : years > 8 ? 2 : 1
    const xTicks: string[] = []
    if (years >= 2) {
      for (let yr = Number(dates[0].slice(0, 4)) + 1; yr <= Number(dates[dates.length - 1].slice(0, 4)); yr++) {
        if (yr % yearStep === 0) xTicks.push(`${yr}-01-01`)
      }
    } else {
      for (const d of dates)
        if (d.slice(8, 10) <= '07' && (xTicks.length === 0 || xTicks[xTicks.length - 1].slice(0, 7) !== d.slice(0, 7)))
          xTicks.push(`${d.slice(0, 7)}-01`)
    }
    return { dates, x, y, ticks, xTicks: xTicks.filter((d) => Date.parse(d) >= t0), lo }
  }, [series, height, zeroLine, areaToZero])

  if (!geo) return <p className="t-small py-16 text-center">Sem dados neste período.</p>
  const { x, y, ticks, xTicks, dates } = geo

  const pathOf = (pts: Point[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.date).toFixed(1)},${y(p.value).toFixed(1)}`).join('')
  const first = series[0]
  const zeroY = y(0)

  function onMove(e: React.PointerEvent<SVGSVGElement>) {
    const svg = svgRef.current
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    const px = ((e.clientX - rect.left) / rect.width) * width
    let best = 0
    let bestDist = Infinity
    for (let i = 0; i < dates.length; i++) {
      const dist = Math.abs(x(dates[i]) - px)
      if (dist < bestDist) {
        bestDist = dist
        best = i
      }
    }
    setHover(best)
  }

  const hoverDate = hover === null ? null : dates[hover]
  const hoverValues = hoverDate ? series.map((s) => ({ s, p: s.points.find((p) => p.date === hoverDate) ?? null })) : []
  const hx = hoverDate ? x(hoverDate) : 0

  return (
    <figure className="m-0">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        className="block h-auto w-full touch-none select-none"
        role="img"
        aria-label={label}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          <clipPath id={`${clipId}-pos`}>
            <rect x={0} y={0} width={width} height={Math.max(0, zeroY)} />
          </clipPath>
          <clipPath id={`${clipId}-neg`}>
            <rect x={0} y={zeroY} width={width} height={Math.max(0, height - zeroY)} />
          </clipPath>
        </defs>

        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--color-rule-soft)" strokeWidth={1} />
            <text x={width - PAD.right + 8} y={y(t)} dy="0.32em" fontSize={12} fill="var(--color-muted)" className="num">
              {format(t)}
            </text>
          </g>
        ))}
        {(zeroLine || areaToZero) && (
          <line x1={PAD.left} x2={width - PAD.right} y1={zeroY} y2={zeroY} stroke="var(--color-ink)" strokeWidth={1} />
        )}
        {xTicks.map((d) => (
          <text key={d} x={x(d)} y={height - 8} fontSize={12} fill="var(--color-muted)" textAnchor="middle" className="num">
            {d.slice(0, 4)}
            {dates.length && Number(dates[dates.length - 1].slice(0, 4)) - Number(dates[0].slice(0, 4)) < 2 ? `-${d.slice(5, 7)}` : ''}
          </text>
        ))}

        {areaToZero &&
          first.points.length > 1 &&
          (['pos', 'neg'] as const).map((side) => (
            <path
              key={side}
              clipPath={`url(#${clipId}-${side})`}
              d={`${pathOf(first.points)}L${x(first.points[first.points.length - 1].date)},${zeroY}L${x(first.points[0].date)},${zeroY}Z`}
              fill={side === 'pos' ? first.color : 'var(--color-down)'}
              opacity={0.14}
            />
          ))}

        {series.map((s) => (
          <path
            key={s.name}
            d={pathOf(s.points)}
            fill="none"
            stroke={s.color}
            strokeWidth={s.width ?? 1.75}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ))}

        {hoverDate && (
          <g pointerEvents="none">
            <line x1={hx} x2={hx} y1={PAD.top} y2={height - PAD.bottom} stroke="var(--color-ink)" strokeWidth={1} strokeDasharray="2 3" />
            {hoverValues.map(({ s, p }) =>
              p ? <circle key={s.name} cx={hx} cy={y(p.value)} r={3.5} fill="var(--color-paper)" stroke={s.color} strokeWidth={2} /> : null,
            )}
          </g>
        )}
      </svg>
      <figcaption className="mt-2 flex min-h-[1.5rem] flex-wrap items-baseline gap-x-5 gap-y-1 text-sm" aria-live="polite">
        {hoverDate ? (
          <>
            <span className="text-[var(--color-muted)] num">{formatDate(hoverDate)}</span>
            {hoverValues.map(({ s, p }) => (
              <span key={s.name} className="num">
                <Swatch color={s.color} /> {s.name} <strong className="font-semibold">{p ? format(p.value) : '–'}</strong>
              </span>
            ))}
          </>
        ) : (
          series.map((s) => (
            <span key={s.name} className="text-[var(--color-muted)]">
              <Swatch color={s.color} /> {s.name}
            </span>
          ))
        )}
      </figcaption>
    </figure>
  )
}

export function Swatch({ color }: { color: string }) {
  return (
    <span
      aria-hidden
      className="mr-1 inline-block h-[3px] w-3.5 -translate-y-[3px] rounded-full align-middle"
      style={{ background: color }}
    />
  )
}
