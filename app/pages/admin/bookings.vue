<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import {
  Ban, Calendar as CalendarIcon, Check, ChevronLeft, ChevronRight, Download, Edit3,
  Eye, FileDown, ImageIcon, List, Loader2, Maximize2, Plus, RefreshCw, RotateCw,
  Search, X, XCircle, ZoomIn, ZoomOut
} from 'lucide-vue-next'
import { useAuthStore } from '~/stores/auth'
import { useSmasher } from '~/composables/useSmasher'

definePageMeta({ layout: 'admin' })

interface Booking {
  id: string | number
  booking_code?: string
  status?: string
  payment_status?: string
  booking_source?: string
  source?: string
  is_guest?: boolean
  payment_method?: string
  payment_type?: string
  user?: { name?: string; email?: string }
  customer?: { name?: string }
  customer_name?: string
  user_name?: string
  full_name?: string
  phone_number?: string
  email?: string
  venue_id?: number
  venue?: { id?: number; name?: string; sport_types?: string[] | string; sport_type?: string; price_per_hour?: number }
  venue_name?: string
  sport?: string
  sport_type?: string
  start_time?: string
  end_time?: string
  time?: string
  number_of_players?: number
  special_requests?: string
  total_price?: number | string
  price?: number | string
  transaction_ref?: string
  payment_screenshot?: string
  screenshot?: string
  proof_image?: string
  payment_proof?: string
  receipt_image?: string
  screenshot_url?: string
  payment_screenshot_url?: string
}

interface VenueOption {
  id: number
  name: string
  price_per_hour?: number
  sport_type?: string | string[]
  sport_types?: string | string[]
}

const config = useRuntimeConfig()
const authStore = useAuthStore()
const smasher = useSmasher()

const sourceTabs = [
  { key: 'all', label: 'All Bookings' },
  { key: 'website', label: 'Website Bookings' },
  { key: 'mobile_app', label: 'Mobile App Bookings' },
  { key: 'partner', label: 'Partner Bookings' },
  { key: 'admin', label: 'Admin Manual' },
]

const statusFilters = ['All', 'Pending', 'Confirmed', 'Rejected', 'Cancelled', 'Completed']

const activeSource = ref('all')
const activeFilter = ref('All')
const viewMode = ref<'list' | 'calendar'>('list')
const searchQuery = ref('')
const bookings = ref<Booking[]>([])
const venues = ref<VenueOption[]>([])
const isLoading = ref(false)
const updatingBookingId = ref<string | number | null>(null)
const errorMessage = ref('')

// Preview modal
const previewBooking = ref<Booking | null>(null)
const zoom = ref(1)
const rotation = ref(0)

// Create manual booking modal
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
  status: 'confirmed',
  special_requests: '',
})

// Edit booking modal
const editingBooking = ref<Booking | null>(null)
const savingEdit = ref(false)
const editForm = reactive({
  status: 'pending',
  payment_status: 'unpaid',
  special_requests: '',
})

const CHAPA_DEFAULT_IMAGE = '/images/chapa-default.svg'
const CHAPA_FALLBACK =
  'data:image/svg+xml;charset=UTF-8,' +
  encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#00A651"/>
          <stop offset="100%" stop-color="#007A3D"/>
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill="url(#g)"/>
      <g fill="#ffffff" font-family="Arial, sans-serif" text-anchor="middle">
        <text x="200" y="130" font-size="34" font-weight="bold">Chapa</text>
        <text x="200" y="170" font-size="14" opacity="0.9">Payment Receipt</text>
        <text x="200" y="205" font-size="11" opacity="0.7">Screenshot unavailable</text>
      </g>
    </svg>
  `)

const apiBase = computed(() => {
  const base = String(config.public.apiBase || 'https://combolojo.etsgood.com/api').replace(/\/+$/, '')
  return base.endsWith('/api') ? base : `${base}/api`
})

const storageBase = computed(() => apiBase.value.replace(/\/api$/, ''))
const getToken = () => authStore.token || useCookie('auth_token').value || ''

const normalizeSource = (booking: Booking): string => {
  const raw = String(booking.booking_source || booking.source || '').trim().toLowerCase()
  if (raw === 'website' || raw === 'web') return 'website'
  if (raw === 'partner') return 'partner'
  if (raw === 'admin') return 'admin'
  return 'mobile_app'
}

const sourceLabel = (booking: Booking) => {
  const src = normalizeSource(booking)
  if (src === 'website') return 'Website'
  if (src === 'partner') return 'Partner'
  if (src === 'admin') return 'Admin'
  return 'Mobile App'
}

const sourceBadgeClass = (booking: Booking) => {
  const src = normalizeSource(booking)
  if (src === 'website') return 'bg-sky-50 text-sky-700 ring-1 ring-sky-200'
  if (src === 'partner') return 'bg-violet-50 text-violet-700 ring-1 ring-violet-200'
  if (src === 'admin') return 'bg-slate-100 text-slate-700 ring-1 ring-slate-200'
  return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
}

const filteredBookings = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  return bookings.value.filter((booking) => {
    const srcMatches =
      activeSource.value === 'all' || normalizeSource(booking) === activeSource.value

    const status = String(booking.status || '').trim().toLowerCase()
    const statusMatches =
      activeFilter.value === 'All' ||
      (activeFilter.value === 'Confirmed'
        ? ['confirmed', 'approved'].includes(status)
        : activeFilter.value === 'Cancelled'
          ? ['cancelled', 'canceled'].includes(status)
          : status === activeFilter.value.toLowerCase())

    const searchFields = [
      booking.id, booking.booking_code, booking.user?.name, booking.customer?.name,
      booking.customer_name, booking.user_name, booking.full_name, booking.phone_number,
      booking.venue?.name, booking.venue_name, booking.transaction_ref,
    ]
    const searchMatches =
      !query || searchFields.some((v) => String(v || '').toLowerCase().includes(query))

    return srcMatches && statusMatches && searchMatches
  })
})

const reports = computed(() => {
  const all = bookings.value
  const confirmed = all.filter((b) => ['confirmed', 'approved', 'completed'].includes(String(b.status || '').toLowerCase()))
  const revenue = confirmed.reduce((sum, b) => sum + (Number(b.total_price ?? b.price) || 0), 0)
  return {
    total: all.length,
    website: all.filter((b) => normalizeSource(b) === 'website').length,
    mobile: all.filter((b) => normalizeSource(b) === 'mobile_app').length,
    partner: all.filter((b) => normalizeSource(b) === 'partner').length,
    admin: all.filter((b) => normalizeSource(b) === 'admin').length,
    revenue,
  }
})

const calendarGroups = computed(() => {
  const groups = new Map<string, Booking[]>()
  filteredBookings.value.forEach((b) => {
    const key = b.start_time ? formatDate(b.start_time) : 'Unscheduled'
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(b)
  })
  return Array.from(groups.entries()).map(([date, items]) => ({ date, items }))
})

const selectedCreateVenue = computed(() =>
  venues.value.find((v) => Number(v.id) === Number(createForm.venue_id)) || null
)

const createEstimatedPrice = computed(() => {
  const rate = Number(selectedCreateVenue.value?.price_per_hour || 0)
  return rate * createForm.duration
})

const loadBookings = async () => {
  isLoading.value = true
  errorMessage.value = ''
  try {
    const response = await $fetch<any>(`${apiBase.value}/admin/bookings-list`, {
      headers: { Authorization: `Bearer ${getToken()}`, Accept: 'application/json' },
    })
    const payload = response?.data ?? response
    const rows = Array.isArray(payload) ? payload : payload?.data || payload?.bookings || []
    bookings.value = Array.isArray(rows) ? rows : []
  } catch (error: any) {
    console.error('Failed to load bookings:', error)
    errorMessage.value =
      error?.data?.message || error?.response?._data?.message ||
      'Bookings could not be loaded. Check the server connection and try again.'
    bookings.value = []
  } finally {
    isLoading.value = false
  }
}

const loadVenues = async () => {
  try {
    const res: any = await $fetch(`${apiBase.value}/admin/venues`, {
      headers: { Authorization: `Bearer ${getToken()}`, Accept: 'application/json' },
    })
    const list = Array.isArray(res) ? res : (res?.data || res?.venues || [])
    venues.value = Array.isArray(list) ? list : []
  } catch {
    venues.value = []
  }
}

const updateBookingStatus = async (booking: Booking, action: 'confirm' | 'reject') => {
  updatingBookingId.value = booking.id
  errorMessage.value = ''
  try {
    await $fetch(`${apiBase.value}/admin/bookings/${booking.id}/${action}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${getToken()}`, Accept: 'application/json' },
    })
    smasher.success(`Booking ${action === 'confirm' ? 'confirmed' : 'rejected'}.`)
    await loadBookings()
  } catch (error: any) {
    const msg = error?.data?.message || error?.response?._data?.message || `Could not ${action} this booking.`
    errorMessage.value = msg
    smasher.error(msg)
  } finally {
    updatingBookingId.value = null
  }
}

const cancelBooking = async (booking: Booking) => {
  updatingBookingId.value = booking.id
  try {
    await $fetch(`${apiBase.value}/admin/bookings/${booking.id}/status`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${getToken()}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: { status: 'cancelled' },
    })
    smasher.success('Booking cancelled.')
    await loadBookings()
  } catch (error: any) {
    smasher.error(error?.data?.message || 'Could not cancel booking.')
  } finally {
    updatingBookingId.value = null
  }
}

const openEditModal = (booking: Booking) => {
  editingBooking.value = booking
  editForm.status = String(booking.status || 'pending').toLowerCase()
  editForm.payment_status = String(booking.payment_status || 'unpaid').toLowerCase()
  editForm.special_requests = booking.special_requests || ''
}

const saveEditBooking = async () => {
  if (!editingBooking.value) return
  savingEdit.value = true
  try {
    await $fetch(`${apiBase.value}/admin/bookings/${editingBooking.value.id}/status`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${getToken()}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: {
        status: editForm.status,
        payment_status: editForm.payment_status,
        special_requests: editForm.special_requests,
      },
    })
    smasher.success('Booking updated.')
    editingBooking.value = null
    await loadBookings()
  } catch (error: any) {
    smasher.error(error?.data?.message || 'Failed to update booking.')
  } finally {
    savingEdit.value = false
  }
}

const submitCreateBooking = async () => {
  if (!createForm.venue_id || !createForm.user_name.trim() || !createForm.phone_number.trim()) {
    smasher.error('Please fill in venue, customer name, and phone number.')
    return
  }

  creatingBooking.value = true
  try {
    const startHour = String(createForm.start_hour).padStart(2, '0')
    const endHour = String(createForm.start_hour + createForm.duration).padStart(2, '0')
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
        start_time: `${createForm.date} ${startHour}:00:00`,
        end_time: `${createForm.date} ${endHour}:00:00`,
        sport_type: createForm.sport_type,
        number_of_players: createForm.number_of_players,
        pricing_type: 'per_hour',
        duration_units: createForm.duration,
        total_price: createEstimatedPrice.value,
        payment_method: createForm.payment_method,
        payment_status: createForm.payment_status,
        status: createForm.status,
        booking_source: 'admin',
        special_requests: createForm.special_requests.trim() || null,
      },
    })
    smasher.success('Manual booking created!')
    showCreateModal.value = false
    createForm.user_name = ''
    createForm.phone_number = ''
    createForm.email = ''
    createForm.special_requests = ''
    await loadBookings()
  } catch (error: any) {
    smasher.error(error?.data?.message || 'Could not create manual booking.')
  } finally {
    creatingBooking.value = false
  }
}

const exportCsv = () => {
  if (!import.meta.client) return
  const headers = ['Booking Code', 'Source', 'Customer', 'Phone', 'Venue', 'Date', 'Time', 'Amount (ETB)', 'Status', 'Payment']
  const rows = filteredBookings.value.map((b) => [
    b.booking_code || `BK-${b.id}`,
    sourceLabel(b),
    customerName(b),
    b.phone_number || '',
    venueName(b),
    formatDate(b.start_time),
    formatTime(b),
    Number(b.total_price ?? b.price) || 0,
    statusLabel(b.status),
    String(b.payment_status || 'unpaid'),
  ])
  const csv = [headers, ...rows]
    .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
    .join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `combolojo-bookings-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

const isChapaPayment = (booking: Booking): boolean => {
  const method = String(booking.payment_method || booking.payment_type || '').toLowerCase()
  return method.includes('chapa')
}

const getScreenshotUrl = (booking: Booking): string | null => {
  const raw =
    booking.payment_screenshot_url || booking.screenshot_url || booking.payment_screenshot ||
    booking.screenshot || booking.proof_image || booking.payment_proof || booking.receipt_image
  if (raw) {
    if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('data:')) return raw
    const clean = raw.replace(/^\/+/, '')
    return `${storageBase.value}/storage/${clean}`
  }
  if (isChapaPayment(booking)) return CHAPA_DEFAULT_IMAGE
  return null
}

const onImageError = (event: Event) => {
  const img = event.target as HTMLImageElement
  if (img.src !== CHAPA_FALLBACK) img.src = CHAPA_FALLBACK
}

const hasScreenshot = (booking: Booking) => !!getScreenshotUrl(booking)
const openPreview = (booking: Booking) => { previewBooking.value = booking; zoom.value = 1; rotation.value = 0 }
const closePreview = () => { previewBooking.value = null; zoom.value = 1; rotation.value = 0 }
const zoomIn = () => { zoom.value = Math.min(zoom.value + 0.25, 4) }
const zoomOut = () => { zoom.value = Math.max(zoom.value - 0.25, 0.5) }
const resetZoom = () => { zoom.value = 1; rotation.value = 0 }
const rotateImage = () => { rotation.value = (rotation.value + 90) % 360 }

const currentIndex = computed(() =>
  previewBooking.value ? filteredBookings.value.findIndex((b) => b.id === previewBooking.value!.id) : -1
)
const canGoPrev = computed(() => currentIndex.value > 0)
const canGoNext = computed(() => currentIndex.value >= 0 && currentIndex.value < filteredBookings.value.length - 1)
const goPrev = () => { if (canGoPrev.value) openPreview(filteredBookings.value[currentIndex.value - 1]!) }
const goNext = () => { if (canGoNext.value) openPreview(filteredBookings.value[currentIndex.value + 1]!) }

const handleKeydown = (e: KeyboardEvent) => {
  if (!previewBooking.value) return
  if (e.key === 'Escape') closePreview()
  else if (e.key === 'ArrowLeft') goPrev()
  else if (e.key === 'ArrowRight') goNext()
  else if (e.key === '+' || e.key === '=') zoomIn()
  else if (e.key === '-') zoomOut()
  else if (e.key === '0') resetZoom()
}

onMounted(() => {
  loadBookings()
  loadVenues()
  window.addEventListener('keydown', handleKeydown)
})
onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})

const customerName = (booking: Booking) =>
  booking.user?.name || booking.customer?.name || booking.customer_name ||
  booking.user_name || booking.full_name || booking.phone_number || '—'

const customerInitial = (booking: Booking) => {
  const name = customerName(booking)
  return name && name !== '—' ? name.charAt(0).toUpperCase() : '?'
}

const venueName = (booking: Booking) => booking.venue?.name || booking.venue_name || 'Sport field'

const sportName = (booking: Booking) => {
  const sport = booking.sport_type || booking.sport || booking.venue?.sport_types || booking.venue?.sport_type
  if (Array.isArray(sport)) return sport.join(', ')
  return String(sport || 'Sports').replace(/[\[\]"']/g, '')
}

const formatDate = (value?: string) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('en-ET-u-ca-gregory', {
    day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Africa/Addis_Ababa',
  }).format(date)
}

const formatTime = (booking: Booking) => {
  if (booking.time) return booking.time
  if (!booking.start_time) return '—'
  const format = (value: string) => {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return ''
    return new Intl.DateTimeFormat('en-ET', {
      hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Addis_Ababa',
    }).format(date)
  }
  const start = format(booking.start_time)
  const end = booking.end_time ? format(booking.end_time) : ''
  return end ? `${start} - ${end}` : start || '—'
}

const formatPrice = (value?: number | string) =>
  `ETB ${new Intl.NumberFormat('en-ET').format(Number(value) || 0)}`

const statusLabel = (value?: string) => {
  const status = String(value || 'Unknown').trim().toLowerCase()
  if (status === 'approved') return 'Confirmed'
  if (status === 'canceled') return 'Cancelled'
  return status.charAt(0).toUpperCase() + status.slice(1)
}

const statusClass = (value?: string) => {
  const status = String(value || '').trim().toLowerCase()
  if (status === 'confirmed' || status === 'approved' || status === 'completed') return 'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-200'
  if (status === 'pending') return 'bg-amber-100 text-amber-800 ring-1 ring-amber-200'
  if (status === 'rejected' || status === 'cancelled' || status === 'canceled') return 'bg-red-100 text-red-800 ring-1 ring-red-200'
  return 'bg-slate-100 text-slate-700 ring-1 ring-slate-200'
}

const paymentClass = (value?: string) => {
  const p = String(value || 'unpaid').trim().toLowerCase()
  if (p === 'paid') return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
  if (p === 'pending') return 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
  if (p === 'failed') return 'bg-red-50 text-red-700 ring-1 ring-red-200'
  if (p === 'refunded') return 'bg-sky-50 text-sky-700 ring-1 ring-sky-200'
  return 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
}
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50/40 p-4 sm:p-6 lg:p-8">
    <div class="mx-auto max-w-7xl space-y-6">

      <!-- ══════ HEADER ══════ -->
      <header class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p class="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-emerald-600">
            <span class="relative flex h-2 w-2">
              <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
              <span class="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
            </span>
            ComboLojo Sport · Unified Booking Engine
          </p>
          <h1 class="mt-1 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
            Booking Management
          </h1>
          <p class="mt-1 text-sm text-slate-600">
            Manage Website, Mobile App, Partner, and Admin bookings with payments and calendar view.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            @click="showCreateModal = true"
            class="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-500"
          >
            <Plus :size="16" />
            Manual Booking
          </button>

          <button
            type="button"
            @click="exportCsv"
            class="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <FileDown :size="16" />
            Report CSV
          </button>

          <button
            type="button"
            @click="loadBookings"
            :disabled="isLoading"
            class="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-60"
          >
            <RefreshCw :size="16" :class="isLoading ? 'animate-spin' : ''" />
            Refresh
          </button>
        </div>
      </header>

      <!-- ══════ REPORTS SUMMARY ══════ -->
      <section class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p class="text-[11px] font-bold uppercase text-slate-400">Total Bookings</p>
          <p class="mt-1 text-2xl font-black text-slate-900">{{ reports.total }}</p>
        </div>
        <div class="rounded-2xl border border-sky-200 bg-sky-50/50 p-4 shadow-sm">
          <p class="text-[11px] font-bold uppercase text-sky-700">Website</p>
          <p class="mt-1 text-2xl font-black text-sky-900">{{ reports.website }}</p>
        </div>
        <div class="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-sm">
          <p class="text-[11px] font-bold uppercase text-emerald-700">Mobile App</p>
          <p class="mt-1 text-2xl font-black text-emerald-900">{{ reports.mobile }}</p>
        </div>
        <div class="rounded-2xl border border-violet-200 bg-violet-50/50 p-4 shadow-sm">
          <p class="text-[11px] font-bold uppercase text-violet-700">Partner</p>
          <p class="mt-1 text-2xl font-black text-violet-900">{{ reports.partner }}</p>
        </div>
        <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p class="text-[11px] font-bold uppercase text-slate-500">Admin Manual</p>
          <p class="mt-1 text-2xl font-black text-slate-900">{{ reports.admin }}</p>
        </div>
        <div class="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 shadow-sm">
          <p class="text-[11px] font-bold uppercase text-emerald-700">Confirmed Revenue</p>
          <p class="mt-1 text-lg font-black text-emerald-800">ETB {{ reports.revenue.toLocaleString() }}</p>
        </div>
      </section>

      <!-- ══════ SOURCE TABS + VIEW SWITCHER ══════ -->
      <section class="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="tab in sourceTabs"
              :key="tab.key"
              type="button"
              @click="activeSource = tab.key"
              class="rounded-xl px-3.5 py-2 text-xs font-bold transition"
              :class="
                activeSource === tab.key
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              "
            >
              {{ tab.label }}
            </button>
          </div>

          <div class="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              @click="viewMode = 'list'"
              class="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition"
              :class="viewMode === 'list' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500'"
            >
              <List :size="14" /> List
            </button>
            <button
              type="button"
              @click="viewMode = 'calendar'"
              class="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition"
              :class="viewMode === 'calendar' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500'"
            >
              <CalendarIcon :size="14" /> Calendar
            </button>
          </div>
        </div>

        <div class="flex flex-col gap-3 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div class="flex gap-1 overflow-x-auto rounded-xl bg-slate-50 p-1 ring-1 ring-slate-200">
            <button
              v-for="item in statusFilters"
              :key="item"
              type="button"
              @click="activeFilter = item"
              :class="[
                'whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-bold transition-all',
                activeFilter === item
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-white hover:text-emerald-700'
              ]"
            >
              {{ item }}
            </button>
          </div>

          <label class="relative block w-full sm:max-w-sm">
            <Search class="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" :size="17" />
            <input
              v-model="searchQuery"
              type="search"
              placeholder="Search booking, customer, or field"
              class="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500"
            />
          </label>
        </div>
      </section>

      <!-- ══════ ERROR ══════ -->
      <div v-if="errorMessage" role="alert" class="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between">
        <span class="flex items-center gap-2"><XCircle :size="18" /> {{ errorMessage }}</span>
        <button type="button" @click="loadBookings" class="font-bold underline">Try again</button>
      </div>

      <!-- ══════ CALENDAR VIEW ══════ -->
      <section v-if="viewMode === 'calendar'" class="space-y-4">
        <div v-if="calendarGroups.length === 0" class="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          No bookings match the selected filters.
        </div>

        <div
          v-for="group in calendarGroups"
          :key="group.date"
          class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <h3 class="flex items-center gap-2 text-sm font-black text-slate-900">
            <CalendarIcon :size="16" class="text-emerald-600" />
            {{ group.date }}
            <span class="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{{ group.items.length }}</span>
          </h3>

          <div class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div
              v-for="booking in group.items"
              :key="`cal-${booking.id}`"
              class="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4"
            >
              <div>
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs font-black text-slate-900">{{ booking.booking_code || `BK-${booking.id}` }}</span>
                  <span :class="sourceBadgeClass(booking)" class="rounded-md px-2 py-0.5 text-[10px] font-bold">
                    {{ sourceLabel(booking) }}
                  </span>
                </div>
                <p class="mt-1.5 text-sm font-bold text-slate-900">{{ venueName(booking) }}</p>
                <p class="text-xs text-slate-600">{{ customerName(booking) }} · {{ formatTime(booking) }}</p>
              </div>
              <div class="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-2.5">
                <span :class="statusClass(booking.status)" class="rounded-full px-2.5 py-0.5 text-[11px] font-bold">
                  {{ statusLabel(booking.status) }}
                </span>
                <button
                  type="button"
                  @click="openEditModal(booking)"
                  class="text-xs font-bold text-emerald-700 hover:underline"
                >
                  Edit / Manage
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ══════ LIST TABLE ══════ -->
      <section v-else class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div v-if="isLoading && bookings.length === 0" class="flex min-h-56 flex-col items-center justify-center gap-3 text-slate-500">
          <Loader2 class="animate-spin text-emerald-600" :size="28" />
          <p class="text-sm font-semibold">Loading bookings…</p>
        </div>

        <div v-else-if="filteredBookings.length === 0" class="flex min-h-56 flex-col items-center justify-center gap-2 px-6 text-center">
          <Search class="text-slate-300" :size="32" />
          <h2 class="font-bold text-slate-800">No bookings found</h2>
          <p class="text-sm text-slate-500">Try another source tab, status filter, or search query.</p>
        </div>

        <div v-else class="overflow-x-auto">
          <table class="w-full min-w-[1160px] text-left">
            <thead class="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600">
              <tr class="border-b border-slate-200">
                <th class="px-4 py-4">Booking</th>
                <th class="px-4 py-4">Source</th>
                <th class="px-4 py-4">Customer</th>
                <th class="px-4 py-4">Sport Field</th>
                <th class="px-4 py-4">Date &amp; Time</th>
                <th class="px-4 py-4">Payment</th>
                <th class="px-4 py-4 text-center">Receipt</th>
                <th class="px-4 py-4">Status</th>
                <th class="px-4 py-4 text-right">Actions</th>
              </tr>
            </thead>

            <tbody class="divide-y divide-slate-100">
              <tr
                v-for="booking in filteredBookings"
                :key="booking.id"
                class="group align-top transition-colors hover:bg-emerald-50/40"
              >
                <td class="px-4 py-4">
                  <p class="font-bold text-slate-900">{{ booking.booking_code || `BK-${booking.id}` }}</p>
                  <p class="mt-0.5 truncate font-mono text-[11px] text-slate-400">{{ booking.transaction_ref || '—' }}</p>
                </td>

                <td class="px-4 py-4">
                  <span :class="sourceBadgeClass(booking)" class="inline-flex rounded-md px-2 py-1 text-[11px] font-bold">
                    {{ sourceLabel(booking) }}
                  </span>
                </td>

                <td class="px-4 py-4">
                  <div class="flex items-center gap-2.5">
                    <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-black text-emerald-700">
                      {{ customerInitial(booking) }}
                    </div>
                    <div class="min-w-0">
                      <p class="truncate text-sm font-semibold text-slate-800">{{ customerName(booking) }}</p>
                      <p class="truncate text-xs text-slate-500">{{ booking.phone_number || '—' }}</p>
                    </div>
                  </div>
                </td>

                <td class="px-4 py-4">
                  <p class="text-sm font-semibold text-slate-800">{{ venueName(booking) }}</p>
                  <p class="mt-1 inline-flex rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                    {{ sportName(booking) }}
                  </p>
                </td>

                <td class="px-4 py-4">
                  <p class="text-sm font-semibold text-slate-800">{{ formatDate(booking.start_time) }}</p>
                  <p class="mt-0.5 text-xs text-slate-500">{{ formatTime(booking) }}</p>
                </td>

                <td class="px-4 py-4">
                  <p class="text-sm font-black text-emerald-700">{{ formatPrice(booking.total_price ?? booking.price) }}</p>
                  <span :class="paymentClass(booking.payment_status)" class="mt-1 inline-flex rounded-md px-2 py-0.5 text-[10px] font-bold uppercase">
                    {{ booking.payment_status || 'unpaid' }}
                  </span>
                </td>

                <td class="px-4 py-4 text-center">
                  <button
                    v-if="hasScreenshot(booking)"
                    type="button"
                    @click="openPreview(booking)"
                    class="inline-flex h-12 w-16 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm hover:border-emerald-400"
                  >
                    <img :src="getScreenshotUrl(booking)!" alt="Receipt" class="h-full w-full object-cover" @error="onImageError" />
                  </button>
                  <span v-else class="text-xs text-slate-400">—</span>
                </td>

                <td class="px-4 py-4">
                  <span :class="statusClass(booking.status)" class="inline-flex rounded-full px-3 py-1 text-xs font-bold">
                    {{ statusLabel(booking.status) }}
                  </span>
                </td>

                <td class="px-4 py-4">
                  <div class="flex justify-end gap-1.5">
                    <button
                      v-if="String(booking.status).toLowerCase() === 'pending'"
                      type="button"
                      :disabled="updatingBookingId === booking.id"
                      title="Confirm booking"
                      @click="updateBookingStatus(booking, 'confirm')"
                      class="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-600 hover:text-white disabled:opacity-50"
                    >
                      <Check :size="15" />
                    </button>
                    <button
                      v-if="String(booking.status).toLowerCase() === 'pending'"
                      type="button"
                      :disabled="updatingBookingId === booking.id"
                      title="Reject booking"
                      @click="updateBookingStatus(booking, 'reject')"
                      class="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-red-700 ring-1 ring-red-200 hover:bg-red-600 hover:text-white disabled:opacity-50"
                    >
                      <X :size="15" />
                    </button>
                    <button
                      v-if="!['cancelled', 'canceled', 'rejected'].includes(String(booking.status).toLowerCase())"
                      type="button"
                      :disabled="updatingBookingId === booking.id"
                      title="Cancel booking"
                      @click="cancelBooking(booking)"
                      class="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 hover:bg-amber-100 hover:text-amber-700 disabled:opacity-50"
                    >
                      <Ban :size="14" />
                    </button>
                    <button
                      type="button"
                      title="Edit booking & payment"
                      @click="openEditModal(booking)"
                      class="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 hover:bg-emerald-100 hover:text-emerald-700"
                    >
                      <Edit3 :size="14" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>

    <!-- ══════ CREATE MANUAL BOOKING MODAL ══════ -->
    <Teleport to="body">
      <div v-if="showCreateModal" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm" @click.self="showCreateModal = false">
        <div class="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
          <div class="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 class="text-lg font-black text-slate-900">Create Admin Manual Booking</h2>
            <button type="button" @click="showCreateModal = false" class="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
              <X :size="18" />
            </button>
          </div>

          <form class="mt-4 space-y-4" @submit.prevent="submitCreateBooking">
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div class="sm:col-span-2">
                <label class="mb-1 block text-xs font-bold text-slate-700">Sports Venue *</label>
                <select v-model="createForm.venue_id" required class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm">
                  <option value="" disabled>Select venue</option>
                  <option v-for="v in venues" :key="v.id" :value="v.id">{{ v.name }} (ETB {{ v.price_per_hour || 0 }}/hr)</option>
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
              <div>
                <label class="mb-1 block text-xs font-bold text-slate-700">Booking Status</label>
                <select v-model="createForm.status" class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm">
                  <option value="confirmed">Confirmed</option>
                  <option value="pending">Pending</option>
                </select>
              </div>
              <div>
                <label class="mb-1 block text-xs font-bold text-slate-700">Payment Status</label>
                <select v-model="createForm.payment_status" class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm">
                  <option value="unpaid">Unpaid</option>
                  <option value="pending">Pending</option>
                  <option value="paid">Paid (Verified)</option>
                </select>
              </div>
            </div>

            <div class="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900">
              <span>Calculated Total</span>
              <span>ETB {{ createEstimatedPrice.toLocaleString() }}</span>
            </div>

            <div class="flex justify-end gap-2 pt-2">
              <button type="button" @click="showCreateModal = false" class="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600">
                Cancel
              </button>
              <button type="submit" :disabled="creatingBooking" class="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50">
                {{ creatingBooking ? 'Creating...' : 'Create Booking' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- ══════ EDIT BOOKING & PAYMENT MODAL ══════ -->
    <Teleport to="body">
      <div v-if="editingBooking" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm" @click.self="editingBooking = null">
        <div class="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
          <div class="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 class="text-lg font-black text-slate-900">
              Edit {{ editingBooking.booking_code || `BK-${editingBooking.id}` }}
            </h2>
            <button type="button" @click="editingBooking = null" class="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
              <X :size="18" />
            </button>
          </div>

          <form class="mt-4 space-y-4" @submit.prevent="saveEditBooking">
            <div>
              <label class="mb-1 block text-xs font-bold text-slate-700">Booking Status</label>
              <select v-model="editForm.status" class="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold">
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="rejected">Rejected</option>
                <option value="cancelled">Cancelled</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            <div>
              <label class="mb-1 block text-xs font-bold text-slate-700">Payment Status</label>
              <select v-model="editForm.payment_status" class="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold">
                <option value="unpaid">Unpaid</option>
                <option value="pending">Pending</option>
                <option value="paid">Paid (Verified)</option>
                <option value="failed">Failed</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>

            <div>
              <label class="mb-1 block text-xs font-bold text-slate-700">Notes</label>
              <textarea v-model="editForm.special_requests" rows="2" class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </div>

            <div class="flex justify-end gap-2 pt-2">
              <button type="button" @click="editingBooking = null" class="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600">
                Close
              </button>
              <button type="submit" :disabled="savingEdit" class="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50">
                {{ savingEdit ? 'Saving...' : 'Save Changes' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- ══════ SCREENSHOT PREVIEW MODAL ══════ -->
    <Teleport to="body">
      <div v-if="previewBooking" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-md" @click.self="closePreview">
        <div class="relative flex w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
          <div class="flex items-center justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-emerald-50 to-teal-50 px-5 py-4">
            <div class="flex min-w-0 items-center gap-3">
              <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <ImageIcon :size="20" />
              </div>
              <div class="min-w-0">
                <h3 class="truncate text-sm font-bold text-slate-900">
                  Payment Screenshot · {{ previewBooking.booking_code || `BK-${previewBooking.id}` }}
                </h3>
                <p class="mt-0.5 truncate text-xs text-slate-600">
                  {{ customerName(previewBooking) }} ·
                  <span class="font-bold text-emerald-700">{{ formatPrice(previewBooking.total_price ?? previewBooking.price) }}</span>
                </p>
              </div>
            </div>
            <button type="button" @click="closePreview" class="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-slate-500 ring-1 ring-slate-200 hover:bg-red-500 hover:text-white">
              <XCircle :size="18" />
            </button>
          </div>

          <div class="flex items-center justify-between gap-2 border-b border-slate-100 bg-white px-5 py-2.5">
            <div class="flex items-center gap-1">
              <button type="button" @click="zoomOut" class="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-emerald-50"><ZoomOut :size="16" /></button>
              <span class="w-12 text-center font-mono text-xs font-bold text-emerald-700">{{ Math.round(zoom * 100) }}%</span>
              <button type="button" @click="zoomIn" class="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-emerald-50"><ZoomIn :size="16" /></button>
              <button type="button" @click="rotateImage" class="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-emerald-50"><RotateCw :size="16" /></button>
              <button type="button" @click="resetZoom" class="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-emerald-50"><Maximize2 :size="16" /></button>
            </div>
            <div class="flex items-center gap-1">
              <button type="button" :disabled="!canGoPrev" @click="goPrev" class="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 disabled:opacity-30"><ChevronLeft :size="18" /></button>
              <button type="button" :disabled="!canGoNext" @click="goNext" class="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 disabled:opacity-30"><ChevronRight :size="18" /></button>
              <a :href="getScreenshotUrl(previewBooking)!" download class="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-emerald-50"><Download :size="16" /></a>
            </div>
          </div>

          <div class="relative flex max-h-[65vh] min-h-[320px] items-center justify-center overflow-auto bg-[#f1f4f7] p-6">
            <img
              :src="getScreenshotUrl(previewBooking)!"
              alt="Payment receipt"
              class="max-h-full w-auto max-w-full rounded-xl bg-white object-contain shadow-lg transition-transform"
              :style="{ transform: `scale(${zoom}) rotate(${rotation}deg)` }"
              @error="onImageError"
            />
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
