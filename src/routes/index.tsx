import { createFileRoute, Link } from '@tanstack/react-router'
import { Sparkline } from '#/components/charts'
import { dayLong, inUnit, monthLong, monthShort, num, pct } from '#/lib/format'
import { getDashboard } from '#/server/data.functions'

export const Route = createFileRoute('/')({
  loader: () => getDashboard(),
  head: () => ({ meta: [{ title: 'Indicadores de hoje' }] }),
  component: Home,
})

type Row = Awaited<ReturnType<typeof getDashboard>>['rows'][number]

function Figure({ slug, color, children }: { slug: string; color: string; children: React.ReactNode }) {
  return (
    <Link to="/serie/$slug" params={{ slug }} search={{ periodo: '5a' }} className="figure" style={{ color }}>
      {children}
    </Link>
  )
}

function Home() {
  const { rows, facts } = Route.useLoaderData()
  const color = (slug: string) => rows.find((r) => r.slug === slug)?.color ?? 'inherit'
  const { ipca12, selic, real, ipcaYtd, dolar, dolarYear } = facts

  return (
    <>
      <section className="grid gap-x-12 gap-y-6 pt-12 pb-14 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <h1 className="t-display max-w-[22em]">
          {ipca12 && (
            <>
              A inflação dos últimos doze meses está em{' '}
              <Figure slug="ipca-12m" color={color('ipca-12m')}>
                {pct(ipca12.value)}
              </Figure>
              {selic && (
                <>
                  , e a Selic, em{' '}
                  <Figure slug="selic" color={color('selic')}>
                    {pct(selic.value)}
                  </Figure>{' '}
                  ao ano
                </>
              )}
              {real !== null && (
                <>
                  . Descontada a inflação, o juro real é de{' '}
                  <Link to="/juro-real" className="figure" style={{ color: 'var(--color-ink)' }}>
                    {pct(real, 1)}
                  </Link>
                </>
              )}
              .
            </>
          )}
        </h1>
        <aside className="t-small self-end border-l border-[var(--color-rule)] pl-5 lg:mb-2">
          {ipca12 && <p>IPCA de {monthLong(ipca12.date)}, o último divulgado pelo IBGE.</p>}
          {ipcaYtd && (
            <p className="mt-3">
              Em {ipcaYtd.year}, até agora, os preços subiram <span className="text-[var(--color-ink)] num">{pct(ipcaYtd.value)}</span> em{' '}
              {ipcaYtd.months} {ipcaYtd.months === 1 ? 'mês' : 'meses'}.
            </p>
          )}
          {dolar && (
            <p className="mt-3">
              O dólar fechou a <span className="text-[var(--color-ink)] num">R$ {num(dolar.value, 4)}</span> em {dayLong(dolar.date)}
              {dolarYear !== null && <>, {pct(dolarYear, 1, true)} em um ano</>}.
            </p>
          )}
        </aside>
      </section>

      <section aria-labelledby="todos">
        <div className="flex items-baseline justify-between border-b border-[var(--color-ink)] pb-2">
          <h2 id="todos" className="t-section">
            Todos os indicadores
          </h2>
          <span className="t-small hidden sm:inline">últimos dois anos</span>
        </div>
        <ul className="m-0 list-none p-0">
          {rows.map((row) => (
            <IndicatorRow key={row.slug} row={row} />
          ))}
        </ul>
      </section>
    </>
  )
}

function IndicatorRow({ row }: { row: Row }) {
  const { latest, previous } = row
  const delta = latest && previous ? latest.value - previous.value : null
  const deltaText =
    !latest || !previous || delta === null
      ? ''
      : row.unit === 'R$'
        ? `${pct((latest.value / previous.value - 1) * 100, 2, true)} no dia`
        : `${num(delta, 2, true)} p.p.`
  return (
    <li className="border-b border-[var(--color-rule-soft)]">
      <Link
        to="/serie/$slug"
        params={{ slug: row.slug }}
        search={{ periodo: '5a' }}
        className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 py-4 no-underline hover:bg-[color-mix(in_srgb,var(--color-ink)_3%,transparent)] sm:grid-cols-[minmax(0,1.4fr)_8rem_9rem_7.5rem] md:px-2"
      >
        <span>
          <span className="block font-serif text-[1.1875rem] leading-tight">{row.short_name}</span>
          <span className="t-small">
            {row.latest ? (row.frequency === 'monthly' ? monthShort(row.latest.date) : dayLong(row.latest.date)) : 'sem dados'}
          </span>
        </span>
        <span className="hidden justify-self-end sm:block">
          <Sparkline values={row.spark} color={row.color} />
        </span>
        <span className="num justify-self-end text-right text-[1.25rem] font-medium" style={{ color: row.color }}>
          {row.latest ? inUnit(row.latest.value, row.unit).replace(' ao ano', '') : '–'}
          {row.unit === '% a.a.' && <span className="t-small ml-1">a.a.</span>}
        </span>
        <span className="num t-small col-span-2 justify-self-start sm:col-span-1 sm:justify-self-end">
          {delta === 0 ? 'sem mudança' : deltaText}
        </span>
      </Link>
    </li>
  )
}
