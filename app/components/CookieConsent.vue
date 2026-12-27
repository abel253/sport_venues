<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { useCookieConsent } from '~/composables/useCookieConsent'
import { useSmasher } from '~/composables/useSmasher'

const route = useRoute()
const smasher = useSmasher()

const {
  preferences,
  isModalOpen,
  hasHydrated,
  loadConsent,
  acceptAll,
  rejectAll,
  saveCustom,
  closeModal,
  openModal,
} = useCookieConsent()

const showSettings = ref(false)
const draftPreferences = ref(true)
const draftAnalytics = ref(false)
const draftMarketing = ref(false)

watch(isModalOpen, (open) => {
  if (open) {
    draftPreferences.value = preferences.value.preferences
    draftAnalytics.value = preferences.value.analytics
    draftMarketing.value = preferences.value.marketing
    showSettings.value = false
  }
})

watch(
  () => route.path,
  (path) => {
    if (
      hasHydrated.value &&
      !preferences.value.decision &&
      path !== '/privacy-policy'
    ) {
      openModal()
    }
  }
)

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && isModalOpen.value && preferences.value.decision) {
    closeModal()
  }
}

onMounted(() => {
  loadConsent()
  if (import.meta.client) {
    window.addEventListener('keydown', handleKeydown)
  }
})

onUnmounted(() => {
  if (import.meta.client) {
    window.removeEventListener('keydown', handleKeydown)
  }
})

function handleAcceptAll() {
  acceptAll()
  smasher.success('All cookie preferences saved.')
}

function handleRejectAll() {
  rejectAll()
  smasher.info('Only essential cookies are active.')
}

function handleSaveCustom() {
  saveCustom({
    preferences: draftPreferences.value,
    analytics: draftAnalytics.value,
    marketing: draftMarketing.value,
  })
  smasher.success('Custom cookie preferences saved.')
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="isModalOpen"
      class="fixed inset-0 z-[140] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Cookie preferences"
    >
      <div class="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <p class="text-base font-black text-slate-900 dark:text-white">
          Cookies & Privacy
        </p>

        <p class="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
          We use cookies to enhance your experience on Combolojo SPORT, save your preferences,
          and measure platform performance. Read our
          <NuxtLink
            to="/privacy-policy"
            class="font-semibold text-[#16A34A] underline"
            @click="closeModal"
          >
            Privacy Policy
          </NuxtLink>.
        </p>

        <div v-if="!showSettings" class="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            class="w-full rounded-lg bg-[#16A34A] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#15803D]"
            @click="handleAcceptAll"
          >
            Accept All Cookies
          </button>

          <button
            type="button"
            class="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-100 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800"
            @click="handleRejectAll"
          >
            Reject All
          </button>

          <button
            type="button"
            class="w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800/70"
            @click="showSettings = true"
          >
            Cookies Settings
          </button>
        </div>

        <div v-else class="mt-5 space-y-3 text-left">
          <div class="flex items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-700">
            <div>
              <p class="text-sm font-bold text-slate-900 dark:text-white">Essential</p>
              <p class="text-xs text-slate-500 dark:text-slate-400">Auth, bookings, and security</p>
            </div>
            <span class="text-xs font-bold text-[#16A34A]">Always On</span>
          </div>

          <label class="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-700">
            <div>
              <p class="text-sm font-bold text-slate-900 dark:text-white">Preferences</p>
              <p class="text-xs text-slate-500 dark:text-slate-400">Theme and city filters</p>
            </div>
            <input v-model="draftPreferences" type="checkbox" class="h-4 w-4 accent-[#16A34A]" />
          </label>

          <label class="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-700">
            <div>
              <p class="text-sm font-bold text-slate-900 dark:text-white">Analytics</p>
              <p class="text-xs text-slate-500 dark:text-slate-400">Usage metrics and improvements</p>
            </div>
            <input v-model="draftAnalytics" type="checkbox" class="h-4 w-4 accent-[#16A34A]" />
          </label>

          <label class="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-700">
            <div>
              <p class="text-sm font-bold text-slate-900 dark:text-white">Marketing</p>
              <p class="text-xs text-slate-500 dark:text-slate-400">Promotions and venue updates</p>
            </div>
            <input v-model="draftMarketing" type="checkbox" class="h-4 w-4 accent-[#16A34A]" />
          </label>

          <div class="flex gap-2 pt-1">
            <button
              type="button"
              class="flex-1 rounded-lg border border-slate-300 px-3 py-2.5 text-xs font-bold text-slate-700 dark:border-slate-600 dark:text-slate-200"
              @click="showSettings = false"
            >
              Back
            </button>
            <button
              type="button"
              class="flex-1 rounded-lg bg-[#16A34A] px-3 py-2.5 text-xs font-bold text-white hover:bg-[#15803D]"
              @click="handleSaveCustom"
            >
              Save Preferences
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>