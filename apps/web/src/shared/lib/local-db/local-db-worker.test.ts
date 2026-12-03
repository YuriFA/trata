import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { LOCAL_DB_ERROR_SIGNAL, LOCAL_DB_READY_SIGNAL, type LocalDbApi } from './local-db-api'

const { open, expose, initialize } = vi.hoisted(() => ({
  open: vi.fn<() => Promise<{ db: object }>>(),
  expose: vi.fn<(api: LocalDbApi) => void>(),
  initialize: vi.fn<(db: object) => void>(),
}))
vi.mock('@trata/local-data', async (original) => ({
  ...(await original<typeof import('@trata/local-data')>()),
  initializeInitialDownload: initialize,
}))
vi.mock('./sqlite-wasm-database', () => ({ openLocalDatabase: open }))
vi.mock('comlink', () => ({ expose, proxy: (callback: () => void) => callback }))

beforeEach(() => {
  vi.resetModules()
  vi.spyOn(self, 'postMessage').mockImplementation(() => undefined)
  vi.stubGlobal('navigator', {
    locks: {
      request: (_name: string, _options: unknown, grant: (lock: object) => unknown) => grant({}),
    },
  })
})

afterEach(() => vi.unstubAllGlobals())

it('reports a database open error without exposing an RPC surface', async () => {
  open.mockRejectedValueOnce(new Error('Cannot open OPFS'))
  await import('./local-db-worker')
  await vi.waitFor(() =>
    expect(self.postMessage).toHaveBeenCalledWith({
      type: LOCAL_DB_ERROR_SIGNAL,
      message: 'Cannot open OPFS',
    }),
  )
  expect(expose).not.toHaveBeenCalled()
})

it('classifies the database before exposing it and reporting ready', async () => {
  const db = {}
  open.mockResolvedValueOnce({ db })
  await import('./local-db-worker')
  expect(initialize).toHaveBeenCalledWith(db)
  expect(initialize).toHaveBeenCalledBefore(expose)
  expect(self.postMessage).toHaveBeenCalledWith(LOCAL_DB_READY_SIGNAL)
})
