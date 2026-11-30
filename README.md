# stats-app

Estatística descritiva e comparação de conjuntos de números.
TanStack Start + SQLite (`node:sqlite`) + Reylo (queries `.sql` tipadas e migrations).

Requer Node 24+.

```sh
npm install
npm run db:dev        # cria data/app.db e aplica as migrations
npm run dev           # http://localhost:3000
```

## Banco

- Schema: `reylo/schema.sql`. Para mudar: edite o arquivo, rode `npm run db:new -- <nome>` e `npm run db:dev`.
- Queries: `src/server/*.sql`, importadas só em `src/server/*.server.ts`.
- `DATABASE_URL` (`.env`): `sqlite:./data/app.db`.

## Scripts

- `npm run typecheck`: `tsc --runExternalCode`, que confere cada query contra o banco.
- `npm run build` / `npm start`: build Nitro em `.output/`.
- `npm run db:migrate`: `reylo migrate deploy` (produção).
