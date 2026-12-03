import { beforeEach, describe, expect, it } from 'vitest'
import { createLocalAccountRepository } from '../repositories/account'
import { createTestDatabase } from '../testing/test-database'
import type { LocalDatabase } from '../types'
import { rebindOwner } from './ownership'
import {
  initializeInitialDownload,
  readInitialDownload,
  recordInitialPullPage,
  setOwnerUserId,
  wipeLocalData,
} from './sync-meta'

let db: LocalDatabase

beforeEach(async () => {
  db = await createTestDatabase()
})

const createAccount = () =>
  createLocalAccountRepository(db).create({ name: 'Cash', currency: 'RUB', openingBalance: 0 })

async function treatAsLegacy() {
  setOwnerUserId(db, 'existing-owner')
  await createAccount()
  initializeInitialDownload(db)
}

describe('initial download metadata', () => {
  it('exempts an existing owned database with data without claiming it is caught up', async () => {
    await treatAsLegacy()
    expect(readInitialDownload(db)).toEqual({
      complete: false,
      legacyDataAvailable: true,
      pulled: 0,
    })
  })

  it('does not exempt an unowned database even if it already has data', async () => {
    await createAccount()
    initializeInitialDownload(db)
    setOwnerUserId(db, 'new-owner')
    initializeInitialDownload(db)
    expect(readInitialDownload(db).legacyDataAvailable).toBe(false)
  })

  it.each([wipeLocalData, (db) => rebindOwner(db, 'new-owner')])(
    'clears the exemption and progress on destructive reset (%#)',
    async (reset) => {
      await treatAsLegacy()
      recordInitialPullPage(db, 3, false)
      reset(db)
      expect(readInitialDownload(db)).toEqual({
        complete: false,
        legacyDataAvailable: false,
        pulled: 0,
      })

      // Rows and an owner on the next boot do not make a reset database legacy.
      setOwnerUserId(db, 'new-owner')
      await createAccount()
      recordInitialPullPage(db, 1, false)
      initializeInitialDownload(db)
      expect(readInitialDownload(db)).toEqual({
        complete: false,
        legacyDataAvailable: false,
        pulled: 1,
      })
    },
  )

  it('clears recorded completion on rebind', () => {
    recordInitialPullPage(db, 0, true)
    expect(readInitialDownload(db).complete).toBe(true)
    rebindOwner(db, 'new-owner')
    expect(readInitialDownload(db).complete).toBe(false)
  })
})
