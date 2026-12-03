import { test, expect } from '@playwright/test'

// Airplane-mode recovery (web-offline-resilience design D3): a network-failed
// session restore is recoverable - the `online` event retries it in place, so
// a signed-in user who starts the app offline gets their session back when
// connectivity returns, without a manual reload. Mock auth and sync so
// the initial download finishes before the offline reload.

// The mocked authenticated user for /api/auth/me.
const ME = {
  id: '11111111-1111-4111-8111-111111111111',
  email: 'e2e+offline-restore@example.com',
  emailVerified: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

// Root-anchored /api matcher: a plain `**/api/**` glob would also swallow
// the dev server's workspace-module URLs
// (`/node_modules/@trata/api/src/...`) and hang the module graph.
const API_URL = /^[a-z]+:\/\/[^/]+\/api\//

test('a network-failed restore recovers when connectivity returns', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('BudgetTracker:locale', 'en'))

  let backend: 'up' | 'down' = 'up'
  await page.route(API_URL, (route) => {
    if (backend === 'down') return route.abort('connectionreset')
    switch (new URL(route.request().url()).pathname) {
      case '/api/auth/me':
        return route.fulfill({ json: ME })
      case '/api/household':
        return route.fulfill({
          json: {
            id: '22222222-2222-4222-8222-222222222222',
            createdAt: ME.createdAt,
            currency: 'RUB',
            name: 'Home',
            members: [],
          },
        })
      case '/api/sync/pull':
        return route.fulfill({ json: { changes: [], nextCursor: null } })
      case '/api/config/push':
        return route.fulfill({ json: { enabled: false, vapidPublicKey: '' } })
      default:
        return route.abort('connectionreset')
    }
  })

  // Online: the restore authenticates and binds the local owner.
  await page.goto('/')
  await expect(page.getByText(ME.email).first()).toBeVisible()

  // Offline cold start (instant failure, like airplane mode): the app lands
  // in the recoverable offline state - NOT terminal guest mode - because the
  // local database has an owner binding.
  backend = 'down'
  await page.reload()
  await expect(page.getByTestId('offline-mode-indicator')).toBeVisible()
  await expect(page.getByText(ME.email)).toHaveCount(0)

  // Connectivity returns: the online event retries the restore in place -
  // authenticated state (and with it the sync engine) comes back without a
  // reload.
  backend = 'up'
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  await expect(page.getByText(ME.email).first()).toBeVisible({ timeout: 10_000 })
  await expect(page.getByTestId('offline-mode-indicator')).toHaveCount(0)
})
