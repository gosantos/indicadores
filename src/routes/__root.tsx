import { HeadContent, Link, Scripts, createRootRoute } from '@tanstack/react-router'

import appCss from '../styles.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Estatística' },
    ],
    links: [{ rel: 'stylesheet', href: appCss }],
  }),
  shellComponent: RootDocument,
  notFoundComponent: () => (
    <div className="py-20 text-center">
      <h1 className="text-2xl font-bold">Página não encontrada</h1>
      <Link to="/" className="mt-4 inline-block text-indigo-600 hover:underline">
        Voltar ao início
      </Link>
    </div>
  ),
})

const nav = [
  { to: '/', label: 'Visão geral' },
  { to: '/datasets', label: 'Conjuntos' },
  { to: '/compare', label: 'Comparar' },
  { to: '/about', label: 'Fórmulas' },
] as const

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body className="min-h-screen bg-slate-100 text-slate-800 antialiased">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-2 px-4 py-3">
            <Link to="/" className="flex items-center gap-2 font-bold text-slate-900">
              <span className="grid size-7 place-items-center rounded-md bg-indigo-600 text-sm text-white">σ</span>
              Estatística
            </Link>
            <nav className="flex flex-wrap gap-1 text-sm">
              {nav.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  activeOptions={{ exact: item.to === '/' }}
                  className="rounded-md px-3 py-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  activeProps={{ className: 'bg-indigo-50 !text-indigo-700 font-medium' }}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <Link
              to="/datasets/new"
              className="ml-auto rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700"
            >
              + Novo conjunto
            </Link>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        <Scripts />
      </body>
    </html>
  )
}
