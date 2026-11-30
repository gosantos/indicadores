import { createFileRoute, Link } from '@tanstack/react-router'
import { z } from 'zod'
import { LineChart } from '#/components/charts'
import { Range, sgsUrl } from '#/lib/catalog'
import { dayLong, inUnit, monthLong, monthShort, num, pct } from '#/lib/format'
import { getSeriesDetail } from '#/server/data.functions'

const PERIODS: { id: Range; label: string }[] = [
  { id: '1a', label: '1 ano' },
  { id: '5a', label: '5 anos' },
  { id: '10a', label: '10 anos' },
  { id: 'tudo', label: 'Desde 2000' },
]
const SearchSchema = z.object({ periodo: Range.catch('5a') })

export const Route = createFileRoute('/serie/$slug')({
  validateSearch: (search: Record<string, unknown>): z.infer<typeof SearchSchema> => SearchSchema.parse(search),
  loaderDeps: ({ search }) => ({ periodo: search.periodo }),
  loader: ({ params, deps }) => getSeriesDetail({ data: { slug: params.slug, range: deps.periodo } }),
  head: ({ loaderData }) => ({ meta: [{ title: loaderData ? `${loaderData.series.short_name} · Indicadores` : 'Indicadores' }] }),
  component: SeriesPage,
})

function SeriesPage() {
  const d = Route.useLoaderData()
  const { periodo } = Route.useSearch()
  const s = d.series
  const freq = s.frequency as 'daily' | 'monthly'
  const fmtAxis = (v: number) => (s.unit === 'R$' ? num(v, 2) : `${num(v, Math.abs(v) < 10 && !Number.isInteger(v) ? 1 : 0)}%`)
  const fmtHover = (v: number) => (s.unit === 'R$' ? `R$ ${num(v, 4)}` : pct(v))
  const periodName = PERIODS.find((p) => p.id === periodo)?.label.toLowerCase() ?? ''
  const chartIsMonthly = freq === 'monthly' || periodo !== '1a'

  return (
    <article>
      <header className="grid gap-x-12 gap-y-4 pt-10 pb-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div>
          <p className="t-small">
            <Link to="/" className="no-underline hover:underline">
              Indicadores
            </Link>
          </p>
          <h1 className="t-title mt-2">{s.name}</h1>
          <p className="t-body mt-4">{s.description}</p>
        </div>
        {d.latest && (
          <div className="self-end lg:text-right">
            <div className="num font-serif text-[3.25rem] leading-none" style={{ color: s.color }}>
              {s.unit === 'R$' ? `R$ ${num(d.latest.value, 4)}` : pct(d.latest.value)}
            </div>
            <p className="t-small mt-2">
              {s.unit === '% a.a.' ? 'ao ano, ' : ''}
              {freq === 'monthly' ? monthLong(d.latest.date) : `em ${dayLong(d.latest.date)}`}
              {d.previous && (
                <>
                  <br />
                  antes: {inUnit(d.previous.value, s.unit)}, {freq === 'monthly' ? monthLong(d.previous.date) : dayLong(d.previous.date)}
                </>
              )}
            </p>
          </div>
        )}
      </header>

      <section aria-label="Gráfico">
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-ink)] pt-3 pb-4">
          <Summary d={d} periodName={periodName} />
          <nav className="tabs" aria-label="Período">
            {PERIODS.map((p) => (
              <Link
                key={p.id}
                to="/serie/$slug"
                params={{ slug: s.slug }}
                search={{ periodo: p.id }}
                aria-current={p.id === periodo ? 'page' : undefined}
                resetScroll={false}
              >
                {p.label}
              </Link>
            ))}
          </nav>
        </div>
        <LineChart
          label={`${s.name}, ${periodName}`}
          series={[
            { name: s.short_name, color: s.color, points: d.chart, width: s.kind === 'monthly_rate' ? 1.25 : 1.75 },
            ...(d.rolling12.length ? [{ name: 'Acumulado em 12 meses', color: 'var(--color-ink)', points: d.rolling12, width: 1.75 }] : []),
          ]}
          format={(v) => fmtAxis(v)}
          formatDate={(iso) => (chartIsMonthly ? monthShort(iso) : dayLong(iso))}
          zeroLine={s.kind === 'monthly_rate'}
        />
        {freq === 'daily' && periodo !== '1a' && (
          <p className="t-small mt-1">Para períodos longos, o gráfico mostra o último valor de cada mês.</p>
        )}
        <p className="sr-only">Valor atual: {d.latest ? fmtHover(d.latest.value) : 'sem dados'}</p>
      </section>

      <section aria-labelledby="anos" className="mt-16 grid gap-x-12 gap-y-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <div>
          <h2 id="anos" className="t-section">
            Ano a ano
          </h2>
          <p className="t-small mt-2">
            {s.kind === 'monthly_rate'
              ? 'Variação acumulada em cada ano, com o maior e o menor mês.'
              : s.kind === 'level'
                ? 'Cotação no último dia útil de cada ano e a variação sobre o ano anterior.'
                : 'Taxa no fim de cada ano e a faixa em que ela ficou.'}
          </p>
          <p className="t-small mt-6">
            Série {s.code} do SGS.{' '}
            <a href={sgsUrl(s.code)} target="_blank" rel="noreferrer" className="underline">
              Ver no Banco Central
            </a>
          </p>
        </div>
        <YearTable d={d} />
      </section>
    </article>
  )
}

type Detail = Awaited<ReturnType<typeof getSeriesDetail>>

function Summary({ d, periodName }: { d: Detail; periodName: string }) {
  const s = d.series
  if (s.kind === 'monthly_rate' && d.accumulatedInRange !== null) {
    return (
      <p className="text-[0.9375rem]">
        Em {periodName}: <strong className="num font-semibold">{pct(d.accumulatedInRange)}</strong> acumulados
      </p>
    )
  }
  if (s.kind === 'level' && d.changeInRange !== null) {
    return (
      <p className="text-[0.9375rem]">
        Em {periodName}: <strong className="num font-semibold">{pct(d.changeInRange, 1, true)}</strong>
        {d.low && d.high && (
          <span className="t-small ml-3">
            mínima R$ {num(d.low.value, 2)}, máxima R$ {num(d.high.value, 2)}
          </span>
        )}
      </p>
    )
  }
  return d.low && d.high ? (
    <p className="text-[0.9375rem]">
      Em {periodName}: entre <strong className="num font-semibold">{pct(d.low.value)}</strong> e{' '}
      <strong className="num font-semibold">{pct(d.high.value)}</strong>
    </p>
  ) : null
}

function YearTable({ d }: { d: Detail }) {
  const s = d.series
  const rows = d.yearly.slice(0, 27)
  return (
    <div className="overflow-x-auto">
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">Ano</th>
            {s.kind === 'monthly_rate' && (
              <>
                <th scope="col">No ano</th>
                <th scope="col">Maior mês</th>
                <th scope="col">Menor mês</th>
                <th scope="col">Meses</th>
              </>
            )}
            {s.kind === 'level' && (
              <>
                <th scope="col">Fechamento</th>
                <th scope="col">Variação</th>
                <th scope="col">Mínima</th>
                <th scope="col">Máxima</th>
              </>
            )}
            {s.kind === 'annual_rate' && (
              <>
                <th scope="col">No fim do ano</th>
                <th scope="col">Mínima</th>
                <th scope="col">Máxima</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((y, i) => {
            const prev = d.yearly[i + 1]
            return (
              <tr key={y.year}>
                <td className="num">{y.year}</td>
                {s.kind === 'monthly_rate' && (
                  <>
                    <td className="font-medium" style={{ color: (y.accumulated ?? 0) < 0 ? 'var(--color-down)' : undefined }}>
                      {pct(y.accumulated)}
                    </td>
                    <td>{pct(y.high)}</td>
                    <td>{pct(y.low)}</td>
                    <td className="text-[var(--color-muted)]">{y.n < 12 ? `${y.n} de 12` : '12'}</td>
                  </>
                )}
                {s.kind === 'level' && (
                  <>
                    <td className="font-medium">{num(y.close, 4)}</td>
                    <td>{prev?.close ? pct(((y.close ?? 0) / prev.close - 1) * 100, 1, true) : '–'}</td>
                    <td>{num(y.low, 4)}</td>
                    <td>{num(y.high, 4)}</td>
                  </>
                )}
                {s.kind === 'annual_rate' && (
                  <>
                    <td className="font-medium">{pct(y.close)}</td>
                    <td>{pct(y.low)}</td>
                    <td>{pct(y.high)}</td>
                  </>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
      {d.yearly.length > rows.length && <p className="t-small mt-2">Mostrando os {rows.length} anos mais recentes.</p>}
    </div>
  )
}
