import { expect, test } from '@playwright/test'
import { serverAccount, signInWithMockSession } from './helpers/initial-download'

test('a fresh sign-in shows download progress before accounts and retries a failed last page', async ({
  page,
}) => {
  const secondPage = Promise.withResolvers<void>()
  const failSecondPage = Promise.withResolvers<void>()
  let fail = true
  await page.route('**/api/sync/pull*', async (route) => {
    const cursor = new URL(route.request().url()).searchParams.get('cursor')
    if (cursor === '0' || cursor === null) {
      await route.fulfill({ json: { changes: [serverAccount], nextCursor: 1 } })
    } else if (fail) {
      secondPage.resolve()
      await failSecondPage.promise
      fail = false
      await route.abort('connectionreset')
    } else {
      await route.fulfill({ json: { changes: [], nextCursor: null } })
    }
  })

  await signInWithMockSession(page)
  await secondPage.promise
  const gate = page.getByTestId('initial-download')
  try {
    await expect(gate.getByRole('heading', { name: 'Downloading your data' })).toBeVisible()
    await expect(gate.getByTestId('initial-download-progress')).toHaveText('Records downloaded: 1')
    await expect(page.getByRole('heading', { name: 'Accounts', exact: true })).toHaveCount(0)
  } finally {
    failSecondPage.resolve()
  }

  await expect(gate.getByRole('heading', { name: 'Could not download your data' })).toBeVisible()
  await gate.getByRole('button', { name: 'Retry' }).click()
  await expect(gate).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Accounts', exact: true })).toBeVisible()
  await expect(page.getByText('Server savings', { exact: true })).toBeVisible()
})

test('signing out after a failed first download returns to local mode', async ({ page }) => {
  await page.route('**/api/sync/pull*', (route) => route.abort('connectionreset'))
  await signInWithMockSession(page)

  await page.getByTestId('initial-download').getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByTestId('initial-download')).toHaveCount(0)
  await expect(page.getByTestId('guest-mode-indicator')).toBeVisible()
})
