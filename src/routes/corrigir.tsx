import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMemo } from 'react'
import { z } from 'zod'
import { correct } from '#/lib/finance'
import { brl, monthLong, num, pct } from '#/lib/format'
import { getCorrectionData } from '#/server/data.functions'

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

const Indice = z.enum(['ipca', 'igpm', 'cdi'])
type Indice = z.infer<typeof Indice>

const SearchSchema = z.object({
  valor: z.coerce.number().positive().finite().catch(1000),
  de: z.string().regex(MONTH).catch('2015-01'),
  ate: z.string().regex(MONTH).optional().catch(undefined),
  indice: Indice.catch('ipca'),
})
type Search = z.infer<typeof SearchSchema>

export const Route = createFileRoute('/corrigir')({
  validateSearch: (s: Record<string, unknown>): Search => SearchSchema.parse(s),
  loader: () => getCorrectionData(),
  head: () => ({ meta: [{ title: 'Corrigir um valor · Indicadores' }] }),
  component: Corrigir,
})

const INDEX_COPY: Record<Indice, string> = {
  ipca: 'pela inflação oficial (IPCA)',
  igpm: 'pelo IGP-M, o índice dos aluguéis',
  cdi: 'pelo rendimento de 100% do CDI',
}

function Corrigir() {
  const data = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = useNavigate({ from: '/corrigir' })
  const index = data[search.indice]
  const ate = search.ate && index && search.ate <= index.last ? search.ate : (index?.last ?? search.de)
  const de = index && search.de < index.first ? index.first : search.de

  const result = useMemo(() => (index ? correct(index.rates, de, ate, search.valor) : null), [index, de, ate, search.valor])
  const set = (patch: Partial<Search>) => navigate({ search: (s) => ({ ...s, ...patch }), replace: true, resetScroll: false })

  return (
    <article className="pt-10">
      <h1 className="t-title">Corrigir um valor</h1>
      <p className="t-body mt-4">
        Quanto um valor do passado vale hoje, corrigido pela inflação ou pelo rendimento do CDI. Útil para comparar salários, preços e
        aluguéis de anos diferentes.
      </p>

      <form className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4" onSubmit={(e) => e.preventDefault()}>
        <label className="field">
          Valor em reais
          <input
            type="number"
            inputMode="decimal"
            min={0.01}
            step="0.01"
            defaultValue={search.valor}
            onChange={(e) => {
              const v = Number(e.target.value)
              if (Number.isFinite(v) && v > 0) set({ valor: v })
            }}
          />
        </label>
        <label className="field">
          De
          <input
            type="month"
            value={de}
            min={index?.first}
            max={ate}
            onChange={(e) => MONTH.test(e.target.value) && set({ de: e.target.value })}
          />
        </label>
        <label className="field">
          Até
          <input
            type="month"
            value={ate}
            min={de}
            max={index?.last}
            onChange={(e) => MONTH.test(e.target.value) && set({ ate: e.target.value })}
          />
        </label>
        <label className="field">
          Corrigir por
          <select value={search.indice} onChange={(e) => set({ indice: Indice.parse(e.target.value) })}>
            <option value="ipca">IPCA (inflação oficial)</option>
            <option value="igpm">IGP-M (aluguéis)</option>
            <option value="cdi">CDI (renda fixa)</option>
          </select>
        </label>
      </form>

      {index && result && (
        <section aria-live="polite" className="mt-14 border-t border-[var(--color-ink)] pt-8">
          <p className="t-display max-w-[24em]">
            <span className="num">{brl(search.valor)}</span> em {monthLong(`${de}-01`)} equivalem a{' '}
            <span className="figure num" style={{ color: index.color }}>
              {brl(result.result)}
            </span>{' '}
            em {monthLong(`${ate}-01`)}, {INDEX_COPY[search.indice]}.
          </p>
          <dl className="mt-10 grid max-w-3xl grid-cols-2 gap-x-10 gap-y-6 sm:grid-cols-4">
            <Fact term="Variação no período" value={pct(result.totalPct)} />
            <Fact term="Meses considerados" value={num(result.months, 0)} />
            <Fact term="Fator de correção" value={num(1 + result.totalPct / 100, 6)} />
            <Fact
              term="Por ano, em média"
              value={result.months ? pct(((1 + result.totalPct / 100) ** (12 / result.months) - 1) * 100) : '–'}
            />
          </dl>
          <p className="t-small mt-10 max-w-2xl">
            A conta multiplica as variações mensais de {monthLong(`${de}-01`)} a {monthLong(`${ate}-01`)}, inclusive. É o mesmo método da
            Calculadora do Cidadão do Banco Central; pequenas diferenças vêm de arredondamento. O último mês disponível do {index.name} é{' '}
            {monthLong(`${index.last}-01`)}.
          </p>
        </section>
      )}
    </article>
  )
}

function Fact({ term, value }: { term: string; value: string }) {
  return (
    <div>
      <dt className="t-small">{term}</dt>
      <dd className="num m-0 mt-1 text-[1.25rem] font-medium">{value}</dd>
    </div>
  )
}
