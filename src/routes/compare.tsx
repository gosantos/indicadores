import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { compareDatasets, getOverview } from '#/server/datasets.functions'
import { Card, PageHeader, Stat, inputClass } from '#/components/ui'
import { fmt, withUnit } from '#/lib/format'

type Search = { a?: number; b?: number }
type Described = NonNullable<Awaited<ReturnType<typeof compareDatasets>>>['a']['describe']

export const Route = createFileRoute('/compare')({
  validateSearch: (search: Record<string, unknown>): Search => {
    const num = (v: unknown) => (Number.isInteger(Number(v)) && Number(v) > 0 ? Number(v) : undefined)
    return { a: num(search.a), b: num(search.b) }
  },
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => {
    const { datasets } = await getOverview()
    const result =
      deps.a && deps.b ? await compareDatasets({ data: { a: deps.a, b: deps.b } }) : null
    return { datasets, result }
  },
  component: Compare,
})

function Compare() {
  const { datasets, result } = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = useNavigate({ from: '/compare' })

  const select = (key: 'a' | 'b') => (
    <select
      className={inputClass}
      value={search[key] ?? ''}
      onChange={(e) => navigate({ search: (s) => ({ ...s, [key]: e.target.value ? Number(e.target.value) : undefined }) })}
    >
      <option value="">Escolha um conjunto…</option>
      {datasets.map((d) => (
        <option key={d.id} value={d.id}>
          {d.name} ({d.n})
        </option>
      ))}
    </select>
  )

  return (
    <>
      <PageHeader title="Comparar conjuntos" subtitle="Diferença de médias (teste t de Welch), tamanho de efeito e correlação." />
      <Card className="mb-6">
        <div className="grid items-end gap-4 sm:grid-cols-2">
          <label>
            <span className="mb-1 block text-sm font-medium">Conjunto A</span>
            {select('a')}
          </label>
          <label>
            <span className="mb-1 block text-sm font-medium">Conjunto B</span>
            {select('b')}
          </label>
        </div>
      </Card>

      {result && (
        <div className="space-y-6">
          <Card title="Lado a lado">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="py-2" />
                    {[result.a, result.b].map((s, i) => (
                      <th key={i} className="py-2 text-right">
                        <Link to="/datasets/$id" params={{ id: String(s.dataset.id) }} className="text-indigo-700 hover:underline">
                          {s.dataset.name}
                        </Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {(
                    [
                      ['n', (x) => fmt(x.n, 0)],
                      ['Média', (x, u) => withUnit(x.mean, u)],
                      ['Mediana', (x, u) => withUnit(x.median, u)],
                      ['Desvio padrão', (x, u) => withUnit(x.stdev, u)],
                      ['Mínimo', (x, u) => withUnit(x.min, u)],
                      ['Máximo', (x, u) => withUnit(x.max, u)],
                      ['Assimetria', (x) => fmt(x.skewness, 3)],
                    ] as const satisfies readonly [string, (x: Described, u: string | null) => string][]
                  ).map(([label, f]) => (
                    <tr key={label}>
                      <td className="py-2 text-slate-500">{label}</td>
                      <td className="py-2 text-right">{f(result.a.describe, result.a.dataset.unit)}</td>
                      <td className="py-2 text-right">{f(result.b.describe, result.b.dataset.unit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {result.welch && (
            <Card title="Diferença de médias">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Stat label="A − B" value={fmt(result.a.describe.mean - result.b.describe.mean)} />
                <Stat label="t de Welch" value={fmt(result.welch.t, 3)} />
                <Stat label="Graus de liberdade" value={fmt(result.welch.df, 1)} />
                <Stat label="p-valor (bicaudal)" value={result.welch.p < 0.0001 ? '< 0,0001' : fmt(result.welch.p, 4)} />
                <Stat label="d de Cohen" value={fmt(result.cohensD, 3)} hint="0,2 pequeno · 0,5 médio · 0,8 grande" />
              </div>
              <p className="mt-4 text-sm text-slate-600">
                {result.welch.p < 0.05
                  ? 'Com 95% de confiança, as médias são diferentes.'
                  : 'Não há evidência, a 5%, de que as médias sejam diferentes.'}
              </p>
            </Card>
          )}

          {result.paired && (
            <Card title={`Pareando os valores pela ordem (${result.paired.n} pares)`}>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Stat label="Correlação de Pearson (r)" value={fmt(result.paired.r, 3)} />
                <Stat label="R²" value={fmt(result.paired.regression.r2, 3)} />
                <Stat label="Inclinação" value={fmt(result.paired.regression.slope, 4)} />
                <Stat label="Intercepto" value={fmt(result.paired.regression.intercept, 4)} />
              </div>
              <p className="mt-4 text-xs text-slate-500">
                Regressão de B em A: B ≈ {fmt(result.paired.regression.intercept, 3)} + {fmt(result.paired.regression.slope, 3)} × A.
                Só faz sentido se o i-ésimo valor de A e de B forem da mesma unidade de observação.
              </p>
            </Card>
          )}
        </div>
      )}
    </>
  )
}
