<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { Calendar, CheckCircle2, Clock, CreditCard, Loader2, Lock, RefreshCw, ShieldCheck, Users } from 'lucide-vue-next'
import { useAuthStore } from '~/stores/auth'
import { useSmasher } from '~/composables/useSmasher'
import { isCustomerRole } from '~/utils/accountRoles'

export interface BookingVenue {
  id: number | string
  name: string
  city?: string
  location?: string
  image?: string
  image_url?: string
  image_full_url?: string
  price_per_hour?: number | string
  sport_type?: string | string[]
  sport_types?: string | string[]
}

interface TimeSlotItem {
  id: number
  time: string
  start_time: string
  end_time: string
  start_hour: number
  end_hour: number
  status: 'OPEN' | 'CLOSED' | 'BLOCKED' | 'BOOKED'
  is_bookable: boolean
}

const props = defineProps<{
  venue: BookingVenue
  showBackButton?: boolean
}>()

const emit = defineEmits<{
  (e: 'booked', booking: any): void
  (e: 'back'): void
  (e: 'auth-required'): void
}>()

const config = useRuntimeConfig()
const authStore = useAuthStore()
const smasher = useSmasher()
const venueImageError = ref(false)

const apiBase = computed(() => {
  const base = String(config.public.apiBase || 'https://combolojo.etsgood.com/api').replace(/\/+$/, '')
  return base.endsWith('/api') ? base : `${base}/api`
})

const venueImageUrl = computed(() => {
  const image = props.venue.image_full_url || props.venue.image_url || props.venue.image
  if (!image) return ''
  if (image.startsWith('http') || image.startsWith('data:')) return image
  const origin = apiBase.value.replace(/\/api\/?$/, '')
  const path = image.replace(/^\/+/, '')
  return `${origin}/${path.startsWith('storage/') ? path : `storage/${path}`}`
})

const venueLocation = computed(() =>
  [props.venue.location, props.venue.city].filter(Boolean).join(', ') || 'Location not provided'
)

const todayIso = () => new Date().toISOString().split('T')[0] || ''

const sportOptions = computed<string[]>(() => {
  const raw = props.venue.sport_types || props.venue.sport_type
  if (!raw) return ['Football']
  if (Array.isArray(raw)) {
    const cleaned = raw.filter(Boolean).map((s) => String(s).trim())
    return cleaned.length ? cleaned : ['Football']
  }
  try {
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      const cleaned = parsed.filter(Boolean).map((s) => String(s).trim())
      return cleaned.length ? cleaned : ['Football']
    }
  } catch {
    // Fallback to comma-separated string
  }
  const split = String(raw).split(',').map((s) => s.trim()).filter(Boolean)
  return split.length ? split : ['Football']
})

const form = reactive({
  fullName: '',
  phone: '',
  email: '',
  sportType: sportOptions.value[0] || 'Football',
  date: todayIso(),
  duration: 1,
  numberOfPlayers: 10,
  specialRequests: '',
  paymentMethod: 'pay_at_venue',
  transactionRef: '',
})

const paymentScreenshot = ref<File | null>(null)
const slots = ref<TimeSlotItem[]>([])
const selectedSlot = ref<TimeSlotItem | null>(null)
const loadingSlots = ref(false)
const submitting = ref(false)
const confirmedBooking = ref<any>(null)

const hourlyRate = computed(() => {
  const n = Number(props.venue.price_per_hour)
  return Number.isFinite(n) && n > 0 ? n : 0
})

const subtotal = computed(() => hourlyRate.value * form.duration)
const totalPrice = computed(() => subtotal.value)

const openSlotsCount = computed(
  () => slots.value.filter((s) => s.status === 'OPEN' && s.is_bookable).length
)

const formatHourLabel = (hour24: number) => {
  const period = hour24 >= 12 ? 'PM' : 'AM'
  const h12 = hour24 % 12 === 0 ? 12 : hour24 % 12
  return `${String(h12).padStart(2, '0')}:00 ${period}`
}

const buildFallbackSlots = (duration: number): TimeSlotItem[] => {
  const items: TimeSlotItem[] = []
  for (let h = 6; h < 22; h++) {
    const endH = h + duration
    if (endH > 22) break
    const start_time = formatHourLabel(h)
    const end_time = formatHourLabel(endH)
    items.push({
      id: h,
      time: `${start_time} - ${end_time}`,
      start_time,
      end_time,
      start_hour: h,
      end_hour: endH,
      status: 'OPEN',
      is_bookable: true,
    })
  }
  return items
}

const fetchSlots = async () => {
  if (!props.venue?.id || !form.date) return
  loadingSlots.value = true
  selectedSlot.value = null

  try {
    const res: any = await $fetch(`${apiBase.value}/available-time-slots`, {
      query: {
        venue_id: props.venue.id,
        field_id: props.venue.id,
        date: form.date,
        duration: form.duration,
        include_closed: 1,
        _t: Date.now(),
      },
      headers: { Accept: 'application/json' },
    })

    const raw = Array.isArray(res) ? res : (res?.slots || res?.data || [])
    if (Array.isArray(raw) && raw.length > 0) {
      slots.value = raw.map((s: any, idx: number) => {
        const startHour = Number(s.start_hour ?? s.hour ?? s.id ?? 6 + idx)
        const endHour = Number(s.end_hour ?? startHour + form.duration)
        const startTime = String(s.start_time || formatHourLabel(startHour))
        const endTime = String(s.end_time || formatHourLabel(endHour))
        const rawStatus = String(s.status || '').toUpperCase()
        const status: TimeSlotItem['status'] =
          rawStatus === 'CLOSED' || rawStatus === 'BLOCKED' || s.is_closed || s.is_blocked
            ? 'CLOSED'
            : rawStatus === 'BOOKED' || s.is_booked || s.isBooked
              ? 'BOOKED'
              : 'OPEN'

        return {
          id: Number(s.id ?? startHour),
          time: String(s.time || `${startTime} - ${endTime}`),
          start_time: startTime,
          end_time: endTime,
          start_hour: startHour,
          end_hour: endHour,
          status,
          is_bookable: status === 'OPEN' && s.is_bookable !== false,
        }
      })
    } else if (Array.isArray(raw) && raw.length === 0 && typeof res?.closed_count === 'number') {
      // Backend explicitly returned 0 open slots (all closed/booked)
      slots.value = []
    } else {
      slots.value = buildFallbackSlots(form.duration)
    }
  } catch (err: any) {
    console.error('Failed to fetch slots:', err)
    slots.value = []
    smasher.error(err?.data?.message || 'Could not load time slots for this date.')
  } finally {
    loadingSlots.value = false
  }
}

const selectSlot = (slot: TimeSlotItem) => {
  if (slot.status === 'CLOSED' || slot.status === 'BLOCKED') {
    smasher.error('This time slot is closed by the venue partner and cannot be booked.')
    return
  }
  if (slot.status === 'BOOKED' || !slot.is_bookable) {
    smasher.error('This time slot is already booked. Please choose another time.')
    return
  }
  selectedSlot.value = selectedSlot.value?.id === slot.id ? null : slot
}

const handleScreenshot = (e: Event) => {
  const file = (e.target as HTMLInputElement).files?.[0] || null
  if (file && file.size > 5 * 1024 * 1024) {
    smasher.error('Receipt image must be smaller than 5 MB.')
    ;(e.target as HTMLInputElement).value = ''
    paymentScreenshot.value = null
    return
  }
  paymentScreenshot.value = file
}

const toMysqlDateTime = (dateStr: string, hour24: number) => {
  const h = String(hour24).padStart(2, '0')
  return `${dateStr} ${h}:00:00`
}

const submitBooking = async () => {
  authStore.init()
  if (authStore.token && !authStore.user?.role) {
    await authStore.fetchUser()
  }
  if (!authStore.token || !isCustomerRole(authStore.user?.role)) {
    emit('auth-required')
    return
  }

  if (!form.fullName.trim()) {
    smasher.error('Please enter your full name.')
    return
  }
  if (!form.phone.trim()) {
    smasher.error('Please enter your phone number.')
    return
  }
  if (!selectedSlot.value || !selectedSlot.value.is_bookable) {
    smasher.error('Please select an available time slot.')
    return
  }
  if (form.paymentMethod !== 'pay_at_venue' && !form.transactionRef.trim() && !paymentScreenshot.value) {
    smasher.error('Please enter a transaction reference or upload your payment receipt, or select Pay at Venue.')
    return
  }

  submitting.value = true
  try {
    const startDateTime = toMysqlDateTime(form.date, selectedSlot.value.start_hour)
    const endDateTime = toMysqlDateTime(form.date, selectedSlot.value.end_hour)

    // 1. Validate availability on backend before creating booking
    const checkRes: any = await $fetch(`${apiBase.value}/check-availability`, {
      query: {
        venue_id: props.venue.id,
        field_id: props.venue.id,
        start_time: startDateTime,
        end_time: endDateTime,
      },
      headers: { Accept: 'application/json' },
    }).catch(() => null)

    if (checkRes && checkRes.available === false) {
      smasher.error(checkRes.message || 'This time slot is no longer available.')
      await fetchSlots()
      return
    }

    // 2. Submit booking (never mark paid without verified payment confirmation)
    const paymentStatus =
      form.paymentMethod === 'pay_at_venue' ? 'unpaid' : 'pending'

    const fd = new FormData()
    fd.append('venue_id', String(props.venue.id))
    fd.append('field_id', String(props.venue.id))
    fd.append('user_name', form.fullName.trim())
    fd.append('phone_number', form.phone.trim())
    if (form.email.trim()) fd.append('email', form.email.trim())
    fd.append('start_time', startDateTime)
    fd.append('end_time', endDateTime)
    fd.append('sport_type', form.sportType)
    fd.append('number_of_players', String(form.numberOfPlayers))
    fd.append('pricing_type', 'per_hour')
    fd.append('duration_units', String(form.duration))
    fd.append('subtotal', String(subtotal.value))
    fd.append('discount_amount', '0')
    fd.append('vat_amount', '0')
    fd.append('total_price', String(totalPrice.value))
    fd.append('payment_method', form.paymentMethod)
    fd.append('payment_status', paymentStatus)
    fd.append('booking_source', 'website')
    fd.append('is_guest', '0')
    if (form.transactionRef.trim()) fd.append('transaction_ref', form.transactionRef.trim())
    if (form.specialRequests.trim()) fd.append('special_requests', form.specialRequests.trim())
    if (paymentScreenshot.value) fd.append('payment_screenshot', paymentScreenshot.value)

    const headers: Record<string, string> = { Accept: 'application/json' }
    headers.Authorization = `Bearer ${authStore.token}`

    const res: any = await $fetch(`${apiBase.value}/bookings`, {
      method: 'POST',
      headers,
      body: fd,
    })

    const created = res?.booking ?? res?.data ?? res
    confirmedBooking.value = {
      ...created,
      booking_code: created?.booking_code || `BK-${created?.id || 'WEB'}`,
      venue_name: props.venue.name,
      date: form.date,
      time: selectedSlot.value.time,
      total_price: totalPrice.value,
      payment_status: paymentStatus,
    }

    smasher.success(res?.message || 'Booking submitted successfully!')
    emit('booked', confirmedBooking.value)
    await fetchSlots()
  } catch (err: any) {
    if (err?.status === 401) {
      authStore.logout()
      emit('auth-required')
      return
    }

    const msg =
      err?.data?.message ||
      err?.message ||
      'Unable to complete booking. The slot may have just been taken.'
    smasher.error(msg)
    await fetchSlots()
  } finally {
    submitting.value = false
  }
}

const resetForNewBooking = () => {
  confirmedBooking.value = null
  selectedSlot.value = null
  form.specialRequests = ''
  form.transactionRef = ''
  paymentScreenshot.value = null
  fetchSlots()
}

watch([() => props.venue.id, () => form.date, () => form.duration], () => {
  fetchSlots()
})

watch(sportOptions, (opts) => {
  if (opts.length && !opts.includes(form.sportType)) {
    form.sportType = opts[0]!
  }
})

onMounted(() => {
  authStore.init()
  if (authStore.user) {
    if (!form.fullName && authStore.user.name) form.fullName = authStore.user.name
    if (!form.phone && (authStore.user.phone_number || authStore.user.phone)) {
      form.phone = authStore.user.phone_number || authStore.user.phone
    }
    if (!form.email && authStore.user.email) form.email = authStore.user.email
  }
  fetchSlots()
})
</script>

<template>
  <section
    id="website-booking-form"
    class="space-y-4"
  >
    <!-- Header -->
    <!-- Back to Venue Details Button -->
    <div v-if="showBackButton" class="flex items-center justify-between gap-3">
      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 hover:text-emerald-700"
        @click="emit('back')"
      >
        ← Back to Venue Details
      </button>
      <span class="text-xs font-bold text-emerald-700">{{ venue.name }}</span>
    </div>

    <div class="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-center">
      <div>
        <div class="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-emerald-700">
          <ShieldCheck :size="14" />
          <span>Book Directly on ComboLojo Sport</span>
        </div>
        <h2 class="mt-2 text-[22px] font-black text-slate-900 sm:text-2xl">
          Reserve {{ venue.name }}
        </h2>
        <p class="mt-1 text-sm text-slate-500">
          Signed in as <strong>{{ authStore.user?.name || authStore.user?.email || 'your account' }}</strong>. Instant slot sync across web &amp; mobile app.
        </p>
      </div>

      <div class="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-right">
        <p class="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Rate</p>
        <p class="text-xl font-black text-slate-900">
          {{ hourlyRate.toLocaleString() }}
          <span class="text-xs font-bold text-emerald-600">ETB / hr</span>
        </p>
      </div>
    </div>

    <div
      class="grid h-auto grid-cols-1 items-stretch gap-4 lg:gap-6"
      :class="showBackButton ? '' : 'md:grid-cols-2'"
    >
      <aside
        v-if="!showBackButton"
        class="flex min-h-[28rem] min-w-0 flex-col self-stretch overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg shadow-slate-900/5"
      >
        <div class="relative min-h-[18rem] w-full flex-1 overflow-hidden bg-slate-100">
          <img
            v-if="venueImageUrl && !venueImageError"
            :src="venueImageUrl"
            :alt="`${venue.name} venue`"
            class="absolute inset-0 h-full w-full object-cover object-center"
            decoding="async"
            @error="venueImageError = true"
          />
          <div v-else class="flex h-full min-h-[18rem] items-center justify-center px-4 text-sm font-semibold text-slate-500">
            Venue image unavailable
          </div>
        </div>

        <div class="space-y-4 p-4 sm:p-5">
          <div>
            <span class="mb-2 inline-flex rounded-lg bg-emerald-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-emerald-800">
              {{ form.sportType }}
            </span>
            <h2 class="break-words text-xl font-black leading-tight text-slate-900 sm:text-[22px]">{{ venue.name }}</h2>
            <p class="mt-1.5 break-words text-[13px] leading-5 text-slate-600">{{ venueLocation }}</p>
          </div>

          <dl class="grid grid-cols-2 gap-2">
            <div class="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
              <dt class="text-[10px] font-bold uppercase tracking-wide text-slate-500">Venue Rate</dt>
              <dd class="mt-1 text-sm font-black text-slate-900">ETB {{ hourlyRate.toLocaleString() }} / hour</dd>
            </div>
            <div class="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
              <dt class="text-[10px] font-bold uppercase tracking-wide text-slate-500">Duration</dt>
              <dd class="mt-1 text-sm font-black text-slate-900">{{ form.duration }} {{ form.duration === 1 ? 'hour' : 'hours' }}</dd>
            </div>
          </dl>

          <div class="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3" aria-live="polite">
            <h3 class="text-xs font-black uppercase tracking-wide text-emerald-900">Booking Summary</h3>
            <div class="mt-2 space-y-1.5 text-xs">
              <p class="flex justify-between gap-3 text-slate-600">
                <span>Date &amp; time</span>
                <span class="text-right font-semibold text-slate-800">
                  {{ form.date }}<template v-if="selectedSlot"> · {{ selectedSlot.time }}</template>
                  <template v-else> · Select a time</template>
                </span>
              </p>
              <p class="flex justify-between gap-3 text-slate-600">
                <span>Players / guests</span>
                <span class="font-semibold text-slate-800">{{ form.numberOfPlayers }}</span>
              </p>
              <div class="space-y-1 border-t border-emerald-200 pt-2">
                <p class="flex justify-between gap-3 text-slate-600">
                  <span>Subtotal</span>
                  <span class="font-semibold text-slate-800">ETB {{ subtotal.toLocaleString() }}</span>
                </p>
                <p class="flex justify-between gap-3 text-slate-600">
                  <span>Service fee</span>
                  <span class="font-semibold text-slate-800">ETB 0</span>
                </p>
                <p class="flex justify-between gap-3 border-t border-emerald-200 pt-2 font-black text-slate-900">
                  <span>Total</span>
                  <span class="text-base text-emerald-800">ETB {{ totalPrice.toLocaleString() }}</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <div class="min-w-0 rounded-3xl border border-slate-200 bg-white p-4 shadow-lg shadow-slate-900/5 sm:p-5">
    <!-- Confirmation Receipt -->
    <div v-if="confirmedBooking" class="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
      <div class="flex items-start gap-4">
        <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md">
          <CheckCircle2 :size="24" />
        </div>
        <div class="flex-1">
          <p class="text-xs font-black uppercase tracking-wider text-emerald-700">
            Booking Request Received
          </p>
          <h3 class="mt-1 text-xl font-black text-slate-900">
            Reference: {{ confirmedBooking.booking_code }}
          </h3>
          <p class="mt-1 text-sm text-slate-600">
            Your reservation for <strong>{{ confirmedBooking.venue_name }}</strong> on
            <strong>{{ confirmedBooking.date }}</strong> ({{ confirmedBooking.time }}) is currently
            <strong>Pending</strong> confirmation.
          </p>

          <div class="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-emerald-200/70 bg-white p-4 text-xs sm:grid-cols-4">
            <div>
              <span class="text-slate-400">Booking Status</span>
              <p class="mt-0.5 font-black uppercase text-amber-600">Pending</p>
            </div>
            <div>
              <span class="text-slate-400">Payment Status</span>
              <p class="mt-0.5 font-black uppercase text-slate-800">{{ confirmedBooking.payment_status }}</p>
            </div>
            <div>
              <span class="text-slate-400">Total Price</span>
              <p class="mt-0.5 font-black text-emerald-700">ETB {{ Number(confirmedBooking.total_price).toLocaleString() }}</p>
            </div>
            <div>
              <span class="text-slate-400">Channel</span>
              <p class="mt-0.5 font-black uppercase text-slate-800">Website</p>
            </div>
          </div>

          <div class="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              class="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-500"
              @click="resetForNewBooking"
            >
              Book Another Slot
            </button>
            <NuxtLink
              v-if="authStore.token"
              to="/profile"
              class="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
            >
              View My Bookings
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>

    <!-- Booking Form -->
    <form v-else class="space-y-4" @submit.prevent="submitBooking">
      <!-- 1. Customer Information -->
      <div class="space-y-4">
        <h3 class="text-xs font-black uppercase tracking-wider text-slate-400">
          1. Customer Information
        </h3>

        <div class="grid grid-cols-1 gap-3 lg:grid-cols-3">
          <div>
            <label for="wb-full-name" class="mb-1.5 block text-xs font-bold text-slate-700">
              Full Name *
            </label>
            <input
              id="wb-full-name"
              v-model="form.fullName"
              type="text"
              required
              placeholder="e.g. Abebe Kebede"
              class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label for="wb-phone" class="mb-1.5 block text-xs font-bold text-slate-700">
              Phone Number *
            </label>
            <input
              id="wb-phone"
              v-model="form.phone"
              type="tel"
              required
              placeholder="+251911000000"
              class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label for="wb-email" class="mb-1.5 block text-xs font-bold text-slate-700">
              Email (Optional)
            </label>
            <input
              id="wb-email"
              v-model="form.email"
              type="email"
              placeholder="you@example.com"
              class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
        </div>
      </div>

      <!-- 2. Booking Details -->
      <div class="space-y-4 border-t border-slate-100 pt-5">
        <h3 class="text-xs font-black uppercase tracking-wider text-slate-400">
          2. Venue, Date &amp; Duration
        </h3>

        <div class="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-4">
          <div>
            <label for="wb-sport" class="mb-1.5 block text-xs font-bold text-slate-700">
              Sport Type *
            </label>
            <select
              id="wb-sport"
              v-model="form.sportType"
              class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-emerald-500"
            >
              <option v-for="s in sportOptions" :key="s" :value="s">{{ s }}</option>
            </select>
          </div>

          <div>
            <label for="wb-date" class="mb-1.5 block text-xs font-bold text-slate-700">
              Booking Date *
            </label>
            <div class="relative">
              <input
                id="wb-date"
                v-model="form.date"
                type="date"
                :min="todayIso()"
                required
                class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label for="wb-duration" class="mb-1.5 block text-xs font-bold text-slate-700">
              Duration *
            </label>
            <select
              id="wb-duration"
              v-model.number="form.duration"
              class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-emerald-500"
            >
              <option :value="1">1 Hour</option>
              <option :value="2">2 Hours</option>
              <option :value="3">3 Hours</option>
              <option :value="4">4 Hours</option>
            </select>
          </div>

          <div>
            <label for="wb-players" class="mb-1.5 block text-xs font-bold text-slate-700">
              Players *
            </label>
            <div class="relative">
              <Users :size="15" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="wb-players"
                v-model.number="form.numberOfPlayers"
                type="number"
                min="1"
                max="20"
                required
                class="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm font-semibold text-slate-900 outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- 3. Real-Time Available Time Slots -->
      <div class="space-y-3 border-t border-slate-100 pt-5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="text-xs font-black uppercase tracking-wider text-slate-400">
              3. Select Available Start &amp; End Time *
            </h3>
            <p class="mt-0.5 text-xs text-slate-500">
              {{ openSlotsCount }} {{ openSlotsCount === 1 ? 'slot' : 'slots' }} available for {{ form.date }}
            </p>
          </div>

          <button
            type="button"
            :disabled="loadingSlots"
            class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
            @click="fetchSlots"
          >
            <RefreshCw :size="13" :class="{ 'animate-spin': loadingSlots }" />
            Refresh Slots
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-slate-500">
          <span class="inline-flex items-center gap-1.5">
            <span class="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Open
          </span>
          <span class="inline-flex items-center gap-1.5">
            <span class="h-2.5 w-2.5 rounded-full bg-blue-400" /> Booked
          </span>
          <span class="inline-flex items-center gap-1.5">
            <span class="h-2.5 w-2.5 rounded-full bg-rose-400" /> Closed by Partner
          </span>
        </div>

        <div v-if="loadingSlots" class="flex items-center justify-center gap-2 py-8 text-sm text-slate-500">
          <Loader2 :size="18" class="animate-spin text-emerald-600" />
          <span>Checking real-time availability...</span>
        </div>

        <div
          v-else-if="slots.length === 0"
          class="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm font-semibold text-rose-700"
        >
          No open slots available for this venue on {{ form.date }}. Please select another date.
        </div>

        <div v-else class="grid grid-cols-2 gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          <button
            v-for="slot in slots"
            :key="slot.id"
            type="button"
            :disabled="!slot.is_bookable || slot.status !== 'OPEN'"
            class="flex flex-col items-center justify-center rounded-xl border px-3 py-3 text-center transition"
            :class="[
              slot.status === 'CLOSED' || slot.status === 'BLOCKED'
                ? 'cursor-not-allowed border-rose-200 bg-rose-50 text-rose-500 opacity-80'
                : slot.status === 'BOOKED'
                  ? 'cursor-not-allowed border-blue-200 bg-blue-50 text-blue-500 line-through opacity-80'
                  : selectedSlot?.id === slot.id
                    ? 'border-emerald-600 bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-emerald-500 hover:bg-emerald-50/40',
            ]"
            @click="selectSlot(slot)"
          >
            <span class="flex items-center gap-1 text-xs font-black">
              <Clock :size="12" />
              {{ slot.start_time }}
            </span>
            <span class="mt-0.5 text-[11px] opacity-85">to {{ slot.end_time }}</span>
            <span
              v-if="slot.status === 'CLOSED' || slot.status === 'BLOCKED'"
              class="mt-1 inline-flex items-center gap-1 text-[10px] font-bold"
            >
              <Lock :size="10" /> Closed
            </span>
            <span
              v-else-if="slot.status === 'BOOKED'"
              class="mt-1 text-[10px] font-bold"
            >
              Booked
            </span>
          </button>
        </div>
      </div>

      <!-- 4. Payment & Special Requests -->
      <div class="space-y-4 border-t border-slate-100 pt-5">
        <h3 class="text-xs font-black uppercase tracking-wider text-slate-400">
          4. Payment &amp; Notes
        </h3>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label for="wb-payment" class="mb-1.5 block text-xs font-bold text-slate-700">
              Payment Method *
            </label>
            <div class="relative">
              <CreditCard :size="15" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <select
                id="wb-payment"
                v-model="form.paymentMethod"
                class="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm font-semibold text-slate-900 outline-none focus:border-emerald-500"
              >
                <option value="pay_at_venue">Pay at Venue (Unpaid until verified)</option>
                <option value="telebirr">Telebirr Transfer</option>
                <option value="cbe">CBE / Bank Transfer</option>
                <option value="chapa">Chapa Online Payment</option>
              </select>
            </div>
          </div>

          <div v-if="form.paymentMethod !== 'pay_at_venue'">
            <label for="wb-tx-ref" class="mb-1.5 block text-xs font-bold text-slate-700">
              Transaction Reference
            </label>
            <input
              id="wb-tx-ref"
              v-model="form.transactionRef"
              type="text"
              placeholder="e.g. TXN-123456"
              class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div v-if="form.paymentMethod !== 'pay_at_venue'">
          <label for="wb-receipt" class="mb-1.5 block text-xs font-bold text-slate-700">
            Payment Receipt Screenshot (Optional, max 5MB)
          </label>
          <input
            id="wb-receipt"
            type="file"
            accept="image/*"
            class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-700"
            @change="handleScreenshot"
          />
          <p class="mt-1 text-[11px] text-slate-400">
            Payment remains Pending until verified by Admin/Partner.
          </p>
        </div>

        <div>
          <label for="wb-notes" class="mb-1.5 block text-xs font-bold text-slate-700">
            Special Requests (Optional)
          </label>
          <textarea
            id="wb-notes"
            v-model="form.specialRequests"
            rows="2"
            placeholder="Any equipment, lighting, or team notes..."
            class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      <!-- Summary & Submit -->
      <div class="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 sm:flex-row sm:items-center">
        <div>
          <p class="text-xs font-bold uppercase tracking-wider text-emerald-700">
            Booking Total ({{ form.duration }} {{ form.duration === 1 ? 'Hour' : 'Hours' }})
          </p>
          <p class="mt-0.5 text-2xl font-black text-slate-900">
            ETB {{ totalPrice.toLocaleString() }}
          </p>
          <p v-if="selectedSlot" class="mt-0.5 text-xs font-semibold text-slate-600">
            <Calendar :size="12" class="mr-1 inline" />
            {{ form.date }} · {{ selectedSlot.time }}
          </p>
          <p v-else class="mt-0.5 text-xs font-semibold text-amber-700">
            Select a time slot above to continue
          </p>
        </div>

        <button
          type="submit"
          :disabled="submitting || !selectedSlot"
          class="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-8 py-4 text-sm font-black text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Loader2 v-if="submitting" :size="18" class="animate-spin" />
          <span>{{ submitting ? 'Submitting...' : 'Submit Booking Request' }}</span>
        </button>
      </div>
    </form>
      </div>
    </div>
  </section>
</template>
