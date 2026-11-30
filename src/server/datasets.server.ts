import { db, transaction } from './db.server'
import listDatasets from './list_datasets.sql'
import totals from './totals.sql'
import getDataset from './get_dataset.sql'
import datasetValues from './dataset_values.sql'
import datasetSummary from './dataset_summary.sql'
import createDatasetQuery from './create_dataset.sql'
import insertObservation from './insert_observation.sql'
import deleteDatasetQuery from './delete_dataset.sql'
import clearObservations from './clear_observations.sql'

export async function overview() {
  const [t, datasets] = await Promise.all([totals.run(db), listDatasets.run(db)])
  return { totals: t, datasets }
}

export async function datasetWithValues(id: number) {
  const dataset = await getDataset.run(db, { id })
  if (!dataset) return null
  const [rows, summary] = await Promise.all([
    datasetValues.run(db, { dataset_id: id }),
    datasetSummary.run(db, { dataset_id: id }),
  ])
  return { dataset, values: rows.map((r) => r.value), summary }
}

export function createDataset(input: {
  name: string
  unit: string | null
  description: string | null
  values: number[]
}): number {
  return transaction(() => {
    const { id } = createDatasetQuery.runSync(db, {
      name: input.name,
      unit: input.unit,
      description: input.description,
    })
    for (const value of input.values) insertObservation.runSync(db, { dataset_id: id, value })
    return id
  })
}

export function addValues(datasetId: number, values: number[]): void {
  transaction(() => {
    for (const value of values) insertObservation.runSync(db, { dataset_id: datasetId, value })
  })
}

export async function clearValues(datasetId: number) {
  await clearObservations.run(db, { dataset_id: datasetId })
}

export async function deleteDataset(id: number) {
  await deleteDatasetQuery.run(db, { id })
}
