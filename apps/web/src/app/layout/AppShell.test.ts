import { expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { ref } from 'vue'
import type { SyncEngineState } from '@trata/local-data'
import type { LocalDbApi } from '@/shared/lib/local-db'
import { mountWithProviders } from '@/__tests__/helpers/mount-with-providers'
import { useAuthStore } from '@/entities/session'
import AppShell from './AppShell.vue'

type MockDbApi = { sync: Pick<LocalDbApi['sync'], 'run' | 'resume' | 'getState' | 'subscribe'> }
const { checkHousehold, getApi } = vi.hoisted(() => ({
  checkHousehold: vi.fn<() => Promise<void>>(),
  getApi: vi.fn<() => Promise<MockDbApi>>(),
}))
vi.mock('@/features/household-join', () => ({
  HouseholdChoiceDialog: { template: '<div data-testid="household-choice-host" />' },
  useHouseholdJoinStore: () => ({ ensureCurrentHousehold: checkHousehold }),
}))
vi.mock('@/entities/household', async (original) => ({
  ...(await original<typeof import('@/entities/household')>()),
  useHousehold: () => ({ data: ref(undefined) }),
}))
vi.mock('@/shared/lib/local-db/local-db', () => ({
  getLocalDbApi: getApi,
  onSyncRunComplete: () => () => undefined,
  useLocalDbBootState: () => ref('ready'),
}))

const freshState: SyncEngineState = {
  running: false,
  paused: false,
  lastRunAt: null,
  initialDownload: { complete: false, legacyDataAvailable: false, pulled: 0 },
  lastRunOutcome: null,
}

async function mountShell() {
  const pinia = createPinia()
  let state = freshState
  let listener = () => {}
  const run = vi.fn<MockDbApi['sync']['run']>()
  getApi.mockResolvedValue({
    sync: {
      run,
      resume: vi.fn<MockDbApi['sync']['resume']>(),
      getState: async () => state,
      subscribe: async (cb: () => void) => {
        listener = cb
        return () => undefined
      },
    },
  })
  checkHousehold.mockResolvedValue(undefined)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', meta: { public: true }, component: { template: '<h1>Accounts</h1>' } }],
  })
  await router.push('/')
  const wrapper = mountWithProviders(AppShell, {
    pinia,
    router,
    global: { stubs: ['ConflictCenter', 'OwnershipGateDialog'] },
  })
  const auth = useAuthStore(pinia)
  function authenticate() {
    auth.user = {
      id: 'user',
      email: 'me@example.com',
      emailVerified: true,
      createdAt: '',
      updatedAt: '',
    }
    auth.status = 'authenticated'
  }
  async function publish(next: Partial<SyncEngineState>) {
    state = { ...state, ...next }
    listener()
    await flushPromises()
  }
  await flushPromises()
  return { wrapper, auth, authenticate, publish, run }
}

it('keeps shell data screens outside the gate until the pull finishes', async () => {
  const { wrapper, authenticate, publish } = await mountShell()
  expect(wrapper.text()).toContain('Accounts')
  expect(wrapper.find('[data-testid="initial-download"]').exists()).toBe(false)

  authenticate()
  await publish({
    running: true,
    initialDownload: { complete: false, legacyDataAvailable: false, pulled: 5 },
  })
  expect(wrapper.text()).not.toContain('Accounts')
  expect(wrapper.get('[data-testid="initial-download-progress"]').text()).toBe(
    'Records downloaded: 5',
  )
  expect(wrapper.find('[data-testid="household-choice-host"]').exists()).toBe(true)

  await publish({
    running: false,
    initialDownload: { complete: true, legacyDataAvailable: false, pulled: 0 },
  })
  expect(wrapper.text()).toContain('Accounts')
  expect(wrapper.find('[data-testid="initial-download"]').exists()).toBe(false)
  wrapper.unmount()
})

it('keeps legacy local data accessible during background sync', async () => {
  const { wrapper, authenticate, publish } = await mountShell()
  await publish({ initialDownload: { complete: false, legacyDataAvailable: true, pulled: 0 } })
  authenticate()
  await flushPromises()
  expect(wrapper.text()).toContain('Accounts')
  expect(wrapper.find('[data-testid="initial-download"]').exists()).toBe(false)
  wrapper.unmount()
})

it('offers retry when the household check skips the first run', async () => {
  const { wrapper, authenticate, run } = await mountShell()
  checkHousehold.mockRejectedValue(new Error('Network failed'))
  authenticate()
  await flushPromises()
  expect(run).not.toHaveBeenCalled()
  const gate = wrapper.get('[data-testid="initial-download"]')
  expect(gate.text()).toContain('Could not download your data')
  const retry = gate.get('button')
  checkHousehold.mockResolvedValue(undefined)
  await retry.trigger('click')
  await flushPromises()
  expect(run).toHaveBeenCalledWith(true)

  wrapper.unmount()
})

it('offers sign-out after a pull ends without catching up', async () => {
  const { wrapper, auth, authenticate, publish } = await mountShell()
  authenticate()
  await publish({
    lastRunOutcome: {
      status: 'completed',
      pushed: 0,
      pulled: 0,
      conflicts: 0,
      pullCaughtUp: false,
      initialPullComplete: false,
    },
  })
  const gate = wrapper.get('[data-testid="initial-download"]')
  expect(gate.text()).toContain('Could not download your data')
  vi.spyOn(auth, 'logout').mockImplementation(async () => auth.clearSession())
  const signOut = gate.findAll('button').find((button) => button.text() === 'Sign out')
  expect(signOut).toBeDefined()
  await signOut?.trigger('click')
  expect(auth.logout).toHaveBeenCalledOnce()
  expect(wrapper.text()).toContain('Accounts')
  wrapper.unmount()
})
