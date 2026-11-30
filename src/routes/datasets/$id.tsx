import { Link, createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { addValues, clearValues, deleteDataset, getDatasetStats } from '#/server/datasets.functions'
import { BoxPlot, Histogram, Sparkline } from '#/components/charts'
import {
  Card,
  ErrorText,
  PageHeader,
  Stat,
  buttonClass,
  dangerButtonClass,
  inputClass,
  secondaryButtonClass,
} from '#/components/ui'
import { errorMessage, fmt, fmtDate, withUnit } from '#/lib/format'

export const Route = createFileRoute('/datasets/$id')({
  loader: ({ params }) => getDatasetStats({ data: { id: Number(params.id) } }),
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData?.dataset.name ?? 'Conjunto'} · Estatística` }] }),
  component: DatasetPage,
})

function DatasetPage() {
  const { dataset, values, summary, describe: d, histogram } = Route.useLoaderData()
  const router = useRouter()
  const navigate = useNavigate()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const u = dataset.unit

  async function run(action: () => Promise<unknown>) {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  const add = (e: React.FormEvent) => {
    e.preventDefault()
    return run(async () => {
      await addValues({ data: { id: dataset.id, values: text } })
      setText('')
      await router.invalidate()
    })
  }

  const clear = () =>
    confirm('Apagar todos os valores deste conjunto?') &&
    run(async () => {
      await clearValues({ data: { id: dataset.id } })
      await router.invalidate()
    })

  const remove = () =>
    confirm(`Excluir “${dataset.name}”?`) &&
    run(async () => {
      await deleteDataset({ data: { id: dataset.id } })
      await navigate({ to: '/datasets' })
    })

  return (
    <>
      <PageHeader
        title={dataset.name}
        subtitle={
          <>
            {dataset.description && <span className="block">{dataset.description}</span>}
            <span className="text-sm text-slate-500">
              {fmt(d.n, 0)} valores{u && ` · em ${u}`} · criado em {fmtDate(dataset.created_at)}
            </span>
          </>
        }
        actions={
          <>
            <Link to="/compare" search={{ a: dataset.id }} className={secondaryButtonClass}>
              Comparar
            </Link>
            <button onClick={remove} disabled={busy} className={dangerButtonClass}>
              Excluir
            </button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="Tendência central e dispersão">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Média" value={withUnit(d.mean, u)} />
              <Stat label="Mediana" value={withUnit(d.median, u)} />
              <Stat label="Moda" value={d.modes.length ? d.modes.slice(0, 3).map((m) => fmt(m)).join('; ') + (d.modes.length > 3 ? '…' : '') : 'sem moda'} />
              <Stat label="Desvio padrão" value={withUnit(d.stdev, u)} hint="Amostral (n − 1)" />
              <Stat label="Variância" value={fmt(d.variance)} hint="Amostral (n − 1)" />
              <Stat label="Coef. de variação" value={Number.isFinite(d.cv) ? `${fmt(d.cv * 100, 1)}%` : '—'} />
              <Stat label="Erro padrão" value={fmt(d.sem, 3)} />
              <Stat label="IC 95% da média" value={`${fmt(d.ci95[0])} a ${fmt(d.ci95[1])}`} hint="Distribuição t de Student" />
            </div>
          </Card>

          <Card title="Distribuição">
            <Histogram bins={histogram} unit={u} />
            <div className="mt-6">
              <BoxPlot d={d} />
              <p className="mt-2 text-xs text-slate-500">
                Caixa: Q1 a Q3 · traço: mediana · ponto laranja: média · círculos vermelhos: outliers (regra de 1,5 × IQR)
              </p>
            </div>
          </Card>

          <Card title="Valores na ordem em que foram adicionados">
            {values.length >= 2 ? <Sparkline values={values} /> : <p className="text-sm text-slate-500">Poucos valores.</p>}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Posição">
            <div className="grid grid-cols-2 gap-3">
              <Stat label="Mínimo" value={withUnit(d.min, u)} />
              <Stat label="Máximo" value={withUnit(d.max, u)} />
              <Stat label="Q1 (25%)" value={fmt(d.q1)} />
              <Stat label="Q3 (75%)" value={fmt(d.q3)} />
              <Stat label="Amplitude" value={fmt(d.range)} />
              <Stat label="IQR" value={fmt(d.iqr)} />
            </div>
          </Card>

          <Card title="Forma">
            <div className="grid grid-cols-2 gap-3">
              <Stat label="Assimetria" value={fmt(d.skewness, 3)} hint="> 0: cauda à direita" />
              <Stat label="Curtose (excesso)" value={fmt(d.kurtosis, 3)} hint="0 numa normal" />
              <Stat label="Soma" value={fmt(d.sum)} />
              <Stat label="Outliers" value={fmt(d.outliers.length, 0)} />
            </div>
            <p className="mt-4 text-xs text-slate-500">
              Conferência no SQLite: n = {fmt(summary.n, 0)}, média = {fmt(summary.mean, 4)}, soma = {fmt(summary.sum, 4)}
            </p>
          </Card>

          <Card title="Adicionar valores">
            <form onSubmit={add} className="space-y-3">
              <textarea
                className={`${inputClass} h-28 font-mono`}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="10, 12.5, 9"
              />
              <ErrorText>{error}</ErrorText>
              <div className="flex gap-2">
                <button className={buttonClass} disabled={busy || !text.trim()}>
                  Adicionar
                </button>
                <button type="button" onClick={clear} disabled={busy || d.n === 0} className={secondaryButtonClass}>
                  Limpar valores
                </button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </>
  )
}
