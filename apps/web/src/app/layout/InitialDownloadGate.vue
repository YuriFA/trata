<script setup lang="ts">
import { computed, ref } from 'vue'
import { useOnline } from '@vueuse/core'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/entities/session'
import { useSyncController } from '@/shared/lib/local-db'
import { Button } from '@/shared/ui/button'
import { Spinner } from '@/shared/ui/spinner'

const { t, n } = useI18n()
const auth = useAuthStore()
const { engineState, runSkipped, runNow } = useSyncController()
const online = useOnline()
const signingOut = ref(false)

const download = computed(() => engineState.value.initialDownload)
const showGate = computed(
  () => auth.isAuthenticated && !download.value?.complete && !download.value?.legacyDataAvailable,
)
const failed = computed(() => {
  const { running, paused, lastRunOutcome } = engineState.value
  return (
    !online.value ||
    paused ||
    (!running && (runSkipped.value || lastRunOutcome?.pullCaughtUp === false))
  )
})

async function handleSignOut() {
  signingOut.value = true
  try {
    await auth.logout()
  } finally {
    signingOut.value = false
  }
}
</script>

<template>
  <slot v-if="!showGate" />
  <main
    v-else
    class="flex min-h-dvh items-center justify-center p-6"
    data-testid="initial-download"
    aria-labelledby="initial-download-title"
  >
    <div class="w-full max-w-sm space-y-5 text-center">
      <div v-if="failed" role="alert" class="space-y-2">
        <h1 id="initial-download-title" class="text-2xl font-semibold">
          {{ engineState.paused ? t('sync.status.paused') : t('initialDownload.failedTitle') }}
        </h1>
        <p class="text-sm text-muted-foreground">
          {{
            engineState.paused
              ? t('initialDownload.sessionExpired')
              : t('initialDownload.failedDescription')
          }}
        </p>
      </div>
      <div v-else role="status" class="space-y-2">
        <Spinner class="mx-auto mb-4 size-6 text-primary" aria-hidden="true" />
        <h1 id="initial-download-title" class="text-2xl font-semibold">
          {{ t('initialDownload.title') }}
        </h1>
        <p class="text-sm text-muted-foreground">{{ t('initialDownload.description') }}</p>
      </div>
      <p
        v-if="download?.pulled"
        class="text-sm text-muted-foreground tabular-nums"
        aria-live="polite"
        data-testid="initial-download-progress"
      >
        {{ t('initialDownload.progress', { count: n(download.pulled) }) }}
      </p>
      <div v-if="failed" class="flex flex-wrap justify-center gap-2">
        <Button v-if="!engineState.paused" :disabled="signingOut" @click="runNow(true)">
          {{ t('initialDownload.retry') }}
        </Button>
        <Button
          :variant="engineState.paused ? 'default' : 'secondary'"
          :loading="signingOut"
          @click="handleSignOut"
        >
          {{ t('auth.signOut') }}
        </Button>
      </div>
    </div>
  </main>
</template>
