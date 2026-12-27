<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useAuthStore } from '~/stores/auth'
import { useSmasher } from '~/composables/useSmasher'

definePageMeta({
  layout: 'admin',
  middleware: 'auth',
})

interface Venue {
  id: number
  name: string
}

interface Slot {
  id: number
  time: string
  status: 'available' | 'booked' | 'blocked' | 'closed'
  price?: string
  bookedBy?: string
  phone?: string
  paymentStatus?: string
}

const config = useRuntimeConfig()
const authStore = useAuthStore()
const smasher = useSmasher()

const venues = ref<Venue[]>([])
const selectedVenueId = ref<number | null>(null)
const selectedDate = ref(new Date().toISOString().split('T')[0])
const timeSlots = ref<Slot[]>([])
const isLoading = ref(true)
const isLoadingSlots = ref(false)
const togglingSlotId = ref<number | null>(null)
const errorMessage = ref('')

const apiBase = computed(() => {
  const base = String(config.public.apiBase || 'https://combolojo.etsgood.com/api').replace(/\/+$/, '')
  return base.endsWith('/api') ? base : `${base}/api`
})

const getToken = () =>
  authStore.token || (import.meta.client ? localStorage.getItem('auth_token') || '' : '')

const isClosedOrBlocked = (status?: string) =>
  status === 'blocked' || status === 'closed'

const fetchVenues = async () => {
  isLoading.value = true
  try {
    const res: any = await $fetch(`${apiBase.value}/admin/venues`, {
      headers: { Authorization: `Bearer ${getToken()}`, Accept: 'application/json' },
    })
    const list = Array.isArray(res) ? res : (res?.data || res?.venues || [])
    venues.value = Array.isArray(list) ? list : []
  } catch (e: any) {
    errorMessage.value = e?.data?.message || 'Failed to load fields.'
  } finally {
    isLoading.value = false
  }
}

const fetchSlots = async () => {
  if (!selectedVenueId.value) {
    timeSlots.value = []
    return
  }
  isLoadingSlots.value = true
  errorMessage.value = ''
  timeSlots.value = []
  try {
    const res: any = await $fetch(
      `${apiBase.value}/my-venues/${selectedVenueId.value}/schedule?date=${selectedDate.value}&field_id=${selectedVenueId.value}`,
      { headers: { Authorization: `Bearer ${getToken()}`, Accept: 'application/json' } }
    )
    const list = Array.isArray(res) ? res : (res?.slots || res?.data || [])
    timeSlots.value = Array.isArray(list)
      ? list.map((s: any) => ({
          ...s,
          status: s.status === 'closed' ? 'blocked' : (s.status || 'available'),
        }))
      : []
  } catch (e: any) {
    errorMessage.value = e?.data?.message || 'Failed to load schedule.'
  } finally {
    isLoadingSlots.value = false
  }
}

const handleSlotClick = async (slot: Slot) => {
  if (!selectedVenueId.value) {
    smasher.error('Please select a field/court first.')
    return
  }
  if (slot.status === 'booked' || togglingSlotId.value === slot.id) return

  const previousStatus = slot.status
  const nextStatus = slot.status === 'available' ? 'blocked' : 'available'
  slot.status = nextStatus
  togglingSlotId.value = slot.id

  try {
    const res: any = await $fetch(
      `${apiBase.value}/my-venues/${selectedVenueId.value}/schedule/toggle-block`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${getToken()}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: {
          field_id: selectedVenueId.value,
          venue_id: selectedVenueId.value,
          date: selectedDate.value,
          hour: slot.id,
          time_slot: slot.time,
          status: nextStatus === 'blocked' ? 'closed' : 'open',
        },
      }
    )
    smasher.success(res?.message || `${slot.time} marked as ${nextStatus === 'blocked' ? 'CLOSED' : 'OPEN'}.`)
  } catch (e: any) {
    slot.status = previousStatus
    smasher.error(e?.data?.message || 'Failed to update slot.')
  } finally {
    togglingSlotId.value = null
  }
}

onMounted(async () => {
  authStore.init()
  await fetchVenues()
})

watch([selectedVenueId, selectedDate], ([newVenue]) => {
  if (!newVenue) {
    timeSlots.value = []
    return
  }
  fetchSlots()
})

const selectedVenueName = computed(() => venues.value.find((v) => v.id === selectedVenueId.value)?.name || '')
const totalSlots = computed(() => timeSlots.value.length)
const bookedSlots = computed(() => timeSlots.value.filter((s) => s.status === 'booked').length)
const availableSlots = computed(() => timeSlots.value.filter((s) => s.status === 'available').length)
const blockedSlots = computed(() => timeSlots.value.filter((s) => isClosedOrBlocked(s.status)).length)
</script>

<template>
  <div class="min-h-screen bg-[#F8FAFC] p-4 sm:p-6 lg:p-8">
    <div class="mx-auto max-w-7xl space-y-6">
      <header class="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 md:flex-row md:items-end">
        <div>
          <p class="text-xs font-bold uppercase tracking-widest text-emerald-600">Admin Schedule</p>
          <h1 class="mt-1 text-3xl font-black tracking-tight text-slate-900">Field Schedule Management</h1>
          <p class="mt-1 text-sm text-slate-500">
            {{ selectedVenueName ? `Managing ${selectedVenueName}` : 'Select a field/court to view or toggle its slots.' }}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <select
            v-model="selectedVenueId"
            :disabled="isLoading || isLoadingSlots"
            class="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 outline-none focus:border-emerald-500"
          >
            <option :value="null">— Select a Field / Court —</option>
            <option v-for="venue in venues" :key="venue.id" :value="venue.id">{{ venue.name }}</option>
          </select>

          <input
            v-model="selectedDate"
            type="date"
            :disabled="!selectedVenueId || isLoadingSlots"
            class="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 outline-none focus:border-emerald-500 disabled:opacity-50"
          />
        </div>
      </header>

      <div v-if="errorMessage" class="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-semibold text-red-700">
        {{ errorMessage }}
      </div>

      <div v-if="!selectedVenueId" class="rounded-2xl border border-amber-200 bg-amber-50/70 p-10 text-center">
        <h2 class="text-lg font-black text-slate-900">Select a Field First</h2>
        <p class="mt-1 text-sm text-slate-600">
          Choose a field/court from the dropdown above to manage its OPEN / CLOSED slots.
        </p>
      </div>

      <template v-else>
        <div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div class="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm">
            <span class="text-[10px] font-bold uppercase text-slate-500">Total Slots</span>
            <div class="mt-1 text-3xl font-black text-slate-900">{{ totalSlots }}</div>
          </div>
          <div class="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center shadow-sm">
            <span class="text-[10px] font-bold uppercase text-emerald-700">Available</span>
            <div class="mt-1 text-3xl font-black text-emerald-700">{{ availableSlots }}</div>
          </div>
          <div class="rounded-2xl border border-blue-200 bg-blue-50 p-5 text-center shadow-sm">
            <span class="text-[10px] font-bold uppercase text-blue-700">Booked</span>
            <div class="mt-1 text-3xl font-black text-blue-700">{{ bookedSlots }}</div>
          </div>
          <div class="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-center shadow-sm">
            <span class="text-[10px] font-bold uppercase text-rose-700">Blocked / Closed</span>
            <div class="mt-1 text-3xl font-black text-rose-700">{{ blockedSlots }}</div>
          </div>
        </div>

        <div v-if="isLoadingSlots" class="py-12 text-center text-sm text-slate-500">Loading schedule…</div>

        <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <div
            v-for="slot in timeSlots"
            :key="`${selectedVenueId}-${slot.id}`"
            @click="handleSlotClick(slot)"
            class="flex h-32 cursor-pointer flex-col justify-between rounded-2xl border-2 p-4 shadow-sm transition-all hover:-translate-y-1"
            :class="[
              togglingSlotId === slot.id ? 'pointer-events-none opacity-60' : '',
              slot.status === 'available'
                ? 'border-emerald-200 bg-emerald-50'
                : slot.status === 'booked'
                  ? 'border-blue-200 bg-blue-50'
                  : 'border-rose-200 bg-rose-50',
            ]"
          >
            <div class="flex items-start justify-between">
              <span class="font-mono text-base font-bold text-slate-900">{{ slot.time }}</span>
              <span
                class="rounded-md border px-2 py-0.5 text-[10px] font-black uppercase"
                :class="{
                  'border-emerald-300 bg-emerald-100 text-emerald-700': slot.status === 'available',
                  'border-blue-300 bg-blue-100 text-blue-700': slot.status === 'booked',
                  'border-rose-300 bg-rose-100 text-rose-700': isClosedOrBlocked(slot.status),
                }"
              >
                {{ slot.status === 'available' ? 'Open' : slot.status === 'booked' ? 'Booked' : 'Closed' }}
              </span>
            </div>
            <div class="text-sm font-bold" :class="slot.status === 'booked' ? 'text-blue-700' : slot.status === 'available' ? 'text-emerald-700' : 'text-rose-700'">
              {{ slot.status === 'booked' ? (slot.bookedBy || 'Customer') : slot.status === 'available' ? 'Open — Click to close' : '🔒 Closed — Click to open' }}
            </div>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>
