import { createFileRoute } from '@tanstack/react-router'
import { checkHealth } from '#/server/health.server'

const headers = { 'cache-control': 'no-store' }

export const Route = createFileRoute('/api/health')({
  server: {
    handlers: {
      GET: async () => {
        try {
          const { dbMs } = await checkHealth()
          return Response.json({ status: 'ok', db: 'ok', dbMs }, { headers })
        } catch (error) {
          console.error('health check failed', error)
          return Response.json({ status: 'error', db: 'unavailable' }, { status: 503, headers })
        }
      },
    },
  },
})
