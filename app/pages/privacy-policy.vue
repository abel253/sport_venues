<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useCookieConsent } from '~/composables/useCookieConsent'

useSeoMeta({
  title: 'Privacy Policy | Combolojo SPORT',
  description:
    'Learn how Combolojo SPORT collects, uses, protects, and manages your personal data, bookings, payments, and cookie preferences.',
})

const {
  preferences,
  loadConsent,
  acceptAll,
  rejectAll,
  saveCustom,
  resetConsent,
  openModal,
} = useCookieConsent()

const localPrefs = ref({
  preferences: true,
  analytics: false,
  marketing: false,
})

const activeSection = ref('overview')
const statusMessage = ref('')
const copiedLink = ref(false)

const sections = [
  { id: 'overview', label: '1. Overview' },
  { id: 'data-collected', label: '2. Data We Collect' },
  { id: 'how-we-use', label: '3. How We Use Data' },
  { id: 'payments-security', label: '4. Payments & Security' },
  { id: 'cookies', label: '5. Cookies & Controls' },
  { id: 'rights', label: '6. Your Rights' },
  { id: 'contact', label: '7. Contact Us' },
]

const syncLocalPrefs = () => {
  localPrefs.value = {
    preferences: preferences.value.preferences,
    analytics: preferences.value.analytics,
    marketing: preferences.value.marketing,
  }
}

onMounted(() => {
  loadConsent()
  syncLocalPrefs()
})

const formattedUpdatedAt = computed(() => {
  if (!preferences.value.updatedAt) return 'Not saved yet'
  return new Date(preferences.value.updatedAt).toLocaleString()
})

function notify(msg: string) {
  statusMessage.value = msg
  setTimeout(() => {
    if (statusMessage.value === msg) statusMessage.value = ''
  }, 3500)
}

function handleSavePagePreferences() {
  saveCustom(localPrefs.value)
  notify('Cookie preferences saved.')
}

function handleAcceptAllPage() {
  acceptAll()
  syncLocalPrefs()
  notify('All optional cookies accepted.')
}

function handleRejectAllPage() {
  rejectAll()
  syncLocalPrefs()
  notify('All optional cookies rejected.')
}

function handleResetPage() {
  resetConsent()
  syncLocalPrefs()
  notify('Consent reset. Preferences modal opened.')
}

function handleDownloadJson() {
  const payload = {
    platform: 'Combolojo SPORT',
    policyVersion: '2026.1',
    exportedAt: new Date().toISOString(),
    consent: preferences.value,
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'combolojo-privacy-preferences.json'
  link.click()
  URL.revokeObjectURL(url)
  notify('Privacy preferences exported as JSON.')
}

async function handleCopyLink() {
  if (!import.meta.client) return
  await navigator.clipboard?.writeText(window.location.href)
  copiedLink.value = true
  notify('Privacy Policy link copied.')
  setTimeout(() => {
    copiedLink.value = false
  }, 2000)
}

function handlePrint() {
  if (import.meta.client) {
    window.print()
  }
}
</script>

<template>
  <main class="min-h-screen bg-[#f7faf8] pt-24 pb-20 dark:bg-[#0b1120]">
    <div class="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
      <!-- Header Card -->
      <section class="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-10">
        <div class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span class="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#15803D] dark:bg-emerald-950/60 dark:text-lime-300">
              Legal & Privacy • Effective December 2026
            </span>
            <h1 class="mt-3 text-3xl font-black tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              Privacy Policy
            </h1>
            <p class="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">
              How Combolojo SPORT handles account information, venue reservations, partner listings,
              payment flows, and your cookie choices.
            </p>
          </div>

          <div class="flex flex-wrap gap-2 print:hidden">
            <button
              type="button"
              class="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              @click="handleCopyLink"
            >
              {{ copiedLink ? 'Copied!' : 'Copy Link' }}
            </button>
            <button
              type="button"
              class="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              @click="handleDownloadJson"
            >
              Export JSON
            </button>
            <button
              type="button"
              class="rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#15803D]"
              @click="handlePrint"
            >
              Print / Save PDF
            </button>
          </div>
        </div>

        <div
          v-if="statusMessage"
          class="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-lime-300"
        >
          {{ statusMessage }}
        </div>
      </section>

      <!-- Content Grid -->
      <div class="mt-8 grid gap-8 lg:grid-cols-12">
        <!-- Sticky TOC -->
        <aside class="lg:col-span-4 print:hidden">
          <div class="sticky top-28 space-y-4">
            <nav
              aria-label="Table of contents"
              class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <p class="px-2 pb-2 text-xs font-black uppercase tracking-wider text-slate-400">
                On this page
              </p>
              <ul class="space-y-1">
                <li v-for="item in sections" :key="item.id">
                  <a
                    :href="`#${item.id}`"
                    class="block rounded-lg px-3 py-2 text-sm font-semibold transition"
                    :class="activeSection === item.id
                      ? 'bg-emerald-50 text-[#15803D] dark:bg-emerald-950/60 dark:text-lime-300'
                      : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'"
                    @click="activeSection = item.id"
                  >
                    {{ item.label }}
                  </a>
                </li>
              </ul>
            </nav>

            <!-- Live Consent Summary -->
            <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <p class="text-xs font-black uppercase tracking-wider text-slate-400">
                Current Consent Status
              </p>
              <p class="mt-2 text-sm font-bold capitalize text-slate-900 dark:text-white">
                {{ preferences.decision || 'Pending' }}
              </p>
              <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Updated: {{ formattedUpdatedAt }}
              </p>
              <button
                type="button"
                class="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                @click="openModal"
              >
                Re-open Consent Modal
              </button>
            </div>
          </div>
        </aside>

        <!-- Main Policy Body -->
        <div class="space-y-6 lg:col-span-8">
          <section id="overview" class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 class="text-xl font-black text-slate-900 dark:text-white">1. Overview</h2>
            <p class="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
              Combolojo SPORT connects players, teams, and venue partners across Ethiopia. This Privacy
              Policy explains what information we collect when you browse venues, create an account,
              manage bookings, or interact with our platform.
            </p>
          </section>

          <section id="data-collected" class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 class="text-xl font-black text-slate-900 dark:text-white">2. Data We Collect</h2>
            <ul class="mt-3 list-disc space-y-2 pl-5 text-sm leading-7 text-slate-600 dark:text-slate-300">
              <li><strong>Account Details:</strong> Name, email address, phone number, role, and profile avatar.</li>
              <li><strong>Booking & Venue Records:</strong> Selected sports, time slots, venue listings, and reservation history.</li>
              <li><strong>Technical Logs:</strong> Browser type, approximate location/city filter, and error diagnostics.</li>
            </ul>
          </section>

          <section id="how-we-use" class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 class="text-xl font-black text-slate-900 dark:text-white">3. How We Use Data</h2>
            <p class="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
              We use your information to authenticate sessions, prevent double-bookings, support partner
              approvals, deliver booking confirmations, and keep the platform secure.
            </p>
          </section>

          <section id="payments-security" class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 class="text-xl font-black text-slate-900 dark:text-white">4. Payments & Security</h2>
            <p class="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
              Payments are processed through authorized payment gateways (such as Chapa where enabled).
              We do not store raw card PINs on our application servers, and we enforce HTTPS, access
              controls, and role-based permissions.
            </p>
          </section>

          <!-- Interactive Cookie Controls Section -->
          <section id="cookies" class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 class="text-xl font-black text-slate-900 dark:text-white">5. Cookies & Controls</h2>
            <p class="mt-2 text-sm leading-7 text-slate-600 dark:text-slate-300">
              Essential storage stays active so login, theme selection, and bookings work reliably.
              Toggle optional categories below:
            </p>

            <div class="mt-4 space-y-3">
              <div class="flex items-center justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                <div>
                  <p class="text-sm font-bold text-slate-900 dark:text-white">Essential Storage</p>
                  <p class="text-xs text-slate-500 dark:text-slate-400">Authentication, slot locks, and security</p>
                </div>
                <span class="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#15803D] dark:bg-emerald-950/60 dark:text-lime-300">
                  Always Active
                </span>
              </div>

              <label class="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                <div>
                  <p class="text-sm font-bold text-slate-900 dark:text-white">Preferences</p>
                  <p class="text-xs text-slate-500 dark:text-slate-400">Light/Night theme and city defaults</p>
                </div>
                <input v-model="localPrefs.preferences" type="checkbox" class="h-4 w-4 accent-[#16A34A]" />
              </label>

              <label class="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                <div>
                  <p class="text-sm font-bold text-slate-900 dark:text-white">Analytics</p>
                  <p class="text-xs text-slate-500 dark:text-slate-400">Anonymized traffic and feature usage</p>
                </div>
                <input v-model="localPrefs.analytics" type="checkbox" class="h-4 w-4 accent-[#16A34A]" />
              </label>

              <label class="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                <div>
                  <p class="text-sm font-bold text-slate-900 dark:text-white">Marketing</p>
                  <p class="text-xs text-slate-500 dark:text-slate-400">Offers, tournaments, and partner updates</p>
                </div>
                <input v-model="localPrefs.marketing" type="checkbox" class="h-4 w-4 accent-[#16A34A]" />
              </label>
            </div>

            <div class="mt-5 flex flex-wrap gap-2.5 print:hidden">
              <button
                type="button"
                class="rounded-xl bg-[#16A34A] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#15803D]"
                @click="handleSavePagePreferences"
              >
                Save Preferences
              </button>
              <button
                type="button"
                class="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                @click="handleAcceptAllPage"
              >
                Accept All
              </button>
              <button
                type="button"
                class="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                @click="handleRejectAllPage"
              >
                Reject All
              </button>
              <button
                type="button"
                class="rounded-xl border border-amber-300 px-4 py-2.5 text-xs font-bold text-amber-700 transition hover:bg-amber-50 dark:border-amber-700 dark:text-amber-300 dark:hover:bg-amber-950/40"
                @click="handleResetPage"
              >
                Reset Consent
              </button>
            </div>
          </section>

          <section id="rights" class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 class="text-xl font-black text-slate-900 dark:text-white">6. Your Rights</h2>
            <p class="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
              You can access or update your profile details, export your saved cookie preferences
              above, withdraw optional consent at any time, or request account deletion.
            </p>
          </section>

          <section id="contact" class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 class="text-xl font-black text-slate-900 dark:text-white">7. Contact Us</h2>
            <p class="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
              For privacy inquiries or data requests regarding Combolojo SPORT, reach out via our
              <NuxtLink to="/contact" class="font-semibold text-[#16A34A] underline">
                Contact page
              </NuxtLink>
              or call +251 945 800 348 / +251 941 424 529.
            </p>
          </section>
        </div>
      </div>
    </div>
  </main>
</template>