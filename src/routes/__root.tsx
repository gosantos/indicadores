import { createRootRoute, HeadContent, Link, Scripts } from '@tanstack/react-router'

import { getAppEnv } from '#/server/data.functions'
import appCss from '../styles.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Indicadores' },
      { name: 'description', content: 'Inflação, juros e câmbio no Brasil, com dados do Banco Central.' },
      { name: 'theme-color', content: '#f2f3ef' },
    ],
    links: [{ rel: 'stylesheet', href: appCss }],
  }),
  loader: () => getAppEnv(),
  shellComponent: RootDocument,
  notFoundComponent: () => (
    <div className="page py-24">
      <h1 className="t-title">Esta página não existe.</h1>
      <p className="t-body mt-4">
        <Link to="/" className="underline">
          Voltar para os indicadores de hoje
        </Link>
      </p>
    </div>
  ),
})

const nav = [
  { to: '/', label: 'Hoje' },
  { to: '/corrigir', label: 'Corrigir um valor' },
  { to: '/juro-real', label: 'Juro real' },
  { to: '/fontes', label: 'Fontes' },
] as const

function RootDocument({ children }: { children: React.ReactNode }) {
  const appEnv = Route.useLoaderData()
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body>
        <header className="page flex flex-wrap items-end justify-between gap-x-10 gap-y-3 pt-7 pb-4">
          <Link to="/" className="no-underline">
            <span className="font-serif text-[1.65rem] leading-none font-semibold tracking-[-0.02em]">Indicadores</span>
          </Link>
          <nav aria-label="Seções" className="flex flex-wrap gap-x-6 gap-y-1 text-[0.9375rem]">
            {nav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                activeOptions={{ exact: item.to === '/' }}
                className="text-[var(--color-muted)] no-underline decoration-1 underline-offset-[6px] hover:text-[var(--color-ink)]"
                activeProps={{ className: '!text-[var(--color-ink)] underline' }}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </header>
        <div className="page">
          <hr className="rule" style={{ borderTopColor: 'var(--color-ink)', borderTopWidth: 2 }} />
        </div>
        <main className="page pb-24">{children}</main>
        <footer className="page t-small border-t border-[var(--color-rule)] py-6">
          Dados do Sistema Gerenciador de Séries Temporais (SGS) do Banco Central do Brasil. Atualizados a cada seis horas.
          {appEnv && appEnv !== 'production' && (
            <span className="ml-2 rounded-full border border-[var(--color-rule)] px-2 py-0.5">{appEnv}</span>
          )}
        </footer>
        <Scripts />
      </body>
    </html>
  )
}
