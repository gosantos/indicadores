import { createFileRoute } from '@tanstack/react-router'
import { LineChart } from '#/components/charts'
import { monthLong, monthShort, num, pct } from '#/lib/format'
import { getRealRate } from '#/server/data.functions'

export const Route = createFileRoute('/juro-real')({
  loader: () => getRealRate(),
  head: () => ({ meta: [{ title: 'Juro real · Indicadores' }] }),
  component: JuroReal,
})

function JuroReal() {
  const { rows, catalog } = Route.useLoaderData()
  const color = (slug: string) => catalog.find((c) => c.slug === slug)?.color ?? 'var(--color-ink)'
  const last = rows.at(-1)
  const max = rows.reduce<(typeof rows)[number] | null>((m, r) => (!m || r.real > m.real ? r : m), null)
  const min = rows.reduce<(typeof rows)[number] | null>((m, r) => (!m || r.real < m.real ? r : m), null)
  const axis = (v: number) => `${num(v, 0)}%`

  return (
    <article className="pt-10">
      <h1 className="t-title">Juro real</h1>
      <p className="t-body mt-4">
        É quanto a Selic rende acima da inflação. A conta é (1 + Selic) ÷ (1 + IPCA em 12 meses) − 1, mês a mês, usando a meta da Selic no
        fim de cada mês.
      </p>

      {last && (
        <p className="t-display mt-10 max-w-[22em]">
          Em {monthLong(last.date)}, o juro real ficou em{' '}
          <span className="figure num" style={{ color: last.real >= 0 ? 'var(--color-up)' : 'var(--color-down)' }}>
            {pct(last.real, 1)}
          </span>
          {max && min && (
            <>
              . Desde 2000, ele variou de <span className="num">{pct(min.real, 1)}</span>, em {monthShort(min.date)}, a{' '}
              <span className="num">{pct(max.real, 1)}</span>, em {monthShort(max.date)}
            </>
          )}
          .
        </p>
      )}

      <section aria-label="Juro real ao longo do tempo" className="mt-12 border-t border-[var(--color-ink)] pt-4">
        <LineChart
          label="Juro real mensal desde 2000"
          series={[
            { name: 'Juro real', color: 'var(--color-up)', points: rows.map((r) => ({ date: r.date, value: r.real })), width: 1.75 },
          ]}
          areaToZero
          format={(v) => axis(v)}
          formatDate={monthShort}
          height={300}
        />
      </section>

      <section aria-labelledby="partes" className="mt-16">
        <h2 id="partes" className="t-section">
          As duas partes da conta
        </h2>
        <p className="t-small mt-2 mb-4">Quando as linhas se afastam, o juro real sobe; quando se cruzam, ele fica negativo.</p>
        <LineChart
          label="Selic e IPCA em 12 meses desde 2000"
          series={[
            { name: 'Selic', color: color('selic'), points: rows.map((r) => ({ date: r.date, value: r.selic })) },
            { name: 'IPCA em 12 meses', color: color('ipca-12m'), points: rows.map((r) => ({ date: r.date, value: r.ipca12 })) },
          ]}
          format={(v) => axis(v)}
          formatDate={monthShort}
          height={300}
        />
      </section>
    </article>
  )
}
