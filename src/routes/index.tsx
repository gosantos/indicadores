import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { getOverview, seedSamples } from '#/server/datasets.functions'
import { Card, ErrorText, PageHeader, Stat, buttonClass } from '#/components/ui'
import { errorMessage, fmt, fmtDate, withUnit } from '#/lib/format'

export const Route = createFileRoute('/')({
  loader: () => getOverview(),
  component: Home,
})

function Home() {
  const { totals, datasets } = Route.useLoaderData()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function seed() {
    setBusy(true)
    setError(null)
    try {
      await seedSamples()
      await router.invalidate()
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  const biggest = [...datasets].sort((a, b) => b.n - a.n).slice(0, 6)

  return (
    <>
      <PageHeader
        title="Visão geral"
        subtitle="Guarde conjuntos de números e veja estatística descritiva, distribuições e comparações."
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Conjuntos" value={fmt(totals.datasets, 0)} />
        <Stat label="Observações" value={fmt(totals.observations, 0)} />
        <Stat label="Média de todas as observações" value={fmt(totals.overall_mean)} />
      </div>

      {datasets.length === 0 ? (
        <Card>
          <div className="py-10 text-center">
            <p className="text-slate-600">Ainda não há nenhum conjunto de dados.</p>
            <div className="mt-4 flex justify-center gap-2">
              <Link to="/datasets/new" className={buttonClass}>
                Criar o primeiro
              </Link>
              <button onClick={seed} disabled={busy} className={buttonClass}>
                {busy ? 'Gerando…' : 'Gerar dados de exemplo'}
              </button>
            </div>
            <div className="mx-auto mt-4 max-w-md">
              <ErrorText>{error}</ErrorText>
            </div>
          </div>
        </Card>
      ) : (
        <Card title="Maiores conjuntos">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {biggest.map((d) => (
              <Link
                key={d.id}
                to="/datasets/$id"
                params={{ id: String(d.id) }}
                className="rounded-lg border border-slate-200 p-4 hover:border-indigo-300 hover:bg-indigo-50/40"
              >
                <div className="font-medium text-slate-900">{d.name}</div>
                <div className="mt-1 text-xs text-slate-500">
                  {fmt(d.n, 0)} valores · {fmtDate(d.created_at)}
                </div>
                <div className="mt-3 text-sm text-slate-700">
                  média <span className="font-semibold tabular-nums">{withUnit(d.mean, d.unit)}</span>
                </div>
                <div className="text-xs text-slate-500 tabular-nums">
                  {withUnit(d.min, d.unit)} → {withUnit(d.max, d.unit)}
                </div>
              </Link>
            ))}
          </div>
          {datasets.length > biggest.length && (
            <Link to="/datasets" className="mt-4 inline-block text-sm text-indigo-600 hover:underline">
              Ver todos os {datasets.length} conjuntos →
            </Link>
          )}
        </Card>
      )}
    </>
  )
}
