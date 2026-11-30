import type { Bin, Describe } from '#/lib/stats'
import { fmt } from '#/lib/format'

export function Histogram({ bins, unit }: { bins: Bin[]; unit: string | null }) {
  if (!bins.length) return <Empty>Sem valores para desenhar.</Empty>
  const max = Math.max(...bins.map((b) => b.count))
  return (
    <div>
      <div className="flex h-48 items-end gap-1">
        {bins.map((bin, i) => (
          <div key={i} className="group relative flex h-full flex-1 items-end">
            <div
              className="w-full rounded-t bg-indigo-500/80 transition-colors group-hover:bg-indigo-600"
              style={{ height: `${(bin.count / max) * 100}%`, minHeight: bin.count ? 2 : 0 }}
            />
            <div className="pointer-events-none absolute -top-8 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded bg-slate-900 px-2 py-1 text-xs text-white group-hover:block">
              {fmt(bin.from)}–{fmt(bin.to)}: {bin.count}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-xs text-slate-500">
        <span>{fmt(bins[0].from)}{unit ? ` ${unit}` : ''}</span>
        <span>{fmt(bins[bins.length - 1].to)}{unit ? ` ${unit}` : ''}</span>
      </div>
    </div>
  )
}

export function BoxPlot({ d }: { d: Describe }) {
  if (d.n < 2) return <Empty>Precisa de pelo menos 2 valores.</Empty>
  const span = d.max - d.min || 1
  const x = (v: number) => 10 + ((v - d.min) / span) * 580
  const lowWhisker = Math.max(d.min, d.q1 - 1.5 * d.iqr)
  const highWhisker = Math.min(d.max, d.q3 + 1.5 * d.iqr)
  return (
    <svg viewBox="0 0 600 70" className="w-full" role="img" aria-label="Box plot">
      <line x1={x(lowWhisker)} x2={x(highWhisker)} y1={35} y2={35} className="stroke-slate-400" strokeWidth={2} />
      <line x1={x(lowWhisker)} x2={x(lowWhisker)} y1={22} y2={48} className="stroke-slate-400" strokeWidth={2} />
      <line x1={x(highWhisker)} x2={x(highWhisker)} y1={22} y2={48} className="stroke-slate-400" strokeWidth={2} />
      <rect
        x={x(d.q1)}
        y={15}
        width={Math.max(1, x(d.q3) - x(d.q1))}
        height={40}
        rx={4}
        className="fill-indigo-100 stroke-indigo-500"
        strokeWidth={2}
      />
      <line x1={x(d.median)} x2={x(d.median)} y1={15} y2={55} className="stroke-indigo-700" strokeWidth={3} />
      <circle cx={x(d.mean)} cy={35} r={4} className="fill-amber-500" />
      {d.outliers.map((o, i) => (
        <circle key={i} cx={x(o)} cy={35} r={3} className="fill-none stroke-rose-500" strokeWidth={1.5} />
      ))}
    </svg>
  )
}

export function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const points = values
    .map((v, i) => `${(i / (values.length - 1)) * 300},${58 - ((v - min) / span) * 56}`)
    .join(' ')
  return (
    <svg viewBox="0 0 300 60" className="h-24 w-full" preserveAspectRatio="none" role="img" aria-label="Série">
      <polyline points={points} fill="none" className="stroke-indigo-500" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-8 text-center text-sm text-slate-500">{children}</p>
}
