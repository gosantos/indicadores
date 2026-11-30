# Indicadores

Inflação, juros e câmbio no Brasil, com dados do SGS do Banco Central.
TanStack Start + SQLite (`node:sqlite`) + Reylo (queries `.sql` tipadas e migrations).

Requer Node 26.

```sh
npm install
npm run db:dev        # cria data/app.db e aplica as migrations
npm run dev           # http://localhost:3000
```

Na primeira visita o servidor baixa as séries desde 2000 (cerca de 40 s).
Depois, busca novidades em background quando os dados têm mais de 6 horas.

## Páginas

- `/`: frase com os números do dia e a lista de indicadores.
- `/serie/:slug`: gráfico por período e tabela ano a ano.
- `/corrigir`: corrige um valor pelo IPCA, IGP-M ou CDI.
- `/juro-real`: Selic menos inflação desde 2000.
- `/fontes`: códigos SGS e data da última busca.
- `/api/health`: health check (consulta o SQLite).

## Banco

- Schema: `reylo/schema.sql`. Para mudar: edite, rode `npm run db:new -- <nome>` e `npm run db:dev`.
- Queries: `src/server/*.sql`, usadas só em `src/server/*.server.ts`.
- Séries acompanhadas: `src/lib/catalog.ts`.
