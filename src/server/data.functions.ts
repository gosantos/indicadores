import { notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { Range } from '#/lib/catalog'
import * as data from './data.server'

export const getDashboard = createServerFn({ method: 'GET' }).handler(() => data.dashboard())

export const getSeriesDetail = createServerFn({ method: 'GET' })
  .validator(z.object({ slug: z.string().min(1), range: Range.catch('5a') }))
  .handler(async ({ data: input }) => {
    const detail = await data.seriesDetail(input.slug, input.range)
    if (!detail) throw notFound()
    return detail
  })

export const getCorrectionData = createServerFn({ method: 'GET' }).handler(() => data.correctionData())

export const getRealRate = createServerFn({ method: 'GET' }).handler(() => data.realRateHistory())

export const getSources = createServerFn({ method: 'GET' }).handler(() => data.sources())

/** APP_ENV from the server environment (staging, production). Not a secret. */
export const getAppEnv = createServerFn({ method: 'GET' }).handler(() => process.env.APP_ENV ?? null)
