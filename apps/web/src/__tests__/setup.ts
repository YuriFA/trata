import { JSDOM } from 'jsdom'
import { afterEach, afterAll, beforeEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import i18n from '@/shared/i18n'

// Node >= 26 ships an experimental `localStorage` global that is undefined
// without `--localstorage-file`. Because the key then already exists on the
// global, vitest's jsdom environment never installs jsdom's storage over it
// (on Node 24 and below it does). The app code under test and these tests
// mean a working Web Storage: when the bare global is empty, bind it to a
// real jsdom Storage for this test file's lifetime.
let storageDom: JSDOM | undefined
if (typeof localStorage === 'undefined') {
  storageDom = new JSDOM('', { url: 'http://localhost:5173/' })
  Object.defineProperty(globalThis, 'localStorage', {
    value: storageDom.window.localStorage,
    configurable: true,
    writable: true,
  })
}

beforeEach(() => {
  setActivePinia(createPinia())
  localStorage.clear()
  // Component tests assert English copy; the product default locale is RU
  // (capability web-locales) - locale default/switching has dedicated tests.
  i18n.global.locale.value = 'en'
})

afterEach(() => {
  vi.clearAllMocks()
  vi.restoreAllMocks()
})

afterAll(() => {
  storageDom?.window.close()
})
