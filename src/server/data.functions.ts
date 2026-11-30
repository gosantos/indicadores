import { createServerFn } from '@tanstack/react-start'
import { notFound } from '@tanstack/react-router'
import * as data from './data.server'
import type { Range } from './data.server'

const RANGES: Range[] = ['1a', '5a', '10a', 'tudo']

export const getDashboard = createServerFn({ method: 'GET' }).handler(() => data.dashboard())

export const getSeriesDetail = createServerFn({ method: 'GET' })
  .validator((input: { slug: string; range?: string }) => ({
    slug: String(input.slug),
    range: RANGES.includes(input.range as Range) ? (input.range as Range) : '5a',
  }))
  .handler(async ({ data: input }) => {
    const detail = await data.seriesDetail(input.slug, input.range)
    if (!detail) throw notFound()
    return detail
  })

export const getCorrectionData = createServerFn({ method: 'GET' }).handler(() => data.correctionData())

export const getRealRate = createServerFn({ method: 'GET' }).handler(() => data.realRateHistory())

export const getSources = createServerFn({ method: 'GET' }).handler(() => data.sources())
