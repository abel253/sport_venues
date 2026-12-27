<script setup lang="ts">
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue'
import { useAuthStore } from '~/stores/auth'
import { useSmasher } from '~/composables/useSmasher'

definePageMeta({
  layout: 'partner',
  middleware: 'auth',
})

interface Booking {
  id: number
  booking_code?: string
  customer: string
  phone_number?: string
  email?: string
  venue_id: number
  venue_name: string
  date: string
  date_raw: string | null
  time: string
  amount: string
  total_price?: number
  status: string
  payment_status?: string
  booking_source?: string
  source?: string
  number_of_players?: number
  special_requests?: string
}

interface PartnerVenue {
  id: number
  name: string
  price_per_hour?: number
}

interface Stats {
  total: number
  confirmed: number
  pending: number
  cancelled: number
  today: number
  venues: number
}

const config = useRuntimeConfig()
const authStore = useAuthStore()
const smasher = useSmasher()

const bookings = ref<Booking[]>([])
const myVenues = ref<PartnerVenue[]>([])
const stats = ref<Stats>({
  total: 0,
  confirmed: 0,
  pending: 0,
  cancelled: 0,
  today: 0,
  venues: 0,
})

const isLoading = ref(true)
const isSaving = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const selectedBooking = ref<Booking | null>(null)

const statusFilter = ref('All')
const sourceFilter = ref('all')
const dateFilter = ref('')
const viewMode = ref<'list' | 'calendar'>('list')

// Manual partner booking modal
const showCreateModal = ref(false)
const creatingBooking = ref(false)
const createForm = reactive({
  venue_id: '' as string | number,
  user_name: '',
  phone_number: '',
  email: '',
  sport_type: 'Football',
  date: new Date().toISOString().split('T')[0] || '',
  start_hour: 10,
  duration: 1,
  number_of_players: 10,
  payment_method: 'pay_at_venue',
  payment_status: 'unpaid',
  special_requests: '',
})

const apiBase = computed(() => {
  const base = String(config.public.apiBase || 'https://combolojo.etsgood.com/api').replace(/\/+$/, '')
  return base.endsWith('/api') ? base : `${base}/api`
})

const getToken = (): string => {
  if (authStore?.token) return String(authStore.token)
  if (import.meta.client) {
    const c = useCookie<string | null>('auth_token')
    if (c.value) return c.value
    const ls = localStorage.getItem('auth_token') || localStorage.getItem('token')
    if (ls) return ls
  }
  return ''
}

const normalizeSource = (b: Booking) => {
  const raw = String(b.booking_source || b.source || '').trim().toLowerCase()
  if (raw === 'website' || raw === 'web') return 'website'
  if (raw === 'partner') return 'partner'
  if (raw === 'admin') return 'admin'
  return 'mobile_app'
}

const sourceLabel = (b: Booking) => {
  const s = normalizeSource(b)
  if (s === 'website') return 'Website'
  if (s === 'partner') return 'Partner'
  if (s === 'admin') return 'Admin'
  return 'Mobile App'
}

const fetchMyVenues = async () => {
  try {
    const res: any = await $fetch(`${apiBase.value}/my-venues`, {
      headers: { Authorization: `Bearer ${getToken()}`, Accept: 'application/json' },
    })
    const list = Array.isArray(res) ? res : (res?.data || res?.venues || [])
    myVenues.value = Array.isArray(list) ? list : []
    if (myVenues.value.length > 0 && !createForm.venue_id) {
      createForm.venue_id = myVenues.value[0]!.id
    }
  } catch {
    myVenues.value = []
  }
}

const fetchBookings = async () => {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const params = new URLSearchParams()
    if (statusFilter.value !== 'All') params.append('status', statusFilter.value)
    if (dateFilter.value) params.append('date', dateFilter.value)

    const url = `${apiBase.value}/partner/bookings${params.toString() ? '?' + params.toString() : ''}`
    const response = await $fetch<any>(url, {
      headers: { Authorization: `Bearer ${getToken()}`, Accept: 'application/json' },
    })

    const loaded = Array.isArray(response) ? response : (response?.data || [])
    bookings.value = Array.isArray(loaded) ? loaded : []
  } catch (e: any) {
    console.error('Error fetching bookings:', e)
    errorMessage.value = e?.data?.message || 'Failed to load bookings.'
    bookings.value = []
  } finally {
    isLoading.value = false
  }
}

const fetchStats = async () => {
  try {
    const response = await $fetch<any>(`${apiBase.value}/partner/bookings/stats`, {
      headers: { Authorization: `Bearer ${getToken()}`, Accept: 'application/json' },
    })
    const data = response?.data || response
    stats.value = {
      total: Number(data?.total ?? 0),
      confirmed: Number(data?.confirmed ?? 0),
      pending: Number(data?.pending ?? 0),
      cancelled: Number(data?.cancelled ?? 0),
      today: Number(data?.today ?? 0),
      venues: Number(data?.venues ?? 0),
    }
  } catch {
    // Keep defaults
  }
}

const filteredBookings = computed(() => {
  return bookings.value.filter((b) => {
    if (sourceFilter.value === 'all') return true
    return normalizeSource(b) === sourceFilter.value
  })
})

const calendarGroups = computed(() => {
  const map = new Map<string, Booking[]>()
  filteredBookings.value.forEach((b) => {
    const key = b.date || 'Unscheduled'
    if (!map.has(key)) map.set(key, [])
    map.get(key)!.push(b)
  })
  return Array.from(map.entries()).map(([date, items]) => ({ date, items }))
})

const confirmedRevenue = computed(() => {
  return bookings.value
    .filter((b) => ['confirmed', 'approved', 'completed'].includes(String(b.status || '').toLowerCase()))
    .reduce((sum, b) => {
      const n = Number(b.total_price ?? String(b.amount || '').replace(/,/g, ''))
      return sum + (Number.isFinite(n) ? n : 0)
    }, 0)
})

const selectedCreateVenue = computed(() =>
  myVenues.value.find((v) => Number(v.id) === Number(createForm.venue_id)) || null
)

const createEstimatedPrice = computed(() => {
  const rate = Number(selectedCreateVenue.value?.price_per_hour || 0)
  return rate * createForm.duration
})

const confirmBooking = async (booking: Booking) => {
  isSaving.value = true
  try {
    await $fetch(`${apiBase.value}/partner/bookings/${booking.id}/confirm`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${getToken()}`, Accept: 'application/json' },
    })
    smasher.success('Booking confirmed!')
    successMessage.value = 'Booking confirmed!'
    await Promise.all([fetchBookings(), fetchStats()])
    setTimeout(() => (successMessage.value = ''), 3000)
  } catch (e: any) {
    const msg = e?.data?.message || 'Failed to confirm booking.'
    errorMessage.value = msg
    smasher.error(msg)
  } finally {
    isSaving.value = false
  }
}

const rejectBooking = async (booking: Booking) => {
  if (!confirm('Are you sure you want to reject/cancel this booking?')) return

  isSaving.value = true
  try {
    await $fetch(`${apiBase.value}/partner/bookings/${booking.id}/reject`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${getToken()}`, Accept: 'application/json' },
    })
    smasher.success('Booking rejected.')
    successMessage.value = 'Booking rejected.'
    await Promise.all([fetchBookings(), fetchStats()])
    setTimeout(() => (successMessage.value = ''), 3000)
  } catch (e: any) {
    const msg = e?.data?.message || 'Failed to reject booking.'
    errorMessage.value = msg
    smasher.error(msg)
  } finally {
    isSaving.value = false
  }
}

const submitManualBooking = async () => {
  if (!createForm.venue_id || !createForm.user_name.trim() || !createForm.phone_number.trim()) {
    smasher.error('Please select your venue and enter customer name and phone.')
    return
  }

  creatingBooking.value = true
  try {
    const startH = String(createForm.start_hour).padStart(2, '0')
    const endH = String(createForm.start_hour + createForm.duration).padStart(2, '0')

    await $fetch(`${apiBase.value}/bookings`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${getToken()}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: {
        venue_id: Number(createForm.venue_id),
        field_id: Number(createForm.venue_id),
        user_name: createForm.user_name.trim(),
        phone_number: createForm.phone_number.trim(),
        email: createForm.email.trim() || null,
        start_time: `${createForm.date} ${startH}:00:00`,
        end_time: `${createForm.date} ${endH}:00:00`,
        sport_type: createForm.sport_type,
        number_of_players: createForm.number_of_players,
        pricing_type: 'per_hour',
        duration_units: createForm.duration,
        total_price: createEstimatedPrice.value,
        payment_method: createForm.payment_method,
        payment_status: createForm.payment_status,
        booking_source: 'partner',
        special_requests: createForm.special_requests.trim() || null,
      },
    })

    smasher.success('Manual booking created!')
    showCreateModal.value = false
    createForm.user_name = ''
    createForm.phone_number = ''
    createForm.email = ''
    createForm.special_requests = ''
    await Promise.all([fetchBookings(), fetchStats()])
  } catch (e: any) {
    smasher.error(e?.data?.message || 'Could not create manual booking.')
  } finally {
    creatingBooking.value = false
  }
}

const exportCsv = () => {
  if (!import.meta.client) return
  const headers = ['Booking ID', 'Source', 'Customer', 'Phone', 'Venue', 'Date', 'Time', 'Amount (ETB)', 'Status', 'Payment']
  const rows = filteredBookings.value.map((b) => [
    b.booking_code || `BK-${b.id}`,
    sourceLabel(b),
    b.customer,
    b.phone_number || '',
    b.venue_name,
    b.date,
    b.time,
    b.amount,
    b.status,
    b.payment_status || 'unpaid',
  ])
  const csv = [headers, ...rows]
    .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
    .join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `partner-bookings-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

const clearFilters = () => {
  statusFilter.value = 'All'
  sourceFilter.value = 'all'
  dateFilter.value = ''
  fetchBookings()
}

const refreshAll = async () => {
  await Promise.all([fetchBookings(), fetchStats()])
}

onMounted(async () => {
  if (authStore?.init) await authStore.init()
  await Promise.all([fetchBookings(), fetchStats(), fetchMyVenues()])
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})

const statCards = computed(() => [
  { title: 'Total Bookings', value: stats.value.total, color: 'slate', icon: '📊' },
  { title: 'Confirmed', value: stats.value.confirmed, color: 'emerald', icon: '✓' },
  { title: 'Pending', value: stats.value.pending, color: 'amber', icon: '⏳' },
  { title: 'Confirmed Revenue', value: `ETB ${confirmedRevenue.value.toLocaleString()}`, color: 'emerald', icon: '💰' },
])

const hasActiveFilter = computed(
  () => statusFilter.value !== 'All' || sourceFilter.value !== 'all' || dateFilter.value !== ''
)

function statusClass(status: string) {
  const s = status.toLowerCase()
  if (s === 'confirmed' || s === 'completed') return 'bg-green-50 text-green-700 ring-1 ring-green-200'
  if (s === 'pending') return 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
  if (s === 'cancelled' || s === 'rejected') return 'bg-red-50 text-red-700 ring-1 ring-red-200'
  return 'bg-slate-50 text-slate-700 ring-1 ring-slate-200'
}

function initials(name: string) {
  return String(name || '?')
    .split(' ')
    .slice(0, 2)
    .map((n) => n.charAt(0))
    .join('')
    .toUpperCase() || '?'
}

function viewBooking(booking: Booking) { selectedBooking.value = booking }
function closeBookingDetails() { selectedBooking.value = null }
function handleKeydown(event: KeyboardEvent) { if (event.key === 'Escape') closeBookingDetails() }
</script>

<template>
  <div class="min-h-full bg-[#f7faf8]">
    <!-- HEADER -->
    <div class="border-b border-slate-200 bg-white">
      <div class="mx-auto max-w-[1500px] px-0 py-5">
        <p class="text-sm font-semibold text-green-700">ComboLojo Sport · Partner Portal</p>

        <div class="mt-1 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h1 class="text-2xl font-black text-slate-900">My Venue Bookings</h1>
            <p class="mt-1 text-sm text-slate-500">
              Manage Website, Mobile App, and manual reservations for your venues.
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              @click="showCreateModal = true"
              class="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-500"
            >
              + Manual Booking
            </button>
            <NuxtLink
              to="/partner/schedule"
              class="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
            >
              📅 Availability
            </NuxtLink>
            <button
              type="button"
              @click="exportCsv"
              class="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
            >
              ⬇ Export Report
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- CONTENT -->
    <div class="mx-auto max-w-[1500px] px-0 py-5">
      <div v-if="successMessage" class="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-sm font-semibold text-emerald-700">
        {{ successMessage }}
      </div>
      <div v-if="errorMessage" class="mb-4 rounded-2xl border border-red-200 bg-red-50 px-5 py-3.5 text-sm font-semibold text-red-700">
        {{ errorMessage }}
      </div>

      <!-- STATS -->
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div
          v-for="stat in statCards"
          :key="stat.title"
          class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div class="flex items-start justify-between">
            <div>
              <p class="text-xs font-semibold text-slate-500">{{ stat.title }}</p>
              <p class="mt-2 text-2xl font-black text-slate-900">{{ stat.value }}</p>
            </div>
            <div class="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-lg">
              {{ stat.icon }}
            </div>
          </div>
        </div>
      </div>

      <!-- FILTERS + VIEW MODE -->
      <section class="mt-7 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div class="flex flex-col justify-between gap-4 border-b border-slate-100 p-5">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="tab in [
                  { key: 'all', label: 'All Channels' },
                  { key: 'website', label: 'Website' },
                  { key: 'mobile_app', label: 'Mobile App' },
                  { key: 'partner', label: 'Partner Manual' },
                  { key: 'admin', label: 'Admin' },
                ]"
                :key="tab.key"
                type="button"
                @click="sourceFilter = tab.key"
                class="rounded-xl px-3.5 py-2 text-xs font-bold transition"
                :class="sourceFilter === tab.key ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
              >
                {{ tab.label }}
              </button>
            </div>

            <div class="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-bold">
              <button
                type="button"
                @click="viewMode = 'list'"
                class="rounded-lg px-3 py-1.5"
                :class="viewMode === 'list' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500'"
              >
                List
              </button>
              <button
                type="button"
                @click="viewMode = 'calendar'"
                class="rounded-lg px-3 py-1.5"
                :class="viewMode === 'calendar' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500'"
              >
                Calendar
              </button>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
            <p class="text-xs text-slate-500">
              Showing {{ filteredBookings.length }} {{ filteredBookings.length === 1 ? 'booking' : 'bookings' }}
            </p>

            <div class="flex flex-wrap gap-2">
              <select
                v-model="statusFilter"
                @change="fetchBookings()"
                class="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold outline-none focus:border-green-600"
              >
                <option value="All">All Status</option>
                <option value="Pending">Pending</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Cancelled">Cancelled / Rejected</option>
              </select>

              <input
                v-model="dateFilter"
                type="date"
                @change="fetchBookings()"
                class="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold outline-none focus:border-green-600"
              />

              <button
                v-if="hasActiveFilter"
                type="button"
                @click="clearFilters"
                class="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Clear
              </button>

              <button
                type="button"
                @click="refreshAll"
                :disabled="isLoading"
                class="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                Refresh
              </button>
            </div>
          </div>
        </div>

        <!-- CALENDAR VIEW -->
        <div v-if="viewMode === 'calendar'" class="space-y-4 p-5">
          <div v-if="calendarGroups.length === 0" class="py-12 text-center text-sm text-slate-500">
            No bookings found.
          </div>
          <div v-for="group in calendarGroups" :key="group.date" class="rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
            <h3 class="text-sm font-black text-slate-900">📅 {{ group.date }}</h3>
            <div class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div
                v-for="b in group.items"
                :key="`pcal-${b.id}`"
                class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div class="flex items-center justify-between text-xs">
                  <span class="font-bold text-slate-900">{{ b.venue_name }}</span>
                  <span class="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-600">{{ sourceLabel(b) }}</span>
                </div>
                <p class="mt-1 text-sm font-semibold text-slate-800">{{ b.customer }}</p>
                <p class="text-xs text-slate-500">{{ b.time }} · ETB {{ b.amount }}</p>
                <div class="mt-3 flex items-center justify-between">
                  <span class="rounded-full px-2.5 py-0.5 text-[11px] font-bold" :class="statusClass(b.status)">{{ b.status }}</span>
                  <button type="button" @click="viewBooking(b)" class="text-xs font-bold text-emerald-700 hover:underline">
                    Details
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- TABLE VIEW -->
        <div v-else class="overflow-x-auto">
          <div v-if="isLoading" class="p-12 text-center text-sm text-slate-500">
            Loading bookings...
          </div>

          <div v-else-if="filteredBookings.length === 0" class="p-12 text-center">
            <p class="text-sm font-bold text-slate-800">No bookings found</p>
            <p class="mt-1 text-xs text-slate-500">Website, mobile app, and manual bookings will appear here.</p>
          </div>

          <table v-else class="w-full min-w-[960px] text-left">
            <thead class="bg-slate-50">
              <tr>
                <th class="px-5 py-4 text-xs font-bold uppercase text-slate-400">Customer</th>
                <th class="px-5 py-4 text-xs font-bold uppercase text-slate-400">Source</th>
                <th class="px-5 py-4 text-xs font-bold uppercase text-slate-400">Venue</th>
                <th class="px-5 py-4 text-xs font-bold uppercase text-slate-400">Date &amp; Time</th>
                <th class="px-5 py-4 text-xs font-bold uppercase text-slate-400">Amount &amp; Payment</th>
                <th class="px-5 py-4 text-xs font-bold uppercase text-slate-400">Status</th>
                <th class="px-5 py-4 text-right text-xs font-bold uppercase text-slate-400">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="booking in filteredBookings" :key="booking.id" class="hover:bg-slate-50/60">
                <td class="px-5 py-4">
                  <div class="flex items-center gap-3">
                    <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-green-50 text-xs font-black text-green-700">
                      {{ initials(booking.customer) }}
                    </div>
                    <div>
                      <p class="text-sm font-bold text-slate-900">{{ booking.customer }}</p>
                      <p class="text-xs text-slate-400">{{ booking.booking_code || `#${booking.id}` }}</p>
                    </div>
                  </div>
                </td>
                <td class="px-5 py-4">
                  <span class="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">
                    {{ sourceLabel(booking) }}
                  </span>
                </td>
                <td class="px-5 py-4 text-sm font-semibold text-slate-700">{{ booking.venue_name }}</td>
                <td class="px-5 py-4">
                  <p class="text-sm font-semibold text-slate-800">{{ booking.date }}</p>
                  <p class="text-xs text-slate-500">{{ booking.time }}</p>
                </td>
                <td class="px-5 py-4">
                  <p class="text-sm font-black text-slate-900">ETB {{ booking.amount }}</p>
                  <p class="text-[11px] font-semibold uppercase text-slate-500">{{ booking.payment_status || 'unpaid' }}</p>
                </td>
                <td class="px-5 py-4">
                  <span class="rounded-full px-3 py-1 text-[11px] font-bold" :class="statusClass(booking.status)">
                    {{ booking.status }}
                  </span>
                </td>
                <td class="px-5 py-4">
                  <div class="flex justify-end gap-1.5">
                    <button
                      v-if="booking.status.toLowerCase() === 'pending'"
                      type="button"
                      @click="confirmBooking(booking)"
                      :disabled="isSaving"
                      class="rounded-lg bg-green-50 px-3 py-1.5 text-xs font-bold text-green-700 hover:bg-green-100 disabled:opacity-50"
                    >
                      ✓ Confirm
                    </button>
                    <button
                      v-if="booking.status.toLowerCase() === 'pending'"
                      type="button"
                      @click="rejectBooking(booking)"
                      :disabled="isSaving"
                      class="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
                    >
                      ✕ Reject
                    </button>
                    <button
                      type="button"
                      @click="viewBooking(booking)"
                      class="rounded-lg px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100"
                    >
                      View
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>

    <!-- MANUAL BOOKING MODAL -->
    <Teleport to="body">
      <div v-if="showCreateModal" class="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" @click.self="showCreateModal = false">
        <div class="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
          <div class="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 class="text-lg font-black text-slate-900">Create Manual Venue Booking</h2>
            <button type="button" @click="showCreateModal = false" class="text-xl text-slate-400 hover:text-slate-700">×</button>
          </div>

          <form class="mt-4 space-y-4" @submit.prevent="submitManualBooking">
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div class="sm:col-span-2">
                <label class="mb-1 block text-xs font-bold text-slate-700">My Venue *</label>
                <select v-model="createForm.venue_id" required class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm">
                  <option value="" disabled>Select your venue</option>
                  <option v-for="v in myVenues" :key="v.id" :value="v.id">{{ v.name }} (ETB {{ v.price_per_hour || 0 }}/hr)</option>
                </select>
              </div>
              <div>
                <label class="mb-1 block text-xs font-bold text-slate-700">Customer Name *</label>
                <input v-model="createForm.user_name" type="text" required class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label class="mb-1 block text-xs font-bold text-slate-700">Phone Number *</label>
                <input v-model="createForm.phone_number" type="tel" required class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label class="mb-1 block text-xs font-bold text-slate-700">Date *</label>
                <input v-model="createForm.date" type="date" required class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div class="grid grid-cols-2 gap-2">
                <div>
                  <label class="mb-1 block text-xs font-bold text-slate-700">Start Hour</label>
                  <select v-model.number="createForm.start_hour" class="w-full rounded-xl border border-slate-300 px-2 py-2 text-sm">
                    <option v-for="h in 16" :key="h" :value="h + 5">{{ String(h + 5).padStart(2, '0') }}:00</option>
                  </select>
                </div>
                <div>
                  <label class="mb-1 block text-xs font-bold text-slate-700">Hours</label>
                  <select v-model.number="createForm.duration" class="w-full rounded-xl border border-slate-300 px-2 py-2 text-sm">
                    <option :value="1">1 hr</option>
                    <option :value="2">2 hrs</option>
                    <option :value="3">3 hrs</option>
                  </select>
                </div>
              </div>
            </div>

            <div class="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900">
              <span>Total Price</span>
              <span>ETB {{ createEstimatedPrice.toLocaleString() }}</span>
            </div>

            <div class="flex justify-end gap-2">
              <button type="button" @click="showCreateModal = false" class="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">
                Cancel
              </button>
              <button type="submit" :disabled="creatingBooking" class="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50">
                {{ creatingBooking ? 'Saving...' : 'Create Booking' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- CUSTOMER DETAILS MODAL -->
    <Teleport to="body">
      <div
        v-if="selectedBooking"
        class="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
        @click.self="closeBookingDetails"
      >
        <section class="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          <header class="flex items-center justify-between border-b border-slate-100 bg-green-50 px-5 py-4">
            <div>
              <h2 class="text-lg font-black text-slate-900">Customer &amp; Booking Details</h2>
              <p class="mt-0.5 text-xs font-semibold text-slate-500">
                {{ selectedBooking.booking_code || `Booking #${selectedBooking.id}` }} · {{ sourceLabel(selectedBooking) }}
              </p>
            </div>
            <button type="button" class="text-xl text-slate-500 hover:text-slate-900" @click="closeBookingDetails">×</button>
          </header>

          <dl class="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2">
            <div class="rounded-xl bg-slate-50 p-3">
              <dt class="text-xs font-semibold text-slate-500">Customer</dt>
              <dd class="mt-1 text-sm font-bold text-slate-900">{{ selectedBooking.customer }}</dd>
            </div>
            <div class="rounded-xl bg-slate-50 p-3">
              <dt class="text-xs font-semibold text-slate-500">Phone</dt>
              <dd class="mt-1 text-sm font-bold text-slate-900">{{ selectedBooking.phone_number || '—' }}</dd>
            </div>
            <div class="rounded-xl bg-slate-50 p-3">
              <dt class="text-xs font-semibold text-slate-500">Venue</dt>
              <dd class="mt-1 text-sm font-bold text-slate-900">{{ selectedBooking.venue_name }}</dd>
            </div>
            <div class="rounded-xl bg-slate-50 p-3">
              <dt class="text-xs font-semibold text-slate-500">Date &amp; Time</dt>
              <dd class="mt-1 text-sm font-bold text-slate-900">{{ selectedBooking.date }} · {{ selectedBooking.time }}</dd>
            </div>
            <div class="rounded-xl bg-slate-50 p-3">
              <dt class="text-xs font-semibold text-slate-500">Amount &amp; Payment</dt>
              <dd class="mt-1 text-sm font-bold text-slate-900">
                ETB {{ selectedBooking.amount }} ({{ selectedBooking.payment_status || 'unpaid' }})
              </dd>
            </div>
            <div class="rounded-xl bg-slate-50 p-3">
              <dt class="text-xs font-semibold text-slate-500">Status</dt>
              <dd class="mt-1">
                <span class="rounded-full px-3 py-1 text-[11px] font-bold" :class="statusClass(selectedBooking.status)">
                  {{ selectedBooking.status }}
                </span>
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </Teleport>
  </div>
</template>
