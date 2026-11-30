import { createFileRoute, Link } from '@tanstack/react-router'
import { sgsUrl } from '#/lib/catalog'
import { dayLong, num } from '#/lib/format'
import { getSources } from '#/server/data.functions'

export const Route = createFileRoute('/fontes')({
  loader: () => getSources(),
  head: () => ({ meta: [{ title: 'Fontes · Indicadores' }] }),
  component: Fontes,
})

function Fontes() {
  const series = Route.useLoaderData()
  return (
    <article className="pt-10">
      <h1 className="t-title">Fontes</h1>
      <p className="t-body mt-4">
        Todos os números vêm do Sistema Gerenciador de Séries Temporais do Banco Central, que reúne dados do próprio BC, do IBGE e da FGV. O
        app baixa as séries desde janeiro de 2000, guarda num banco local e busca novidades a cada seis horas.
      </p>
      <div className="mt-10 overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Série</th>
              <th scope="col">Código</th>
              <th scope="col">Observações</th>
              <th scope="col">Desde</th>
              <th scope="col">Último dado</th>
            </tr>
          </thead>
          <tbody>
            {series.map((s) => (
              <tr key={s.slug}>
                <td>
                  <Link
                    to="/serie/$slug"
                    params={{ slug: s.slug }}
                    search={{ periodo: '5a' }}
                    className="underline decoration-1 underline-offset-4"
                  >
                    {s.name}
                  </Link>
                </td>
                <td>
                  <a href={sgsUrl(s.code)} target="_blank" rel="noreferrer" className="underline decoration-1 underline-offset-4">
                    {s.code}
                  </a>
                </td>
                <td>{num(s.n, 0)}</td>
                <td>{s.first_date ? dayLong(s.first_date) : '–'}</td>
                <td>{s.last_date ? dayLong(s.last_date) : '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="t-small mt-6">
        {series[0]?.synced_at
          ? `Última busca no Banco Central: ${new Date(series[0].synced_at).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}.`
          : 'Ainda não houve busca.'}
      </p>
    </article>
  )
}
