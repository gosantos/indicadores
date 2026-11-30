import { z } from 'zod'

/** Chart period, in the URL as ?periodo= and passed to the server as range. */
export const Range = z.enum(['1a', '5a', '10a', 'tudo'])
export type Range = z.infer<typeof Range>

export type SeriesKind = 'monthly_rate' | 'annual_rate' | 'level'

export type SeriesDef = {
  code: number
  slug: string
  name: string
  short_name: string
  unit: string
  kind: SeriesKind
  frequency: 'daily' | 'monthly'
  color: string
  description: string
}

// Colors follow the Real banknotes: R$10 red, R$5 violet, R$100 blue, R$1 green, R$20 ochre.
export const CATALOG: SeriesDef[] = [
  {
    code: 433,
    slug: 'ipca',
    name: 'IPCA, variação mensal',
    short_name: 'IPCA no mês',
    unit: '%',
    kind: 'monthly_rate',
    frequency: 'monthly',
    color: '#A23E36',
    description: 'Inflação oficial do Brasil, medida pelo IBGE. É a referência da meta de inflação do Banco Central.',
  },
  {
    code: 13522,
    slug: 'ipca-12m',
    name: 'IPCA acumulado em 12 meses',
    short_name: 'IPCA em 12 meses',
    unit: '%',
    kind: 'annual_rate',
    frequency: 'monthly',
    color: '#C0645B',
    description: 'A inflação dos últimos doze meses. É o número comparado à meta de inflação.',
  },
  {
    code: 189,
    slug: 'igpm',
    name: 'IGP-M, variação mensal',
    short_name: 'IGP-M no mês',
    unit: '%',
    kind: 'monthly_rate',
    frequency: 'monthly',
    color: '#6E4E8A',
    description: 'Índice da FGV muito usado para reajustar aluguéis. Pesa mais os preços no atacado, por isso oscila mais que o IPCA.',
  },
  {
    code: 432,
    slug: 'selic',
    name: 'Selic, meta definida pelo Copom',
    short_name: 'Selic',
    unit: '% a.a.',
    kind: 'annual_rate',
    frequency: 'daily',
    color: '#2C6680',
    description: 'A taxa básica de juros, decidida pelo Copom a cada 45 dias. Serve de base para os demais juros da economia.',
  },
  {
    code: 4391,
    slug: 'cdi',
    name: 'CDI acumulado no mês',
    short_name: 'CDI no mês',
    unit: '%',
    kind: 'monthly_rate',
    frequency: 'monthly',
    color: '#3B7457',
    description: 'Taxa dos empréstimos entre bancos. É a referência de rendimento da renda fixa.',
  },
  {
    code: 1,
    slug: 'dolar',
    name: 'Dólar comercial, venda (PTAX)',
    short_name: 'Dólar',
    unit: 'R$',
    kind: 'level',
    frequency: 'daily',
    color: '#9A6417',
    description: 'Cotação de referência do dólar americano, calculada pelo Banco Central a cada dia útil.',
  },
]

export const START_DATE = '2000-01-01'

export function sgsUrl(code: number): string {
  return `https://www3.bcb.gov.br/sgspub/consultarvalores/consultarValoresSeries.do?method=consultarValores&optSelecionaSerie=${code}`
}
