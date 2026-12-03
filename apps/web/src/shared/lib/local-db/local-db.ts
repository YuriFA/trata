// Main-thread local-db bridge (design D1/D2): spawns the worker lazily,
// resolves the typed Comlink `Remote` only after the worker's ready handshake
// (calls made before that queue behind the promise - messages posted before
// the worker's `expose` would be lost), and publishes the boot state machine
// (`booting` -> `ready` | `db-busy` | `db-error`) plus the engine's run-completion signal.

import * as Comlink from 'comlink'
import { readonly, ref } from 'vue'
import {
  LOCAL_DB_BUSY_SIGNAL,
  LOCAL_DB_ERROR_SIGNAL,
  LOCAL_DB_READY_SIGNAL,
  LOCAL_DB_RUN_COMPLETE_SIGNAL,
  type LocalDbApi,
  type LocalDbBootErrorMessage,
  type LocalDbRunCompleteMessage,
} from './local-db-api'

type LocalDbBootState = 'booting' | 'ready' | 'db-busy' | 'db-error'
const BOOT_TIMEOUT_MS = 30_000

const bootState = ref<LocalDbBootState>('booting')

/** Requests persistent storage for the origin (spec: storage persistence).
 * Best-effort and fire-and-forget; surfaced via `storage.estimate()` later. */
function requestPersistentStorage(): void {
  try {
    void navigator.storage?.persist().catch(() => undefined)
  } catch {
    // A rejected request (or missing API) never blocks boot.
  }
}

const runCompleteListeners = new Set<(wroteLocalData: boolean) => void>()

async function boot(): Promise<LocalDbApi> {
  requestPersistentStorage()

  const worker = new Worker(new URL('./local-db-worker.ts', import.meta.url), {
    type: 'module',
  })

  const signal = new Promise<typeof LOCAL_DB_READY_SIGNAL | typeof LOCAL_DB_BUSY_SIGNAL>(
    (resolve, reject) => {
      const timeout = setTimeout(
        () => fail(new Error('Local database startup timed out')),
        BOOT_TIMEOUT_MS,
      )
      const onError = (event: ErrorEvent) =>
        fail(new Error(event.message || 'Local database worker failed'))
      const onMessage = (event: MessageEvent<string | LocalDbBootErrorMessage>) => {
        const { data } = event
        if (typeof data === 'object' && data?.type === LOCAL_DB_ERROR_SIGNAL) {
          fail(new Error(data.message))
        } else if (data === LOCAL_DB_READY_SIGNAL || data === LOCAL_DB_BUSY_SIGNAL) {
          cleanup()
          resolve(data)
        }
      }
      function cleanup() {
        clearTimeout(timeout)
        worker.removeEventListener('message', onMessage)
        worker.removeEventListener('error', onError)
      }
      function fail(error: Error) {
        cleanup()
        worker.terminate()
        reject(error)
      }
      worker.addEventListener('message', onMessage)
      worker.addEventListener('error', onError)
    },
  )

  return signal.then((received) => {
    if (received === LOCAL_DB_BUSY_SIGNAL) {
      // Another tab owns the database: no API exists in this tab. The boot
      // shell renders the already-open banner; its reload action re-runs boot
      // once the holding tab is gone. Queries never start - their repository
      // calls queue on a promise that intentionally never resolves.
      worker.terminate()
      bootState.value = 'db-busy'
      return new Promise<LocalDbApi>(() => {})
    }

    // From here on the remaining worker messages are the engine's
    // run-completion signal (Comlink's wrap endpoint ignores id-less
    // messages).
    worker.addEventListener('message', (event: MessageEvent) => {
      const data = event.data as LocalDbRunCompleteMessage | undefined
      if (data?.type === LOCAL_DB_RUN_COMPLETE_SIGNAL) {
        for (const listener of runCompleteListeners) listener(data.wroteLocalData)
      }
    })

    bootState.value = 'ready'
    // The single `Remote` -> contract cast: Comlink's mapped `Remote<T>` type
    // (nested objects become promises) does not line up with the hand-written
    // RPC contract, but the runtime proxy satisfies it - repository objects
    // are only ever called, never awaited (design D1/D4).
    return Comlink.wrap<LocalDbApi>(worker) as unknown as LocalDbApi
  })
}

let apiPromise: Promise<LocalDbApi> | null = null

/**
 * Singleton accessor for the worker RPC surface. The worker spawns on the
 * first call; every subsequent call shares the same handshake-resolved
 * `Remote`, so calls made during boot simply await it.
 */
export function getLocalDbApi(): Promise<LocalDbApi> {
  if (!apiPromise) {
    apiPromise = boot().catch((error: unknown) => {
      bootState.value = 'db-error'
      throw error
    })
    // Boot is started eagerly by repository DI, before any consumer awaits it.
    void apiPromise.catch(() => undefined)
  }
  return apiPromise
}

/** The local database boot state for the boot shell. */
export function useLocalDbBootState() {
  return readonly(bootState)
}

/**
 * Subscribes to the sync engine's run-completion signal (the worker ran a
 * sync cycle; the listener receives whether local rows were written). Returns
 * the unsubscribe function.
 */
export function onSyncRunComplete(listener: (wroteLocalData: boolean) => void): () => void {
  runCompleteListeners.add(listener)
  return () => runCompleteListeners.delete(listener)
}
