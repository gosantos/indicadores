import { createFileRoute } from '@tanstack/react-router'
import { Card, PageHeader } from '#/components/ui'

export const Route = createFileRoute('/about')({
  component: About,
})

const formulas: [string, string, string][] = [
  ['Média', 'x̄ = Σxᵢ / n', 'O centro de massa dos dados.'],
  ['Mediana', 'Q(0,5)', 'O valor do meio; resiste a outliers.'],
  ['Variância amostral', 's² = Σ(xᵢ − x̄)² / (n − 1)', 'Usa n − 1 (correção de Bessel) para não subestimar a variância da população.'],
  ['Desvio padrão', 's = √s²', 'Dispersão na mesma unidade dos dados.'],
  ['Coeficiente de variação', 'CV = s / |x̄|', 'Dispersão relativa, útil para comparar escalas diferentes.'],
  ['Erro padrão', 'EP = s / √n', 'Quanto a média amostral varia de uma amostra para outra.'],
  ['IC 95%', 'x̄ ± t₀,₉₇₅;ₙ₋₁ · EP', 'Intervalo de confiança da média, com a distribuição t de Student.'],
  ['Quartis', 'Q(p) com interpolação linear', 'O mesmo método padrão do R (tipo 7) e do NumPy.'],
  ['Outliers', 'x < Q1 − 1,5·IQR ou x > Q3 + 1,5·IQR', 'Regra de Tukey, a mesma do box plot.'],
  ['Assimetria', 'n / ((n−1)(n−2)) · Σ((xᵢ − x̄)/s)³', '> 0: cauda longa à direita; < 0: à esquerda.'],
  ['Curtose (excesso)', 'Estimador amostral de Fisher', '0 para a normal; > 0 indica caudas mais pesadas.'],
  ['Histograma', 'k = ⌈log₂ n + 1⌉ classes', 'Regra de Sturges.'],
  ['t de Welch', 't = (x̄ₐ − x̄ᵦ) / √(sₐ²/nₐ + sᵦ²/nᵦ)', 'Compara médias sem supor variâncias iguais; graus de liberdade de Welch-Satterthwaite.'],
  ['d de Cohen', 'd = (x̄ₐ − x̄ᵦ) / s_pooled', 'Tamanho do efeito, independente de n.'],
  ['Pearson', 'r = Σ(xᵢ−x̄)(yᵢ−ȳ) / √(Σ(xᵢ−x̄)² Σ(yᵢ−ȳ)²)', 'Força da relação linear, de −1 a 1.'],
]

function About() {
  return (
    <>
      <PageHeader title="Fórmulas" subtitle="Como cada número do app é calculado." />
      <Card className="p-0">
        <dl className="divide-y divide-slate-100">
          {formulas.map(([name, formula, note]) => (
            <div key={name} className="grid gap-1 px-5 py-4 sm:grid-cols-[12rem_1fr]">
              <dt className="font-medium text-slate-900">{name}</dt>
              <dd>
                <code className="rounded bg-slate-100 px-2 py-0.5 font-mono text-sm text-indigo-800">{formula}</code>
                <p className="mt-1 text-sm text-slate-600">{note}</p>
              </dd>
            </div>
          ))}
        </dl>
      </Card>
      <p className="mt-6 text-sm text-slate-500">
        Os dados ficam num SQLite. As consultas são arquivos <code>.sql</code> tipados pelo Reylo, e o schema é migrado pelo
        Reylo Migrate.
      </p>
    </>
  )
}
