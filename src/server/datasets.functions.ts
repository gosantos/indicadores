import { createServerFn } from '@tanstack/react-start'
import { notFound } from '@tanstack/react-router'
import {
  cohensD,
  describe,
  histogram,
  linearRegression,
  parseNumbers,
  pearson,
  welch,
} from '#/lib/stats'
import * as datasets from './datasets.server'

const toId = (data: unknown): { id: number } => {
  const id = Number((data as { id?: unknown } | null)?.id)
  if (!Number.isInteger(id) || id <= 0) throw new Error('Invalid id')
  return { id }
}

const optionalText = (value: unknown, max: number): string | null => {
  const text = typeof value === 'string' ? value.trim().slice(0, max) : ''
  return text === '' ? null : text
}

export const getOverview = createServerFn({ method: 'GET' }).handler(() => datasets.overview())

export const getDatasetStats = createServerFn({ method: 'GET' })
  .validator(toId)
  .handler(async ({ data }) => {
    const found = await datasets.datasetWithValues(data.id)
    if (!found) throw notFound()
    return {
      ...found,
      describe: describe(found.values),
      histogram: histogram(found.values),
    }
  })

export const createDataset = createServerFn({ method: 'POST' })
  .validator((data: { name: string; unit?: string; description?: string; values: string }) => {
    const name = optionalText(data.name, 120)
    if (!name) throw new Error('Dê um nome ao conjunto.')
    const { values, rejected } = parseNumbers(String(data.values ?? ''))
    if (rejected.length) throw new Error(`Valores inválidos: ${rejected.slice(0, 5).join(', ')}`)
    if (values.length > 100_000) throw new Error('Máximo de 100 000 valores por vez.')
    return {
      name,
      unit: optionalText(data.unit, 30),
      description: optionalText(data.description, 1000),
      values,
    }
  })
  .handler(({ data }) => ({ id: datasets.createDataset(data) }))

export const addValues = createServerFn({ method: 'POST' })
  .validator((data: { id: number; values: string }) => {
    const { id } = toId(data)
    const { values, rejected } = parseNumbers(String(data.values ?? ''))
    if (rejected.length) throw new Error(`Valores inválidos: ${rejected.slice(0, 5).join(', ')}`)
    if (!values.length) throw new Error('Nenhum número encontrado.')
    return { id, values }
  })
  .handler(({ data }) => {
    datasets.addValues(data.id, data.values)
    return { added: data.values.length }
  })

export const clearValues = createServerFn({ method: 'POST' })
  .validator(toId)
  .handler(({ data }) => datasets.clearValues(data.id))

export const deleteDataset = createServerFn({ method: 'POST' })
  .validator(toId)
  .handler(({ data }) => datasets.deleteDataset(data.id))

export const compareDatasets = createServerFn({ method: 'GET' })
  .validator((data: { a: number; b: number }) => ({ a: toId({ id: data.a }).id, b: toId({ id: data.b }).id }))
  .handler(async ({ data }) => {
    const [a, b] = await Promise.all([
      datasets.datasetWithValues(data.a),
      datasets.datasetWithValues(data.b),
    ])
    if (!a || !b) throw notFound()
    const enough = a.values.length >= 2 && b.values.length >= 2
    return {
      a: { dataset: a.dataset, describe: describe(a.values) },
      b: { dataset: b.dataset, describe: describe(b.values) },
      welch: enough ? welch(a.values, b.values) : null,
      cohensD: enough ? cohensD(a.values, b.values) : null,
      paired: enough
        ? {
            n: Math.min(a.values.length, b.values.length),
            r: pearson(a.values, b.values),
            regression: linearRegression(a.values, b.values),
          }
        : null,
    }
  })

const SAMPLES: { name: string; unit: string; description: string; make: (i: number) => number }[] = [
  {
    name: 'Altura de adultos',
    unit: 'cm',
    description: 'Amostra sintética com distribuição normal (média 170, desvio 9).',
    make: () => 170 + 9 * gaussian(),
  },
  {
    name: 'Tempo de resposta da API',
    unit: 'ms',
    description: 'Distribuição log-normal, com cauda longa à direita e alguns outliers.',
    make: () => Math.exp(4.2 + 0.5 * gaussian()),
  },
  {
    name: 'Notas da prova',
    unit: 'pontos',
    description: 'Notas de 0 a 10 com uma casa decimal.',
    make: () => Math.min(10, Math.max(0, 6.8 + 1.7 * gaussian())),
  },
  {
    name: 'Temperatura diária',
    unit: '°C',
    description: 'Um ano de temperaturas com sazonalidade.',
    make: (i) => 21 + 6 * Math.sin((2 * Math.PI * i) / 365) + 2 * gaussian(),
  },
]

function gaussian(): number {
  // Box-Muller.
  const u = 1 - Math.random()
  const v = Math.random()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

export const seedSamples = createServerFn({ method: 'POST' }).handler(() => {
  for (const sample of SAMPLES) {
    const n = sample.name.startsWith('Temperatura') ? 365 : 200
    const values = Array.from({ length: n }, (_, i) => Math.round(sample.make(i) * 10) / 10)
    datasets.createDataset({ ...sample, values })
  }
  return { created: SAMPLES.length }
})
