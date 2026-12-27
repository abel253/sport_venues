<template>
  <div class="min-h-screen bg-slate-50 text-slate-800 pb-10 pt-24 px-4 sm:px-6 lg:px-8 font-sans transition-colors duration-200 dark:bg-slate-950 dark:text-slate-100">
    <div class="mx-auto max-w-7xl space-y-5">

      <!-- Back Button -->
      <NuxtLink
        to="/venues"
        class="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-emerald-600 transition-colors bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300 dark:hover:text-emerald-400"
      >
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"/>
        </svg>
        <span>Back to Venues</span>
      </NuxtLink>

      <!-- Loading State -->
      <div v-if="pending" class="grid animate-pulse grid-cols-1 items-start gap-4 md:grid-cols-2 lg:gap-6">
        <div class="h-[22rem] rounded-3xl bg-slate-200 sm:h-[26rem] md:h-[calc(100vh-11rem)] md:min-h-[28rem] dark:bg-slate-800"></div>
        <div class="min-h-[28rem] space-y-5 rounded-3xl border border-slate-200 bg-white p-6 md:h-[calc(100vh-11rem)] dark:border-slate-800 dark:bg-slate-900">
          <div class="h-8 w-3/4 rounded bg-slate-200 dark:bg-slate-800"></div>
          <div class="h-4 w-1/2 rounded bg-slate-200 dark:bg-slate-800"></div>
          <div class="h-20 rounded bg-slate-100 dark:bg-slate-800/60"></div>
          <div class="h-20 rounded bg-slate-100 dark:bg-slate-800/60"></div>
        </div>
      </div>

      <!-- Error State -->
      <div v-else-if="error || !venue" class="text-center py-16 bg-rose-50 border border-rose-200 rounded-3xl dark:bg-rose-950/30 dark:border-rose-900/60">
        <div class="text-3xl mb-2">⚠️</div>
        <p class="text-rose-600 font-semibold text-sm dark:text-rose-400">
          {{ errorMessage || 'Venue not found' }}
        </p>
        <NuxtLink to="/venues" class="mt-4 inline-block px-5 py-2.5 bg-rose-500 text-white rounded-xl text-xs font-bold">
          Return to List
        </NuxtLink>
      </div>

      <!-- Venue Details + Fixed Left Image Split Layout -->
      <div
        v-else-if="venue"
        class="grid grid-cols-1 items-start gap-4 md:grid-cols-2 lg:gap-6"
      >
        <!-- LEFT COLUMN: LOCKED NON-SCROLLING VENUE IMAGE & GALLERY -->
        <section class="flex h-[22rem] min-w-0 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5 sm:h-[26rem] md:sticky md:top-24 md:h-[calc(100vh-11rem)] md:min-h-[28rem] dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/40">

          <!-- Main Image Hero -->
          <div class="group relative min-h-0 w-full flex-1 overflow-hidden bg-slate-100 dark:bg-slate-800">
            <img
              :src="activeImage || getVenueImage(venue)"
              @error="handleImageError"
              :alt="venue.name"
              class="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.02]"
            />
            <div
              v-if="venue.rating != null"
              class="absolute top-4 right-4 bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-2xl text-xs text-amber-600 font-black flex items-center gap-1 border border-slate-200 shadow-lg dark:bg-slate-900/90 dark:border-slate-700 dark:text-amber-400"
            >
              <svg class="w-4 h-4 fill-current text-amber-500" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
              </svg>
              <span>{{ venue.rating }}</span>
              <span v-if="venue.reviews_count" class="text-slate-400 font-semibold">({{ venue.reviews_count }})</span>
            </div>
          </div>

          <!-- Gallery Thumbnails -->
          <div
            v-if="galleryImages.length > 1"
            class="flex shrink-0 gap-2.5 overflow-x-auto border-t border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/80"
          >
            <button
              v-for="(imgUrl, idx) in galleryImages"
              :key="idx"
              type="button"
              class="h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition"
              :class="(activeImage || getVenueImage(venue)) === imgUrl ? 'border-emerald-600 ring-2 ring-emerald-500/30' : 'border-transparent opacity-75 hover:opacity-100'"
              @click="activeImage = imgUrl"
            >
              <img :src="imgUrl" :alt="`${venue.name} photo ${idx + 1}`" class="h-full w-full object-cover" @error="handleImageError" />
            </button>
          </div>
        </section>

        <!-- RIGHT COLUMN: INDEPENDENTLY SCROLLABLE DETAILS & BOOKING PANEL -->
        <section
          ref="rightPanelRef"
          class="flex min-h-[28rem] min-w-0 flex-col rounded-3xl border border-slate-200 bg-white p-4 shadow-xl shadow-slate-900/5 sm:p-5 lg:p-6 md:h-[calc(100vh-11rem)] md:overflow-y-auto md:overscroll-contain dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/40"
        >
          <Transition
            mode="out-in"
            enter-active-class="transition duration-200 ease-out"
            enter-from-class="opacity-0 translate-y-2"
            enter-to-class="opacity-100 translate-y-0"
            leave-active-class="transition duration-150 ease-in"
            leave-from-class="opacity-100 translate-y-0"
            leave-to-class="opacity-0 -translate-y-2"
          >
            <!-- VIEW 1: VENUE INFORMATION + BOOK ON WEBSITE / BOOK ON APP BUTTONS -->
            <div v-if="!websiteBookingOpen" key="venue-info" class="flex flex-1 flex-col space-y-4">

              <!-- Header & Sports Tags -->
              <div class="space-y-2">
                <div class="flex flex-wrap gap-2">
                  <span
                    v-for="s in formatSportArray(venue.sport_types || venue.sport_type)"
                    :key="s"
                    class="text-xs bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-xl font-extrabold uppercase tracking-wider dark:bg-emerald-950/60 dark:border-emerald-800/70 dark:text-emerald-300"
                  >
                    ⚽ {{ s }}
                  </span>
                </div>

                <h1 class="break-words text-[22px] font-black leading-tight tracking-tight text-slate-900 sm:text-[26px] dark:text-white">
                  {{ venue.name }}
                </h1>

                <p class="flex items-start gap-2 break-words text-[13px] leading-5 text-slate-500 dark:text-slate-400">
                  <svg class="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/>
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
                  </svg>
                  <span>{{ [venue.address, venue.location, venue.sub_city, venue.city].filter(Boolean).join(', ') || 'Location not provided' }}</span>
                </p>
              </div>

              <!-- Quick Info Cards Grid -->
              <div class="grid grid-cols-2 gap-2 border-y border-slate-100 py-3 dark:border-slate-800">
                <div class="min-w-0 rounded-xl border border-slate-200/60 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60">
                  <span class="text-xs font-semibold text-slate-400 block mb-1">Pricing</span>
                  <div class="flex items-baseline gap-1">
                    <span class="text-xl font-black text-slate-900 dark:text-white">
                      {{ venue.price_per_hour || '—' }}
                    </span>
                    <span class="text-xs font-bold text-emerald-600 dark:text-emerald-400">ETB / hr</span>
                  </div>
                  <p v-if="venue.price_per_day || venue.price_per_week" class="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    <span v-if="venue.price_per_day">Day: ETB {{ venue.price_per_day }}</span>
                    <span v-if="venue.price_per_day && venue.price_per_week"> · </span>
                    <span v-if="venue.price_per_week">Week: ETB {{ venue.price_per_week }}</span>
                  </p>
                </div>

                <div class="min-w-0 rounded-xl border border-slate-200/60 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60">
                  <span class="text-xs font-semibold text-slate-400 block mb-1">Operating Hours</span>
                  <span class="block text-[13px] font-bold leading-5 text-slate-800 dark:text-slate-200">
                    {{ operatingHoursLabel || 'Not provided' }}
                  </span>
                  <span class="mt-1 block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Choose a date to check live availability.
                  </span>
                </div>

                <div class="min-w-0 rounded-xl border border-slate-200/60 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60">
                  <span class="text-xs font-semibold text-slate-400 block mb-1">Location &amp; Map</span>
                  <span class="text-sm font-bold text-slate-800 dark:text-slate-200 block">{{ venue.city || 'Not provided' }}</span>
                  <a
                    :href="googleMapsUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="mt-1 inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline dark:text-emerald-400"
                  >
                    📍 Open in Google Maps ↗
                  </a>
                </div>

                <div class="min-w-0 rounded-xl border border-slate-200/60 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60">
                  <span class="text-xs font-semibold text-slate-400 block mb-1">Contact</span>
                  <p v-if="venue.phone || venue.contact_phone" class="text-[13px] font-bold text-slate-800 dark:text-slate-200">
                    {{ venue.phone || venue.contact_phone }}
                  </p>
                  <p v-if="venue.email || venue.contact_email" class="text-xs text-slate-600 truncate dark:text-slate-400">
                    ✉️ {{ venue.email || venue.contact_email }}
                  </p>
                  <p v-if="!venue.phone && !venue.contact_phone && !venue.email && !venue.contact_email" class="text-xs text-slate-500 dark:text-slate-400">
                    Venue contact information not provided.
                  </p>
                </div>
              </div>

              <!-- Description Section -->
              <div class="space-y-1.5">
                <h3 class="text-[15px] font-extrabold text-slate-900 dark:text-white">About this Venue</h3>
                <p class="break-words whitespace-pre-line text-[13px] leading-[1.45] text-slate-600 dark:text-slate-300">
                  {{ venue.description || 'No description has been provided for this venue.' }}
                </p>
              </div>

              <!-- Facilities & Amenities -->
              <div v-if="venueAmenities.length > 0" class="space-y-2">
                <h3 class="text-[15px] font-extrabold text-slate-900 dark:text-white">Facilities &amp; Amenities</h3>
                <div class="flex flex-wrap gap-1.5">
                  <span
                    v-for="item in venueAmenities"
                    :key="item"
                    class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200"
                  >
                    <span class="text-emerald-600 dark:text-emerald-400">✓</span>
                    {{ item }}
                  </span>
                </div>
              </div>

              <!-- Customer Reviews -->
              <div v-if="venueReviews.length > 0" class="space-y-2">
                <h3 class="text-[15px] font-extrabold text-slate-900 dark:text-white">Customer Reviews</h3>
                <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div
                    v-for="(rev, idx) in venueReviews"
                    :key="rev.id || idx"
                    class="space-y-1 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60"
                  >
                    <div class="flex items-center justify-between text-xs">
                      <span class="font-bold text-slate-900 dark:text-white">{{ rev.user_name || rev.author || 'Player' }}</span>
                      <span v-if="rev.rating != null" class="font-black text-amber-600 dark:text-amber-400">★ {{ rev.rating }}</span>
                    </div>
                    <p class="text-xs text-slate-600 leading-relaxed dark:text-slate-300">{{ rev.comment || rev.text }}</p>
                  </div>
                </div>
              </div>

              <!-- BOOKING ACTIONS -->
              <div class="mt-auto space-y-3 pt-4">
                <div class="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3 dark:border-emerald-800/60 dark:bg-emerald-950/40">
                  <h3 class="text-[15px] font-black text-slate-900 dark:text-white">Book {{ venue.name }}</h3>
                  <p class="mt-1 text-[13px] leading-5 text-slate-600 dark:text-slate-300">
                    Reserve instantly in the mobile app or book optionally right here on the website.
                  </p>
                </div>

                <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    class="group inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-[13px] font-extrabold text-white shadow-md transition hover:bg-emerald-500 active:scale-[0.99]"
                    @click="openWebsiteBooking"
                  >
                    <span>🌐</span>
                    <span>Book on Website</span>
                    <svg
                      class="h-4 w-4 transition-transform group-hover:translate-x-1"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3"/>
                    </svg>
                  </button>

                  <NuxtLink
                    :to="{ path: '/download-app', query: { venueId: String(venue.id), venueName: venue.name } }"
                    title="Download the ComboLojo Sport app to book"
                    class="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-[13px] font-extrabold text-slate-900 transition hover:border-slate-900 hover:bg-slate-900 hover:text-white dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:border-white dark:hover:bg-white dark:hover:text-slate-900"
                  >
                    <span>📱</span>
                    <span>Book on App</span>
                  </NuxtLink>
                </div>
              </div>
            </div>

            <!-- VIEW 2: WEBSITE BOOKING FORM (RIGHT SIDE ONLY — LEFT IMAGE STAYS VISIBLE & LOCKED) -->
            <div v-else key="booking-form" class="flex flex-1 flex-col space-y-4">
              <WebsiteBookingForm
                :venue="venue"
                :show-back-button="true"
                @back="closeWebsiteBooking"
                @auth-required="redirectToBookingLogin"
              />

              <div class="mt-auto flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/50">
                <span class="text-slate-600 dark:text-slate-300">
                  Prefer booking from your phone?
                </span>
                <NuxtLink
                  :to="{ path: '/download-app', query: { venueId: String(venue.id), venueName: venue.name } }"
                  class="font-bold text-emerald-700 hover:underline dark:text-emerald-400"
                >
                  Book on App →
                </NuxtLink>
              </div>
            </div>
          </Transition>
        </section>
      </div>

    </div>
  </div>
</template>

<script setup lang="ts">
import { useSmasher } from '~/composables/useSmasher'
import {
  getPartnerLandingPath,
  isCustomerRole,
  isPartnerRole,
} from '~/utils/accountRoles'

interface Venue {
  id: number | string
  name: string
  description?: string
  location?: string
  address?: string
  city?: string
  sub_city?: string
  sport_type?: string | string[]
  sport_types?: string | string[]
  price_per_hour?: number | string
  price_per_day?: number | string
  price_per_week?: number | string
  rating?: number | string
  reviews_count?: number | string
  reviews?: Array<{ id?: number | string; user_name?: string; author?: string; rating?: number | string; comment?: string; text?: string }>
  image?: string
  image_url?: string
  image_full_url?: string
  images?: unknown
  gallery?: unknown
  photos?: unknown
  amenities?: string | string[]
  facilities?: string | string[]
  features?: string | string[]
  opening_time?: string
  closing_time?: string
  operating_hours?: string
  phone?: string
  contact_phone?: string
  email?: string
  contact_email?: string
  latitude?: number | string
  longitude?: number | string
  google_maps_url?: string
  map_url?: string
}

const route = useRoute()
const router = useRouter()
const config = useRuntimeConfig()
const authStore = useAuthStore()
const smasher = useSmasher()
const rightPanelRef = ref<HTMLElement | null>(null)
const websiteBookingOpen = ref(false)
const activeImage = ref('')

const bookingRedirect = () =>
  router.resolve({
    path: `/venues/${encodeURIComponent(String(venue.value?.id ?? route.params.id))}`,
    query: { ...route.query, book: 'website' },
  }).fullPath

const redirectToBookingLogin = async () => {
  authStore.init()
  if (authStore.token && !authStore.user?.role) {
    await authStore.fetchUser()
  }

  if (authStore.token && !isCustomerRole(authStore.user?.role)) {
    smasher.error('Website bookings require a Customer account.')
    const role = String(authStore.user?.role || '').toLowerCase()
    await navigateTo(
      isPartnerRole(role)
        ? getPartnerLandingPath(authStore.user)
        : role === 'admin'
          ? '/admin'
          : '/',
    )
    return
  }

  if (!authStore.token) {
    await navigateTo({
      path: '/auth',
      query: { redirect: bookingRedirect() },
    })
  }
}

const openWebsiteBooking = async () => {
  authStore.init()
  if (!authStore.token || !isCustomerRole(authStore.user?.role)) {
    await redirectToBookingLogin()
  }
  if (!authStore.token || !isCustomerRole(authStore.user?.role)) {
    return
  }

  websiteBookingOpen.value = true
  await nextTick()
  if (window.innerWidth < 768) {
    rightPanelRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  } else {
    rightPanelRef.value?.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

const closeWebsiteBooking = async () => {
  websiteBookingOpen.value = false
  await nextTick()
  if (window.innerWidth >= 768) {
    rightPanelRef.value?.scrollTo({ top: 0, behavior: 'smooth' })
  }
  if (route.query.book) {
    const nextQuery = { ...route.query }
    delete nextQuery.book
    await router.replace({ query: nextQuery })
  }
}

onMounted(() => {
  if (route.query.book === '1' || route.query.book === 'website') {
    setTimeout(() => openWebsiteBooking(), 150)
  }
})

const API_BASE = computed(() =>
  String(config.public.apiBase || 'http://127.0.0.1:8000/api').replace(/\/+$/, '')
)

const placeholderSvg =
  'data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D%22400%22%20height%3D%22300%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%23f1f5f9%22%3E%3C%2Frect%3E%3Ctext%20x%3D%2250%25%22%20y%3D%2250%25%22%20fill%3D%22%2394a3b8%22%20text-anchor%3D%22middle%22%20font-family%3D%22sans-serif%22%3ENo%20Image%3C%2Ftext%3E%3C%2Fsvg%3E'

const venueId = computed(() => route.params.id)

const {
  data: response,
  pending,
  error,
} = await useAsyncData(
  () => `venue-${venueId.value}`,
  async () => {
    if (!venueId.value) return null
    const res = await $fetch<any>(`${API_BASE.value}/venues/${venueId.value}`)
    return res?.data ?? res
  },
  {
    watch: [venueId],
    getCachedData: (key) => {
      const cached = useNuxtData(key).data.value
      if (cached) return cached
      return undefined
    },
  }
)

const venue = computed<Venue | null>(() => {
  const r = response.value
  if (!r) return null
  return (r as any).data ?? r
})

const errorMessage = computed(() => {
  if (!error.value) return ''
  const e = error.value as any
  return e?.data?.message || e?.message || 'Failed to load venue details'
})

const venueAmenities = computed(() =>
  formatSportArray(venue.value?.amenities || venue.value?.facilities || venue.value?.features)
)

const venueReviews = computed(() =>
  Array.isArray(venue.value?.reviews) ? venue.value!.reviews : []
)

const operatingHoursLabel = computed(() => {
  const v = venue.value
  if (!v) return ''
  if (v.operating_hours) return v.operating_hours
  if (v.opening_time && v.closing_time) return `${v.opening_time} - ${v.closing_time}`
  return ''
})

const googleMapsUrl = computed(() => {
  const v = venue.value
  if (!v) return ''
  const supplied = v.google_maps_url || v.map_url
  if (supplied) {
    try {
      const url = new URL(supplied)
      if (url.protocol === 'https:' || url.protocol === 'http:') return url.toString()
    } catch {
      return ''
    }
  }
  if (v.latitude != null && v.longitude != null) {
    return `https://www.google.com/maps/search/?api=1&query=${v.latitude},${v.longitude}`
  }
  const q = [v.name, v.address, v.location, v.city].filter(Boolean).join(', ')
  return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : ''
})

function resolveStorageUrl(img: string): string {
  if (!img) return placeholderSvg
  if (img.startsWith('http') || img.startsWith('data:')) return img
  const origin = API_BASE.value.replace(/\/api\/?$/, '')
  const path = img.replace(/^\/+/, '')
  return `${origin}/${path.startsWith('storage/') ? path : `storage/${path}`}`
}

function getImageSources(value: unknown): string[] {
  let items: unknown[] = []
  if (Array.isArray(value)) {
    items = value
  } else if (typeof value === 'string' && value.trim()) {
    try {
      const parsed: unknown = JSON.parse(value)
      items = Array.isArray(parsed) ? parsed : [value]
    } catch {
      items = [value]
    }
  }

  return items
    .map((item: any) => typeof item === 'string'
      ? item
      : String(item?.image_full_url || item?.image_url || item?.url || item?.path || item?.image || ''))
    .filter(Boolean)
}

const galleryImages = computed<string[]>(() => {
  const v = venue.value
  if (!v) return []
  const list: string[] = []
  const main = getVenueImage(v)
  if (main && main !== placeholderSvg) list.push(main)
  const extra = [v.images, v.gallery, v.photos].flatMap(getImageSources)
  for (const item of extra) {
    const url = resolveStorageUrl(item)
    if (url && url !== placeholderSvg && !list.includes(url)) list.push(url)
  }
  return list
})

watch(venue, () => {
  activeImage.value = ''
  websiteBookingOpen.value = false
})

function getVenueImage(v: Venue | null): string {
  if (!v) return placeholderSvg
  const img = v.image_full_url || v.image_url || v.image
  if (!img) return placeholderSvg
  return resolveStorageUrl(img)
}

function handleImageError(e: Event) {
  const target = e.target as HTMLImageElement
  if (target) target.src = placeholderSvg
}

function formatSportArray(data: any): string[] {
  if (!data) return []
  if (Array.isArray(data)) return data.filter(Boolean).map((s) => String(s).trim())
  try {
    const parsed = JSON.parse(data)
    if (Array.isArray(parsed)) return parsed.filter(Boolean).map((s) => String(s).trim())
    return parsed ? [String(parsed).trim()] : []
  } catch {
    return String(data)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  }
}

useHead(() => ({
  title: venue.value?.name
    ? `${venue.value.name} | CombolojoSPORT`
    : 'Venue | CombolojoSPORT',
  meta: [
    {
      name: 'description',
      content:
        venue.value?.description ||
        'Discover sports venues across Ethiopia on CombolojoSPORT.',
    },
    { property: 'og:title', content: venue.value?.name || 'Venue' },
    { property: 'og:image', content: getVenueImage(venue.value) },
  ],
}))
</script>