import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createApp, inject } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { mountWithProviders } from '@/__tests__/helpers/mount-with-providers'

let worker: TestWorker
class TestWorker extends EventTarget {
  terminate = vi.fn<() => void>()
}

beforeEach(() => {
  vi.resetModules()
  worker = new TestWorker()
  vi.stubGlobal('Worker', function mockWorker() {
    return worker
  })
})

afterEach(() => vi.unstubAllGlobals())

it('renders a reload action and rejects repository calls when SQLite cannot open', async () => {
  const { provideRepositories } = await import('../repositories')
  const { ACCOUNT_REPOSITORY_KEY } = await import('@/entities/account')
  const { default: BootGate } = await import('./BootGate.vue')
  const app = createApp({})
  provideRepositories(app)
  const repo = app.runWithContext(() => inject(ACCOUNT_REPOSITORY_KEY))
  if (!repo) throw new Error('Account repository not provided')
  const pendingRead = repo.getAll()
  const wrapper = mountWithProviders(BootGate, { slots: { default: '<p>Accounts</p>' } })
  expect(wrapper.find('[data-testid="local-db-booting"]').exists()).toBe(true)

  worker.dispatchEvent(
    new MessageEvent('message', {
      data: { type: 'expense-tracker:local-db-error', message: 'OPFS unavailable' },
    }),
  )
  await expect(pendingRead).rejects.toThrow('OPFS unavailable')
  await flushPromises()

  const failure = wrapper.get('[data-testid="local-db-error"]')
  expect(failure.text()).toContain('Could not open local storage')
  expect(failure.get('button').text()).toBe('Reload page')
  expect(wrapper.text()).not.toContain('Accounts')
  expect(worker.terminate).toHaveBeenCalledOnce()
  wrapper.unmount()
})

it('rejects instead of waiting when the worker script cannot load', async () => {
  const { getLocalDbApi, useLocalDbBootState } = await import('@/shared/lib/local-db')
  const api = getLocalDbApi()
  worker.dispatchEvent(new ErrorEvent('error', { message: 'script unavailable' }))
  await expect(api).rejects.toThrow('script unavailable')
  expect(useLocalDbBootState().value).toBe('db-error')
  expect(worker.terminate).toHaveBeenCalledOnce()
})

it('stops waiting when the worker never responds', async () => {
  vi.useFakeTimers()
  try {
    const { getLocalDbApi } = await import('@/shared/lib/local-db')
    await Promise.all([
      expect(getLocalDbApi()).rejects.toThrow('timed out'),
      vi.advanceTimersByTimeAsync(30_000),
    ])
    expect(worker.terminate).toHaveBeenCalledOnce()
  } finally {
    vi.useRealTimers()
  }
})
