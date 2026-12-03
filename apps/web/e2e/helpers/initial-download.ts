import type { Page } from '@playwright/test'
import type { SyncPullPage } from '@trata/api'

const timestamp = '2026-01-01T00:00:00Z'
const user = {
  id: '11111111-1111-4111-8111-111111111111',
  email: 'download@example.com',
  emailVerified: true,
  createdAt: timestamp,
  updatedAt: timestamp,
}

export const serverAccount = {
  seq: 1,
  entity: 'account',
  id: '22222222-2222-4222-8222-222222222222',
  version: 1,
  userId: user.id,
  action: 'upsert',
  data: { name: 'Server savings', currency: 'RUB', openingBalance: 0 },
} satisfies SyncPullPage['changes'][number]

export async function signInWithMockSession(page: Page) {
  await page.addInitScript(() => localStorage.setItem('BudgetTracker:locale', 'en'))
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({ status: 401, json: { code: 'UNAUTHORIZED', message: 'Not signed in' } }),
  )
  await page.route('**/api/auth/login', (route) => route.fulfill({ json: user }))
  await page.route('**/api/auth/logout', (route) => route.fulfill({ status: 204 }))
  await page.route('**/api/household', (route) =>
    route.fulfill({
      json: {
        id: '33333333-3333-4333-8333-333333333333',
        createdAt: timestamp,
        currency: 'RUB',
        name: 'Family',
        members: [{ userId: user.id, email: user.email, role: 'owner', joinedAt: timestamp }],
      },
    }),
  )
  await page.route('**/api/config/push', (route) =>
    route.fulfill({ json: { enabled: false, vapidPublicKey: '' } }),
  )
  await page.route('**/api/health', (route) => route.fulfill({ json: { version: 'test' } }))
  await page.goto('/login?redirect=/accounts')
  await page.locator('#email').fill(user.email)
  await page.locator('#password').fill('test-password')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
}
