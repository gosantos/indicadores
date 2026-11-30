import { Link, createFileRoute } from '@tanstack/react-router'
import { getOverview } from '#/server/datasets.functions'
import { Card, PageHeader, buttonClass } from '#/components/ui'
import { fmt, fmtDate } from '#/lib/format'

export const Route = createFileRoute('/datasets/')({
  loader: () => getOverview(),
  component: Datasets,
})

function Datasets() {
  const { datasets } = Route.useLoaderData()
  return (
    <>
      <PageHeader
        title="Conjuntos de dados"
        subtitle={`${datasets.length} conjunto(s)`}
        actions={
          <Link to="/datasets/new" className={buttonClass}>
            Novo conjunto
          </Link>
        }
      />
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Nome</th>
              <th className="px-4 py-3 text-right">n</th>
              <th className="px-4 py-3 text-right">Média</th>
              <th className="px-4 py-3 text-right">Mín</th>
              <th className="px-4 py-3 text-right">Máx</th>
              <th className="px-4 py-3">Unidade</th>
              <th className="px-4 py-3">Criado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {datasets.map((d) => (
              <tr key={d.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <Link to="/datasets/$id" params={{ id: String(d.id) }} className="font-medium text-indigo-700 hover:underline">
                    {d.name}
                  </Link>
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{fmt(d.n, 0)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{fmt(d.mean)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{fmt(d.min)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{fmt(d.max)}</td>
                <td className="px-4 py-3 text-slate-500">{d.unit ?? '—'}</td>
                <td className="px-4 py-3 text-slate-500">{fmtDate(d.created_at)}</td>
              </tr>
            ))}
            {datasets.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                  Nenhum conjunto ainda.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </>
  )
}
