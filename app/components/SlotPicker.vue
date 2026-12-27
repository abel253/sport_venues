<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useAuthStore } from '~/stores/auth'
import { useSmasher } from '~/composables/useSmasher'

interface Slot {
  id: number
  time: string
  price: number | string
  status: 'available' | 'booked' | 'blocked' | 'closed'
}

const props = withDefaults(
  defineProps<{
    venueId?: number | null
    fieldId?: number | null
  }>(),
  {
    venueId: null,
    fieldId: null,
  }
)

const emit = defineEmits<{
  (e: 'booked', payload: { fieldId: number; date: string; slot: Slot }): void
}>()

const config = useRuntimeConfig()
const authStore = useAuthStore()
const smasher = useSmasher()

const apiBase = computed(() => {
  const base = String(config.public.apiBase || 'https://combolojo.etsgood.com/api').replace(/\/+$/, '')
  return base.endsWith('/api') ? base : `${base}/api`
})

const activeFieldId = computed(() => props.fieldId ?? props.venueId ?? null)
const currentDate = ref(new Date())
const selectedSlotId = ref<number | null>(null)
const slots = ref<Slot[]>([])
const loading = ref(false)
const bookingSubmitting = ref(false)

const dateIso = computed(() => currentDate.value.toISOString().split('T')[0] || '')

const formattedDate = computed(() =>
  currentDate.value.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
)

const isClosedOrBlocked = (slot: Slot) =>
  slot.status === 'blocked' || slot.status === 'closed'

const isSlotDisabled = (slot: Slot) =>
  slot.status === 'booked' || isClosedOrBlocked(slot)

const selectedSlot = computed(
  () => slots.value.find((s) => s.id === selectedSlotId.value) || null
)

const fetchAvailableSlots = async () => {
  if (!activeFieldId.value) {
    slots.value = []
    return
  }

  loading.value = true
  selectedSlotId.value = null
  try {
    const res: any = await $fetch(`${apiBase.value}/available-time-slots`, {
      query: {
        venue_id: activeFieldId.value,
        field_id: activeFieldId.value,
        date: dateIso.value,
      },
      headers: { Accept: 'application/json' },
    })

    const raw = Array.isArray(res) ? res : (res?.slots || res?.data || [])
    slots.value = Array.isArray(raw)
      ? raw.map((s: any, idx: number) => ({
          id: Number(s.id ?? s.hour ?? idx + 1),
          time: String(s.time || s.time_slot || ''),
          price: s.price ?? s.price_per_hour ?? 0,
          status:
            s.status === 'closed' || s.status === 'blocked' || s.is_blocked
              ? 'closed'
              : s.status === 'booked' || s.is_booked || s.isBooked
                ? 'booked'
                : 'available',
        }))
      : []
  } catch (error: any) {
    slots.value = []
    smasher.error(error?.data?.message || 'Unable to load available time slots.')
  } finally {
    loading.value = false
  }
}

const changeDate = (days: number) => {
  const next = new Date(currentDate.value)
  next.setDate(next.getDate() + days)
  currentDate.value = next
}

const selectSlot = (slot: Slot) => {
  if (isClosedOrBlocked(slot)) {
    smasher.error('This time slot is closed for the selected field and cannot be booked.')
    return
  }
  if (slot.status === 'booked') {
    smasher.error('This time slot is already booked.')
    return
  }
  selectedSlotId.value = selectedSlotId.value === slot.id ? null : slot.id
}

const confirmBooking = async () => {
  if (!activeFieldId.value) {
    smasher.error('Please select a field first.')
    return
  }
  if (!selectedSlot.value || isSlotDisabled(selectedSlot.value)) {
    smasher.error('This time slot is closed or unavailable for the selected field.')
    return
  }
  if (!authStore.token) {
    smasher.error('Please sign in to complete your booking.')
    await navigateTo(`/auth?redirect=${encodeURIComponent(`/venues/${activeFieldId.value}`)}`)
    return
  }

  bookingSubmitting.value = true
  try {
    await $fetch(`${apiBase.value}/bookings`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${authStore.token}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: {
        venue_id: activeFieldId.value,
        field_id: activeFieldId.value,
        date: dateIso.value,
        hour: selectedSlot.value.id,
        time_slot: selectedSlot.value.time,
      },
    })

    smasher.success(`Booked ${selectedSlot.value.time} successfully!`)
    emit('booked', {
      fieldId: activeFieldId.value,
      date: dateIso.value,
      slot: selectedSlot.value,
    })
    await fetchAvailableSlots()
  } catch (error: any) {
    smasher.error(
      error?.data?.message ||
        'This time slot is closed or no longer available.'
    )
    await fetchAvailableSlots()
  } finally {
    bookingSubmitting.value = false
  }
}

watch([activeFieldId, dateIso], () => {
  fetchAvailableSlots()
})

onMounted(() => {
  authStore.init()
  fetchAvailableSlots()
})
</script>

<template>
  <div class="mx-auto w-full max-w-4xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
    <!-- Header & Date Selection -->
    <div class="mb-6 flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
      <div>
        <h3 class="text-xl font-bold text-slate-900">Select Time Slot</h3>
        <p class="text-sm text-slate-500">Choose an open slot for this field</p>
      </div>

      <div class="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1.5">
        <button
          type="button"
          class="rounded-lg p-2 text-slate-600 transition hover:bg-white hover:shadow-sm"
          @click="changeDate(-1)"
        >
          ‹
        </button>
        <span class="px-3 text-sm font-semibold text-slate-800">
          {{ formattedDate }}
        </span>
        <button
          type="button"
          class="rounded-lg p-2 text-slate-600 transition hover:bg-white hover:shadow-sm"
          @click="changeDate(1)"
        >
          ›
        </button>
      </div>
    </div>

    <!-- Legend -->
    <div class="mb-6 flex flex-wrap items-center gap-5 text-xs font-medium text-slate-600">
      <div class="flex items-center gap-2">
        <span class="h-3 w-3 rounded-full bg-emerald-500"></span>
        <span>Open (Available)</span>
      </div>
      <div class="flex items-center gap-2">
        <span class="h-3 w-3 rounded-full bg-blue-400"></span>
        <span>Booked</span>
      </div>
      <div class="flex items-center gap-2">
        <span class="h-3 w-3 rounded-full bg-rose-400"></span>
        <span>Closed (Unavailable)</span>
      </div>
    </div>

    <div v-if="!activeFieldId" class="rounded-xl border border-amber-200 bg-amber-50 p-6 text-center text-sm font-semibold text-amber-800">
      Please select a field/court first to view available time slots.
    </div>

    <div v-else-if="loading" class="py-10 text-center text-sm text-slate-500">
      Loading time slots...
    </div>

    <div v-else-if="slots.length === 0" class="py-10 text-center text-sm text-slate-500">
      No slots available for this field on {{ formattedDate }}.
    </div>

    <!-- Time Slots Grid -->
    <div v-else class="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
      <button
        v-for="slot in slots"
        :key="slot.id"
        type="button"
        :disabled="isSlotDisabled(slot)"
        :class="[
          'flex flex-col items-center gap-1 rounded-xl border px-4 py-3 text-sm font-semibold transition-all duration-200',
          isClosedOrBlocked(slot)
            ? 'cursor-not-allowed border-rose-200 bg-rose-50 text-rose-500 opacity-80'
            : slot.status === 'booked'
              ? 'cursor-not-allowed border-blue-200 bg-blue-50 text-blue-400 line-through'
              : selectedSlotId === slot.id
                ? 'scale-105 border-emerald-600 bg-emerald-600 text-white shadow-md shadow-emerald-200'
                : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-500 hover:text-emerald-600',
        ]"
        @click="selectSlot(slot)"
      >
        <span>{{ slot.time }}</span>
        <span class="font-mono text-xs opacity-85">
          <template v-if="isClosedOrBlocked(slot)">🔒 Closed</template>
          <template v-else-if="slot.status === 'booked'">Booked</template>
          <template v-else>{{ slot.price }} ETB</template>
        </span>
      </button>
    </div>

    <!-- Selected Slot Summary Bar -->
    <div
      v-if="selectedSlot"
      class="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-4"
    >
      <div>
        <span class="block text-xs font-semibold uppercase tracking-wider text-emerald-800">
          Selected Slot
        </span>
        <p class="text-base font-bold text-emerald-950">
          {{ formattedDate }} — {{ selectedSlot.time }}
        </p>
      </div>
      <button
        type="button"
        :disabled="bookingSubmitting"
        class="rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-emerald-700 disabled:opacity-50"
        @click="confirmBooking"
      >
        {{ bookingSubmitting ? 'Booking...' : 'Proceed →' }}
      </button>
    </div>
  </div>
</template>
