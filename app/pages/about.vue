<script setup lang="ts">
import { computed, ref } from 'vue'
import venueImg from '~/assets/images/venuess12.png'

const config = useRuntimeConfig()
const API_BASE = computed(() =>
  String(config.public.apiBase || 'https://combolojo.etsgood.com/api').replace(/\/+$/, '')
)
const ORIGIN_BASE = computed(() => API_BASE.value.replace(/\/api\/?$/, ''))

/* =========================================================
   FETCH REAL DATABASE DATA (VENUES & OPTIONAL ABOUT STATS)
========================================================= */
const { data: rawVenues, pending: venuesPending } = await useAsyncData(
  'combolojo-venues',
  () => $fetch(`${API_BASE.value}/venues`),
  {
    lazy: true,
    getCachedData: (key) => useNuxtData(key).data.value ?? undefined,
    default: () => null,
  }
)

const { data: rawAboutStats } = await useAsyncData(
  'combolojo-about-stats',
  () => $fetch(`${API_BASE.value}/public/about`).catch(() => null),
  {
    lazy: true,
    default: () => null,
  }
)

function isApprovedVenue(venue: any): boolean {
  const status = String(venue?.status || '').toLowerCase()
  if (status === 'pending' || status === 'rejected' || status === 'declined') {
    return false
  }
  if (status === 'approved' || status === 'active') {
    return true
  }
  return venue?.is_active === true || venue?.is_active === 1 || venue?.is_active === '1'
}

const venuesList = computed<any[]>(() => {
  if (!rawVenues.value) return []
  const raw = rawVenues.value as any
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(raw.data)
      ? raw.data
      : Array.isArray(raw.venues)
        ? raw.venues
        : Array.isArray(raw.data?.data)
          ? raw.data.data
          : []

  return list.filter(isApprovedVenue)
})

function formatSportArray(data: any): string[] {
  if (!data) return []
  if (Array.isArray(data)) return data.filter(Boolean).map((s) => String(s).trim())
  try {
    const parsed = JSON.parse(data)
    if (Array.isArray(parsed)) return parsed.filter(Boolean).map((s) => String(s).trim())
    return parsed ? [String(parsed).trim()] : []
  } catch {
    return String(data).split(',').map((s) => s.trim()).filter(Boolean)
  }
}

function getVenueImage(venue: any): string {
  if (!venue) return venueImg
  const image = venue.image_full_url || venue.image_url || venue.image
  if (!image) return venueImg
  if (String(image).startsWith('http') || String(image).startsWith('data:')) {
    return String(image)
  }
  return `${ORIGIN_BASE.value}/storage/${String(image).replace(/^\/+/, '')}`
}

function onImageError(event: Event) {
  const target = event.target as HTMLImageElement
  if (target && target.src !== venueImg) {
    target.src = venueImg
  }
}

function getVenueSubCity(venue: any): string {
  return (
    venue?.sub_city ||
    venue?.subcity ||
    venue?.sub_city_name ||
    venue?.subCity ||
    venue?.subCityName ||
    ''
  )
}

function getVenueLocation(venue: any): string {
  const parts = [venue?.location, getVenueSubCity(venue), venue?.city]
    .map((v) => String(v || '').trim())
    .filter(Boolean)
  return [...new Set(parts)].join(' • ') || 'Addis Ababa'
}

function getPartnerName(venue: any): string {
  return (
    venue?.partner?.business_name ||
    venue?.partner?.name ||
    venue?.owner?.name ||
    venue?.user?.name ||
    venue?.partner_name ||
    ''
  )
}

function formatPrice(venue: any): string {
  const raw = venue?.price_per_hour ?? venue?.price ?? venue?.hourly_rate
  if (raw === null || raw === undefined || raw === '') return '500'
  const num = Number(raw)
  return Number.isFinite(num) ? num.toLocaleString() : String(raw)
}

const featuredVenue = computed(() => venuesList.value[0] || null)
const featuredPartnerVenues = computed(() => venuesList.value.slice(0, 6))

const uniqueCities = computed(() => {
  const set = new Set<string>()
  venuesList.value.forEach((v) => {
    const city = String(v?.city || '').trim()
    if (city) set.add(city)
  })
  return Array.from(set)
})

const uniqueSports = computed(() => {
  const set = new Set<string>()
  venuesList.value.forEach((v) => {
    formatSportArray(v?.sport_types || v?.sport_type || v?.sport).forEach((s) => set.add(s))
  })
  return Array.from(set)
})

const uniquePartnersCount = computed(() => {
  const about = (rawAboutStats.value as any)?.data ?? rawAboutStats.value
  if (typeof about?.partners_count === 'number') return about.partners_count
  const partnerKeys = new Set<string>()
  venuesList.value.forEach((v) => {
    const key = String(v?.user_id || v?.partner_id || v?.owner_id || getPartnerName(v) || v?.id || '')
    if (key) partnerKeys.add(key)
  })
  return partnerKeys.size
})

/* =========================================================
   PAGE SEO
========================================================= */
useHead({
  title: 'About Us - CombolojoSPORT',
  meta: [
    {
      name: 'description',
      content:
        'Learn about CombolojoSPORT and how we connect sports players, venues and communities across Ethiopia.',
    },
  ],
})

/* =========================================================
   STATS (LIVE FROM DATABASE)
========================================================= */
const stats = computed(() => {
  const about = (rawAboutStats.value as any)?.data ?? rawAboutStats.value
  const venuesCount = about?.venues_count ?? venuesList.value.length
  const citiesCount = about?.cities_count ?? uniqueCities.value.length
  const sportsCount = about?.sports_count ?? uniqueSports.value.length
  const playersOrPartners =
    typeof about?.players_count === 'number'
      ? {
          value: about.players_count.toLocaleString(),
          label: 'Active Players',
          description: 'Registered sports lovers',
          icon: 'lucide:users',
        }
      : {
          value: venuesPending.value && !uniquePartnersCount.value ? '...' : String(uniquePartnersCount.value),
          label: 'Venue Partners',
          description: 'Verified facility owners',
          icon: 'lucide:handshake',
        }

  return [
    {
      id: 1,
      ...playersOrPartners,
    },
    {
      id: 2,
      value: venuesPending.value && !venuesCount ? '...' : String(venuesCount),
      label: 'Partner Venues',
      description: 'Live approved facilities',
      icon: 'lucide:building-2',
    },
    {
      id: 3,
      value: venuesPending.value && !citiesCount ? '...' : String(citiesCount),
      label: 'Cities Covered',
      description: 'Across Ethiopia',
      icon: 'lucide:map-pin',
    },
    {
      id: 4,
      value:
        typeof about?.bookings_count === 'number'
          ? about.bookings_count.toLocaleString()
          : venuesPending.value && !sportsCount
            ? '...'
            : String(sportsCount),
      label: typeof about?.bookings_count === 'number' ? 'Games Hosted' : 'Sport Categories',
      description:
        typeof about?.bookings_count === 'number'
          ? 'Successful matches played'
          : 'Available across venues',
      icon: 'lucide:trophy',
    },
  ]
})

/* =========================================================
   ACTIVE TAB
========================================================= */
const activeTab = ref<'players' | 'venues' | 'community'>('players')

const tabContent = {
  players: {
    badge: 'Athletes & Teams',
    title: 'For Athletes & Players',
    desc:
      'Find sports venues, discover games and connect with other players. CombolojoSPORT makes it easier to organize your next match.',
    highlights: [
      'Easy venue discovery across your city',
      'Find available sports facilities in seconds',
      'Simple, fast online booking experience',
      'Discover local games and sports activities',
    ],
  },
  venues: {
    badge: 'Facility Owners',
    title: 'For Venue Partners',
    desc:
      'Venue owners can manage their facilities, availability, bookings and events through one organized platform.',
    highlights: [
      'Manage venue information & photos',
      'Control available booking slots effortlessly',
      'Track bookings and daily activities',
      'Connect with more active players',
    ],
  },
  community: {
    badge: 'Leagues & Groups',
    title: 'For Sports Communities',
    desc:
      'CombolojoSPORT helps sports communities connect players, organize games and create more opportunities to play.',
    highlights: [
      'Organize community sports events',
      'Host local tournament opportunities',
      'Connect players, captains and teams',
      'Build thriving active communities',
    ],
  },
}

/* =========================================================
   FEATURES
========================================================= */
const features = [
  {
    title: 'Easy Venue Discovery',
    desc:
      'Find football fields, basketball courts, volleyball courts and other sports venues in one place.',
    icon: 'lucide:search',
  },
  {
    title: 'Simple Online Booking',
    desc:
      'Choose a venue, select an available slot and continue with your booking without unnecessary steps.',
    icon: 'lucide:calendar-check',
  },
  {
    title: 'Sports Community',
    desc:
      'Connect players, teams, venue partners and sports communities through one platform.',
    icon: 'lucide:handshake',
  },
  {
    title: 'Real-Time Availability',
    desc:
      'See available sports facilities and booking slots so you can plan your game more easily.',
    icon: 'lucide:zap',
  },
  {
    title: 'Events & Tournaments',
    desc:
      'Discover sports events, tournaments and activities happening around your community.',
    icon: 'lucide:trophy',
  },
  {
    title: 'Digital Experience',
    desc:
      'Manage your sports activities through a modern and simple digital platform.',
    icon: 'lucide:smartphone',
  },
]

/* =========================================================
   WHY CHOOSE US
========================================================= */
const benefits = [
  {
    icon: 'lucide:clock',
    title: 'Save Time',
    desc: 'No more phone calls or driving around. Find and book a venue in under 2 minutes.',
  },
  {
    icon: 'lucide:shield-check',
    title: 'Verified Venues',
    desc: 'We partner with trusted venue owners to ensure quality, safety, and accurate availability.',
  },
  {
    icon: 'lucide:trending-up',
    title: 'Grow Your Game',
    desc: 'Whether you are a player or a venue owner, our platform helps you grow and connect.',
  },
]

/* =========================================================
   HOW IT WORKS
========================================================= */
const steps = [
  {
    step: '01',
    icon: 'lucide:search',
    title: 'Search',
    desc: 'Find a sports venue near you by location, sport type, or price.',
  },
  {
    step: '02',
    icon: 'lucide:calendar-check',
    title: 'Book',
    desc: 'Select your preferred date and time slot and confirm your booking instantly.',
  },
  {
    step: '03',
    icon: 'lucide:trophy',
    title: 'Play',
    desc: 'Show up at the venue and enjoy your game with friends or teammates.',
  },
]

/* =========================================================
   REVIEWS
========================================================= */
const reviews = [
  {
    name: 'Abebe Tadesse',
    initials: 'AT',
    role: 'Football Player',
    comment:
      'Finding a football field for our weekend game is much easier with CombolojoSPORT.',
  },
  {
    name: 'Selam Hailu',
    initials: 'SH',
    role: 'Venue Partner',
    comment:
      'The platform gives us a simple way to present our venue and manage our sports activities.',
  },
  {
    name: 'Mulugeta Bekele',
    initials: 'MB',
    role: 'Sports Community',
    comment:
      'It helps players discover games and connect with people who enjoy the same sports.',
  },
]

/* =========================================================
   LOCATIONS (LIVE FROM DATABASE VENUES)
========================================================= */
const subCities = computed(() => {
  const hubMap = new Map<string, { name: string; region: string; count: number }>()

  venuesList.value.forEach((venue) => {
    const subCity = String(getVenueSubCity(venue) || '').trim()
    const city = String(venue?.city || 'Addis Ababa').trim()
    const name = subCity || city
    if (!name) return

    const key = `${name.toLowerCase()}::${city.toLowerCase()}`
    const existing = hubMap.get(key)
    if (existing) {
      existing.count += 1
    } else {
      hubMap.set(key, {
        name,
        region: subCity ? city : 'Ethiopia',
        count: 1,
      })
    }
  })

  return Array.from(hubMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 9)
})

/* =========================================================
   FAQ
========================================================= */
const openFaq = ref<number | null>(0)

const faqs = [
  {
    q: 'How do I book a venue?',
    a: 'Simply search for your desired sport and location, select an available time slot, and confirm your booking through our platform or mobile app. You will receive an instant confirmation.',
  },
  {
    q: 'Is CombolojoSPORT free to use?',
    a: 'Yes, creating an account and browsing venues is completely free for players. You only pay for the venue you book. Venue owners pay a small commission for bookings made through the platform.',
  },
  {
    q: 'How can I list my venue?',
    a: 'We are always looking for partner venues! Click the "Download App" or "Add Venue" button, fill out the partnership form, and our team will contact you to set up your venue profile.',
  },
]

const toggleFaq = (index: number) => {
  openFaq.value = openFaq.value === index ? null : index
}

/* =========================================================
   NAVIGATION
========================================================= */
function exploreVenues() {
  navigateTo('/venues')
}

function downloadApp() {
  navigateTo('/download-app')
}

function registerVenue() {
  navigateTo('/download-app')
}
</script>

<template>
  <div class="about-page min-h-screen bg-slate-50 text-slate-800 font-['Noto_Sans_Ethiopic',sans-serif]">
    <!-- =====================================================
         1. HERO SECTION (WITH MOBILE MOCKUP & IMAGE)
    ====================================================== -->
    <section class="about-hero relative flex min-h-[660px] items-center overflow-hidden bg-[#04140d] pt-40 pb-20 sm:pt-44 sm:pb-24 lg:pt-48 lg:pb-28">
      <!-- Background Image -->
      <img
        :src="venueImg"
        alt="CombolojoSPORT sports venue"
        class="hero-background absolute inset-0 h-full w-full object-cover object-center"
      />

      <!-- Rich Stadium Gradient Overlay -->
      <div class="absolute inset-0 bg-gradient-to-r from-[#03120b]/95 via-[#062116]/85 to-[#04140d]/70" />
      <div class="pointer-events-none absolute -top-24 left-1/3 h-[420px] w-[520px] rounded-full bg-emerald-500/20 blur-[130px]" />
      <div class="pointer-events-none absolute bottom-0 right-1/4 h-[320px] w-[380px] rounded-full bg-lime-400/15 blur-[120px]" />

      <!-- Content -->
      <div class="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_330px] lg:px-8">
        <div class="max-w-3xl">
          <!-- Badge -->
          <div class="about-badge inline-flex items-center gap-2.5 rounded-full border border-emerald-400/35 bg-emerald-950/60 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-300 shadow-lg shadow-black/20 backdrop-blur-md">
            <span class="relative flex h-2 w-2">
              <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime-400 opacity-75" />
              <span class="relative inline-flex h-2 w-2 rounded-full bg-lime-400" />
            </span>
            <span>About CombolojoSPORT</span>
          </div>

          <!-- Title -->
          <h1 class="hero-title mt-6 text-4xl font-black leading-[1.06] tracking-tight text-white drop-shadow-xl sm:text-5xl lg:text-6xl xl:text-[4.25rem]">
            Connecting
            <span class="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">Players</span>,
            <br />
            Venues &
            <span class="bg-gradient-to-r from-lime-300 to-emerald-300 bg-clip-text text-transparent">Communities</span>
          </h1>

          <!-- Description -->
          <p class="mt-6 max-w-2xl text-base leading-7 text-slate-200/95 sm:text-lg">
            CombolojoSPORT is a digital sports platform designed to make
            finding, discovering and enjoying sports venues easier for
            players, teams and communities across Ethiopia.
          </p>

          <!-- Buttons -->
          <div class="mt-8 flex flex-wrap gap-3.5">
            <button
              type="button"
              class="primary-button inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#16A34A] to-[#059669] px-7 py-3.5 text-sm font-bold text-white shadow-xl shadow-emerald-950/40 transition duration-300 hover:-translate-y-0.5 hover:from-[#15803D] hover:to-[#047857]"
              @click="exploreVenues"
            >
              <Icon name="lucide:compass" class="h-4 w-4 shrink-0" />
              <span>Explore Venues</span>
              <Icon name="lucide:arrow-right" class="h-4 w-4 shrink-0" />
            </button>

            <button
              type="button"
              class="secondary-button inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-7 py-3.5 text-sm font-bold text-white shadow-xl shadow-black/25 backdrop-blur-md transition duration-300 hover:-translate-y-0.5 hover:bg-white/20"
              @click="downloadApp"
            >
              <Icon name="lucide:smartphone" class="h-4 w-4 shrink-0 text-lime-300" />
              <span>Download App</span>
            </button>
          </div>

          <!-- Trust Pills -->
          <div class="mt-9 flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-200 sm:text-sm">
            <div class="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3.5 py-1.5 backdrop-blur-sm">
              <Icon name="lucide:check-circle-2" class="h-4 w-4 text-lime-400" />
              <span>Easy Booking</span>
            </div>
            <div class="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3.5 py-1.5 backdrop-blur-sm">
              <Icon name="lucide:check-circle-2" class="h-4 w-4 text-lime-400" />
              <span>Sports Communities</span>
            </div>
            <div class="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3.5 py-1.5 backdrop-blur-sm">
              <Icon name="lucide:check-circle-2" class="h-4 w-4 text-lime-400" />
              <span>Growing Across Ethiopia</span>
            </div>
          </div>
        </div>

        <!-- Phone Mockup (Preserved with venueImg) -->
        <div class="relative mx-auto w-full max-w-[295px]">
          <div class="absolute -inset-6 rounded-full bg-emerald-400/25 blur-3xl" />
          <div class="relative rounded-[2.6rem] border-[7px] border-[#020806] bg-[#050b09] p-2 shadow-[0_30px_90px_rgba(0,0,0,0.65)] ring-1 ring-white/15">
            <div class="absolute left-1/2 top-2 z-20 h-5 w-20 -translate-x-1/2 rounded-full bg-[#183329]" />
            <div class="overflow-hidden rounded-[2rem] border border-white/10 bg-[#08130f]">
              <div class="flex items-center justify-between px-4 pb-2 pt-4 text-[9px] font-bold text-white/75">
                <span>9:41</span>
                <span class="flex items-center gap-1" aria-hidden="true">
                  <Icon name="lucide:signal" class="h-2.5 w-2.5" />
                  <Icon name="lucide:wifi" class="h-2.5 w-2.5" />
                  <Icon name="lucide:battery-full" class="h-3 w-3" />
                </span>
              </div>
              <div class="bg-[#10251b] px-4 py-3 text-white">
                <p class="text-[8px] font-bold uppercase tracking-wider text-lime-400">Book a venue</p>
                <p class="mt-0.5 text-sm font-black">Plan your next game</p>
              </div>
              <div class="relative">
                <img
                  :src="getVenueImage(featuredVenue)"
                  :alt="featuredVenue?.name || 'Sports venue selected for booking'"
                  class="h-28 w-full object-cover"
                  @error="onImageError"
                />
                <span class="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full border border-white/10 bg-[#050b09]/85 px-2.5 py-1 text-[8px] font-black text-lime-300 backdrop-blur">
                  <Icon name="lucide:star" class="h-2.5 w-2.5 fill-lime-300 text-lime-300" />
                  {{ featuredVenue?.rating || '4.9' }} · {{ featuredVenue?.city || 'Addis Ababa' }}
                </span>
              </div>
              <div class="space-y-3 bg-[#08130f] p-3">
                <div class="rounded-xl border border-white/10 bg-[#14291f] p-3">
                  <div class="flex items-center justify-between gap-2">
                    <div class="min-w-0">
                      <p class="truncate text-[10px] font-black text-white">
                        {{ featuredVenue?.name || 'Choose a date' }}
                      </p>
                      <p class="mt-0.5 truncate text-[8px] text-slate-400">
                        {{ featuredVenue ? getVenueLocation(featuredVenue) : 'Select your game day' }}
                      </p>
                    </div>
                    <Icon name="lucide:calendar" class="h-3.5 w-3.5 shrink-0 text-lime-300" />
                  </div>
                  <div class="mt-2.5 grid grid-cols-4 gap-1.5">
                    <span class="rounded-lg border border-white/10 bg-[#0c1711] py-2 text-center text-[8px] text-slate-300">10</span>
                    <span class="rounded-lg border border-lime-400 bg-lime-400 py-2 text-center text-[8px] font-black text-[#0b1f16]">11</span>
                    <span class="rounded-lg border border-white/10 bg-[#0c1711] py-2 text-center text-[8px] text-slate-300">12</span>
                    <span class="rounded-lg border border-white/10 bg-[#0c1711] py-2 text-center text-[8px] text-slate-300">13</span>
                  </div>
                </div>
                <div>
                  <div class="flex items-center justify-between">
                    <p class="text-[10px] font-black text-white">Available time</p>
                    <span class="text-[8px] text-slate-400">ETB {{ formatPrice(featuredVenue) }} / hour</span>
                  </div>
                  <div class="mt-2 grid grid-cols-2 gap-1.5">
                    <span class="rounded-lg border border-white/10 bg-[#142019] px-2 py-2 text-center text-[8px] text-slate-300">09:00 AM</span>
                    <span class="rounded-lg border border-lime-400 bg-lime-400/10 px-2 py-2 text-center text-[8px] font-bold text-lime-300">10:00 AM</span>
                  </div>
                </div>
                <div class="flex items-center justify-between border-t border-white/10 pt-3">
                  <div>
                    <p class="text-[8px] text-slate-400">Booking total</p>
                    <p class="text-xs font-black text-lime-300">ETB {{ formatPrice(featuredVenue) }}</p>
                  </div>
                  <span class="rounded-lg bg-lime-400 px-3 py-2 text-[8px] font-black text-[#0b1f16] shadow-sm">
                    Confirm booking
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- =====================================================
         2. FLOATING STATS BAR
    ====================================================== -->
    <section class="relative z-20 -mt-10 px-4 pb-8 sm:px-6 lg:px-8">
      <div class="mx-auto max-w-7xl">
        <div class="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
          <div
            v-for="stat in stats"
            :key="stat.id"
            class="stat-card group rounded-2xl border border-slate-200/90 bg-white p-5 text-center shadow-lg shadow-slate-900/5 transition duration-300 hover:-translate-y-1 hover:border-emerald-300 hover:shadow-xl"
          >
            <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-[#16A34A] ring-1 ring-emerald-100 transition duration-300 group-hover:scale-110 group-hover:bg-[#16A34A] group-hover:text-white">
              <Icon :name="stat.icon" class="h-5 w-5" />
            </div>
            <div class="mt-3.5 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
              {{ stat.value }}
            </div>
            <div class="mt-1 text-sm font-bold text-[#16A34A]">{{ stat.label }}</div>
            <div class="mt-0.5 text-xs text-slate-500">{{ stat.description }}</div>
          </div>
        </div>
      </div>
    </section>

    <!-- =====================================================
         3. ABOUT INTRO
    ====================================================== -->
    <section class="bg-slate-50 px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <div class="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 lg:grid-cols-2">
        <div>
          <span class="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.16em] text-[#16A34A] ring-1 ring-emerald-200/70">
            About Our Platform
          </span>
          <h2 class="mt-4 text-3xl font-black leading-tight text-slate-900 sm:text-4xl">
            One platform for your
            <span class="text-[#16A34A]">sports journey.</span>
          </h2>
          <p class="mt-5 text-base leading-7 text-slate-600">
            Finding the right sports venue should not be difficult.
            CombolojoSPORT brings players and sports facilities together
            through an easy-to-use digital platform.
          </p>
          <p class="mt-4 text-base leading-7 text-slate-600">
            Whether you are looking for a football field for your team,
            a basketball court with your friends, or a venue for a community
            event, our goal is to make the process simple and convenient.
          </p>
          <div class="mt-7 flex flex-wrap gap-3">
            <div class="tag-card inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300">
              <Icon name="lucide:users" class="h-4 w-4 text-[#16A34A]" />
              <span>Players</span>
            </div>
            <div class="tag-card inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300">
              <Icon name="lucide:building-2" class="h-4 w-4 text-[#16A34A]" />
              <span>Venues</span>
            </div>
            <div class="tag-card inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300">
              <Icon name="lucide:handshake" class="h-4 w-4 text-[#16A34A]" />
              <span>Communities</span>
            </div>
          </div>
        </div>

        <div class="relative">
          <div class="absolute -inset-4 rounded-[2rem] bg-emerald-500/10 blur-2xl" />
          <div class="about-image-wrapper relative overflow-hidden rounded-[1.75rem] border border-slate-200/80 bg-white p-2.5 shadow-xl">
            <div class="relative overflow-hidden rounded-[1.25rem]">
              <img :src="venueImg" alt="Sports venue" loading="lazy" class="about-image block h-auto aspect-[4/3] w-full object-cover" />
              <div class="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
              <div class="absolute bottom-5 left-5 right-5 rounded-xl border border-white/15 bg-slate-950/55 p-4 text-white backdrop-blur-md">
                <div class="text-lg font-black">Find your place to play.</div>
                <div class="mt-0.5 text-xs text-slate-200">Discover verified sports venues through CombolojoSPORT.</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- =====================================================
         4. OUR STORY & MISSION / VISION
    ====================================================== -->
    <section class="border-y border-slate-200 bg-white px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <div class="mx-auto max-w-6xl">
        <!-- Story -->
        <div class="mx-auto max-w-3xl text-center">
          <span class="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.16em] text-[#16A34A] ring-1 ring-emerald-200/70">
            Our Story & Purpose
          </span>
          <h2 class="mt-4 text-3xl font-black text-slate-900 sm:text-4xl">
            Why we built <span class="text-[#16A34A]">CombolojoSPORT</span>
          </h2>
          <p class="mt-5 text-base leading-8 text-slate-600">
            In Ethiopia, finding a sports venue often means calling multiple numbers, asking friends, or physically going to the field to check availability. This process is frustrating for players and limits the growth of venue owners.
          </p>
          <p class="mt-4 text-base leading-8 text-slate-600">
            <strong class="text-slate-900">CombolojoSPORT</strong> was born to change this. We envisioned a single digital platform where anyone can discover sports venues, check real-time availability, and book instantly across Ethiopia.
          </p>
        </div>

        <!-- Mission & Vision -->
        <div class="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div class="purpose-card group rounded-3xl border border-slate-200/90 bg-slate-50/70 p-8 transition duration-300 hover:-translate-y-1 hover:border-emerald-300 hover:bg-white hover:shadow-xl">
            <div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-[#16A34A] shadow-sm transition group-hover:scale-105 group-hover:bg-[#16A34A] group-hover:text-white">
              <Icon name="lucide:target" class="h-6 w-6" />
            </div>
            <h3 class="mt-6 text-xl font-black text-slate-900">Our Mission</h3>
            <p class="mt-3 text-sm leading-7 text-slate-600">
              To make sports venue discovery and booking easier while connecting players, teams, venue partners and communities through one accessible digital platform.
            </p>
          </div>

          <div class="purpose-card group rounded-3xl border border-slate-200/90 bg-slate-50/70 p-8 transition duration-300 hover:-translate-y-1 hover:border-lime-400 hover:bg-white hover:shadow-xl">
            <div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-lime-100 text-emerald-800 shadow-sm transition group-hover:scale-105 group-hover:bg-lime-400 group-hover:text-slate-950">
              <Icon name="lucide:rocket" class="h-6 w-6" />
            </div>
            <h3 class="mt-6 text-xl font-black text-slate-900">Our Vision</h3>
            <p class="mt-3 text-sm leading-7 text-slate-600">
              To build a connected sports ecosystem where people can easily discover places to play, organize games and grow active sports communities across Ethiopia.
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- =====================================================
         5. FEATURES
    ====================================================== -->
    <section class="bg-slate-50 px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <div class="mx-auto max-w-7xl">
        <div class="mx-auto max-w-2xl text-center">
          <p class="text-xs font-bold uppercase tracking-[0.18em] text-[#16A34A]">What We Offer</p>
          <h2 class="mt-2 text-3xl font-black text-slate-900 sm:text-4xl">Everything starts with a game.</h2>
          <p class="mt-3 text-sm leading-6 text-slate-500">
            Simple digital tools designed to make sports venue discovery, booking and community activities easier.
          </p>
        </div>

        <div class="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          <div
            v-for="(feature, index) in features"
            :key="index"
            class="feature-card group rounded-2xl border border-slate-200/90 bg-white p-7 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-emerald-300 hover:shadow-xl"
          >
            <div class="feature-icon flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-[#16A34A] ring-1 ring-emerald-100 transition duration-300 group-hover:scale-110 group-hover:bg-[#16A34A] group-hover:text-white">
              <Icon :name="feature.icon" class="h-5 w-5" />
            </div>
            <h3 class="mt-5 text-lg font-black text-slate-900">{{ feature.title }}</h3>
            <p class="mt-2.5 text-sm leading-6 text-slate-500">{{ feature.desc }}</p>
            <div class="mt-5 h-1 w-8 rounded-full bg-emerald-500 transition-all duration-300 group-hover:w-16" />
          </div>
        </div>
      </div>
    </section>

    <!-- =====================================================
         6. WHY CHOOSE US (DARK STADIUM SECTION)
    ====================================================== -->
    <section class="relative overflow-hidden bg-gradient-to-b from-[#061810] via-[#071e14] to-[#04110b] px-4 py-16 text-white sm:px-6 lg:px-8 lg:py-20">
      <div class="pointer-events-none absolute left-1/2 top-0 h-64 w-[540px] -translate-x-1/2 rounded-full bg-emerald-500/15 blur-[120px]" />

      <div class="relative z-10 mx-auto max-w-7xl">
        <div class="mx-auto max-w-2xl text-center">
          <p class="text-xs font-bold uppercase tracking-[0.18em] text-lime-300">Why CombolojoSPORT</p>
          <h2 class="mt-2 text-3xl font-black sm:text-4xl">The smarter way to play</h2>
        </div>

        <div class="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div
            v-for="item in benefits"
            :key="item.title"
            class="rounded-2xl border border-white/10 bg-white/[0.04] p-7 text-center backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:border-emerald-400/35 hover:bg-white/[0.07]"
          >
            <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/20 text-lime-300 ring-1 ring-emerald-400/25">
              <Icon :name="item.icon" class="h-6 w-6" />
            </div>
            <h3 class="mt-5 text-xl font-bold text-white">{{ item.title }}</h3>
            <p class="mt-2.5 text-sm leading-6 text-slate-300">{{ item.desc }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- =====================================================
         7. ECOSYSTEM TABS
    ====================================================== -->
    <section class="border-y border-slate-200 bg-white px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <div class="mx-auto max-w-6xl">
        <div class="mx-auto max-w-2xl text-center">
          <p class="text-xs font-bold uppercase tracking-[0.18em] text-[#16A34A]">Our Ecosystem</p>
          <h2 class="mt-2 text-3xl font-black text-slate-900 sm:text-4xl">Built for everyone who loves sports</h2>
          <p class="mt-3 text-sm leading-6 text-slate-500">
            Players, venue owners and sports communities all have a place on CombolojoSPORT.
          </p>
        </div>

        <!-- Segmented Pill Switcher -->
        <div class="mt-9 flex justify-center">
          <div class="inline-flex flex-wrap justify-center gap-1 rounded-full border border-slate-200 bg-slate-100 p-1.5">
            <button
              type="button"
              class="ecosystem-tab inline-flex items-center gap-2 whitespace-nowrap rounded-full px-5 py-2.5 text-xs font-bold transition"
              :class="activeTab === 'players' ? 'bg-[#16A34A] text-white shadow-md shadow-emerald-600/20' : 'text-slate-600 hover:text-slate-950'"
              @click="activeTab = 'players'"
            >
              <Icon name="lucide:users" class="h-4 w-4" />
              <span>For Players</span>
            </button>
            <button
              type="button"
              class="ecosystem-tab inline-flex items-center gap-2 whitespace-nowrap rounded-full px-5 py-2.5 text-xs font-bold transition"
              :class="activeTab === 'venues' ? 'bg-[#16A34A] text-white shadow-md shadow-emerald-600/20' : 'text-slate-600 hover:text-slate-950'"
              @click="activeTab = 'venues'"
            >
              <Icon name="lucide:building-2" class="h-4 w-4" />
              <span>For Venues</span>
            </button>
            <button
              type="button"
              class="ecosystem-tab inline-flex items-center gap-2 whitespace-nowrap rounded-full px-5 py-2.5 text-xs font-bold transition"
              :class="activeTab === 'community' ? 'bg-[#16A34A] text-white shadow-md shadow-emerald-600/20' : 'text-slate-600 hover:text-slate-950'"
              @click="activeTab = 'community'"
            >
              <Icon name="lucide:handshake" class="h-4 w-4" />
              <span>Community</span>
            </button>
          </div>
        </div>

        <div class="mt-12 grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
          <div>
            <div class="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-[#15803D] ring-1 ring-emerald-200/70">
              <span>{{ tabContent[activeTab].badge }}</span>
            </div>
            <h3 class="mt-4 text-2xl font-black text-slate-900 sm:text-3xl">{{ tabContent[activeTab].title }}</h3>
            <p class="mt-4 text-base leading-7 text-slate-600">{{ tabContent[activeTab].desc }}</p>
            <ul class="mt-7 space-y-3.5">
              <li v-for="(point, index) in tabContent[activeTab].highlights" :key="index" class="flex items-center gap-3">
                <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[#15803D]">
                  <Icon name="lucide:check" class="h-4 w-4" />
                </span>
                <span class="text-sm font-semibold text-slate-700">{{ point }}</span>
              </li>
            </ul>
          </div>

          <div class="relative">
            <div class="absolute -inset-3 rounded-3xl bg-emerald-500/10 blur-xl" />
            <div class="relative overflow-hidden rounded-3xl border border-slate-200 bg-slate-50 p-2.5 shadow-xl">
              <div class="relative overflow-hidden rounded-2xl">
                <img :src="venueImg" alt="CombolojoSPORT venue" loading="lazy" class="ecosystem-image block h-[340px] w-full object-cover" />
                <div class="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-transparent" />
                <div class="absolute bottom-4 left-4 right-4 rounded-2xl border border-white/20 bg-slate-950/70 p-4 text-white shadow-xl backdrop-blur-md">
                  <div class="flex items-center gap-3.5">
                    <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-[#16A34A] text-white shadow-lg">
                      <Icon name="lucide:zap" class="h-5 w-5" />
                    </div>
                    <div>
                      <div class="text-sm font-bold">Fast & Simple</div>
                      <div class="mt-0.5 text-xs text-slate-300">Designed for an easy sports experience.</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- =====================================================
         8. HOW IT WORKS
    ====================================================== -->
    <section class="border-b border-slate-200 bg-slate-50 px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <div class="mx-auto max-w-5xl">
        <div class="text-center">
          <p class="text-xs font-bold uppercase tracking-[0.18em] text-[#16A34A]">Simple Process</p>
          <h2 class="mt-2 text-3xl font-black text-slate-900 sm:text-4xl">How it works</h2>
        </div>

        <div class="relative mt-12 grid grid-cols-1 gap-8 sm:grid-cols-3">
          <!-- Connector Line -->
          <div class="pointer-events-none absolute left-[16%] right-[16%] top-7 hidden h-0.5 bg-gradient-to-r from-emerald-200 via-[#16A34A]/50 to-emerald-200 sm:block" />

          <div
            v-for="item in steps"
            :key="item.step"
            class="relative rounded-2xl border border-slate-200/80 bg-white p-6 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
          >
            <div class="relative z-10 mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#16A34A] to-[#059669] text-white shadow-lg shadow-emerald-600/25">
              <Icon :name="item.icon" class="h-6 w-6" />
            </div>
            <div class="mt-3 text-[11px] font-black uppercase tracking-[0.2em] text-[#16A34A]">
              Step {{ item.step }}
            </div>
            <h3 class="mt-1.5 text-lg font-black text-slate-900">{{ item.title }}</h3>
            <p class="mt-2 text-sm leading-6 text-slate-500">{{ item.desc }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- =====================================================
         9. WEBSITE + MOBILE APP
    ====================================================== -->
    <section class="bg-white px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <div class="mx-auto max-w-7xl">
        <div class="mx-auto max-w-2xl text-center">
          <p class="text-xs font-bold uppercase tracking-[0.18em] text-[#16A34A]">Website + Mobile App</p>
          <h2 class="mt-2 text-3xl font-black text-slate-900 sm:text-4xl">Discover on the web. Book on mobile.</h2>
          <p class="mt-3 text-sm leading-7 text-slate-500">
            CombolojoSPORT gives you a simple experience across the website and mobile application.
          </p>
        </div>

        <div class="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
          <!-- Website Card -->
          <div class="platform-card rounded-3xl border border-slate-200 bg-slate-900 p-8 text-white shadow-xl transition duration-300 hover:-translate-y-1">
            <div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-lime-300 ring-1 ring-white/15">
              <Icon name="lucide:globe" class="h-7 w-7" />
            </div>
            <h3 class="mt-6 text-2xl font-black">CombolojoSPORT Website</h3>
            <p class="mt-3 text-sm leading-7 text-slate-300">
              Use the website to discover sports venues, explore events, learn about the platform and find sports opportunities.
            </p>
            <ul class="mt-6 space-y-3">
              <li class="flex items-center gap-3 text-sm text-slate-200">
                <Icon name="lucide:check-circle-2" class="h-4 w-4 shrink-0 text-lime-400" />
                <span>Explore sports venues</span>
              </li>
              <li class="flex items-center gap-3 text-sm text-slate-200">
                <Icon name="lucide:check-circle-2" class="h-4 w-4 shrink-0 text-lime-400" />
                <span>Discover events</span>
              </li>
              <li class="flex items-center gap-3 text-sm text-slate-200">
                <Icon name="lucide:check-circle-2" class="h-4 w-4 shrink-0 text-lime-400" />
                <span>Find sports activities</span>
              </li>
            </ul>
            <button
              type="button"
              class="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-xs font-bold text-slate-950 transition hover:bg-lime-300"
              @click="exploreVenues"
            >
              <span>Explore Venues</span>
              <Icon name="lucide:arrow-right" class="h-4 w-4" />
            </button>
          </div>

          <!-- Mobile App Card -->
          <div class="platform-card rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-lime-50/70 p-8 shadow-lg transition duration-300 hover:-translate-y-1 hover:shadow-xl">
            <div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#16A34A] to-[#059669] text-white shadow-lg shadow-emerald-600/25">
              <Icon name="lucide:smartphone" class="h-7 w-7" />
            </div>
            <h3 class="mt-6 text-2xl font-black text-slate-900">CombolojoSPORT Mobile App</h3>
            <p class="mt-3 text-sm leading-7 text-slate-600">
              The mobile app is designed for booking sports venues, selecting available time slots and managing your sports activities.
            </p>
            <ul class="mt-6 space-y-3">
              <li class="flex items-center gap-3 text-sm text-slate-700">
                <Icon name="lucide:check-circle-2" class="h-4 w-4 shrink-0 text-[#16A34A]" />
                <span>Book sports venues</span>
              </li>
              <li class="flex items-center gap-3 text-sm text-slate-700">
                <Icon name="lucide:check-circle-2" class="h-4 w-4 shrink-0 text-[#16A34A]" />
                <span>Select available slots</span>
              </li>
              <li class="flex items-center gap-3 text-sm text-slate-700">
                <Icon name="lucide:check-circle-2" class="h-4 w-4 shrink-0 text-[#16A34A]" />
                <span>Manage your bookings</span>
              </li>
            </ul>
            <button
              type="button"
              class="mt-8 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#16A34A] to-[#059669] px-6 py-3 text-xs font-bold text-white shadow-lg shadow-emerald-600/25 transition hover:-translate-y-0.5 hover:from-[#15803D] hover:to-[#047857]"
              @click="downloadApp"
            >
              <span>Download App</span>
              <Icon name="lucide:arrow-right" class="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </section>

   

    <!-- =====================================================
         11. POPULAR SPORTS HUBS
    ====================================================== -->
    <section
      v-if="subCities.length > 0"
      class="border-y border-slate-200 bg-slate-50 px-4 py-16 sm:px-6 lg:px-8 lg:py-20"
    >
      <div class="mx-auto max-w-6xl">
        <div class="text-center">
          <p class="text-xs font-bold uppercase tracking-[0.18em] text-[#16A34A]">Explore Locations</p>
          <h2 class="mt-2 text-3xl font-black text-slate-900 sm:text-4xl">Popular Sports Hubs</h2>
          <p class="mt-3 text-sm text-slate-500">Explore active venue locations across Ethiopia.</p>
        </div>

        <div class="mt-10 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          <NuxtLink
            v-for="city in subCities"
            :key="`${city.name}-${city.region}`"
            to="/venues"
            class="location-card group flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white px-5 py-4 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md"
          >
            <div class="flex items-center gap-3.5">
              <div class="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-[#16A34A] transition group-hover:bg-[#16A34A] group-hover:text-white">
                <Icon name="lucide:map-pin" class="h-5 w-5" />
              </div>
              <div>
                <div class="text-sm font-bold text-slate-900 group-hover:text-[#16A34A]">{{ city.name }}</div>
                <div class="text-xs text-slate-500">
                  {{ city.region }} · {{ city.count }} {{ city.count === 1 ? 'venue' : 'venues' }}
                </div>
              </div>
            </div>
            <Icon name="lucide:arrow-right" class="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-[#16A34A]" />
          </NuxtLink>
        </div>
      </div>
    </section>

    <!-- =====================================================
         11. TESTIMONIALS
    ====================================================== -->
    <section class="bg-white px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <div class="mx-auto max-w-6xl">
        <div class="mx-auto max-w-2xl text-center">
          <p class="text-xs font-bold uppercase tracking-[0.18em] text-[#16A34A]">Community Voices</p>
          <h2 class="mt-2 text-3xl font-black text-slate-900 sm:text-4xl">Loved by Players & Venue Partners</h2>
          <p class="mt-3 text-sm text-slate-500">See how CombolojoSPORT makes sports activities easier.</p>
        </div>

        <div class="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div
            v-for="(review, index) in reviews"
            :key="index"
            class="review-card flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-slate-50/70 p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:bg-white hover:shadow-xl"
          >
            <div>
              <div class="flex items-center gap-1 text-amber-400">
                <Icon v-for="star in 5" :key="star" name="lucide:star" class="h-4 w-4 fill-amber-400" />
              </div>
              <p class="mt-4 text-sm leading-7 text-slate-600">“{{ review.comment }}”</p>
            </div>
            <div class="mt-6 flex items-center gap-3 border-t border-slate-200/80 pt-4">
              <div class="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#16A34A] to-[#059669] text-xs font-black text-white shadow-sm">
                {{ review.initials }}
              </div>
              <div>
                <div class="text-xs font-bold text-slate-900">{{ review.name }}</div>
                <div class="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-[#16A34A]">{{ review.role }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- =====================================================
         12. FAQ (INTERACTIVE ACCORDION)
    ====================================================== -->
    <section class="border-t border-slate-200 bg-slate-50 px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <div class="mx-auto max-w-3xl">
        <div class="text-center">
          <p class="text-xs font-bold uppercase tracking-[0.18em] text-[#16A34A]">Got Questions?</p>
          <h2 class="mt-2 text-3xl font-black text-slate-900 sm:text-4xl">Frequently Asked Questions</h2>
        </div>

        <div class="mt-10 space-y-3.5">
          <div
            v-for="(faq, index) in faqs"
            :key="faq.q"
            class="overflow-hidden rounded-2xl border bg-white transition-all"
            :class="openFaq === index ? 'border-emerald-300 shadow-md' : 'border-slate-200'"
          >
            <button
              type="button"
              class="flex w-full items-center justify-between gap-4 px-6 py-5 text-left font-bold text-slate-900"
              :aria-expanded="openFaq === index"
              @click="toggleFaq(index)"
            >
              <span class="text-sm sm:text-base">{{ faq.q }}</span>
              <span
                class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors"
                :class="openFaq === index ? 'bg-[#16A34A] text-white' : 'bg-slate-100 text-slate-600'"
              >
                <Icon
                  name="lucide:chevron-down"
                  class="h-4 w-4 transition-transform duration-200"
                  :class="{ 'rotate-180': openFaq === index }"
                />
              </span>
            </button>
            <div v-if="openFaq === index" class="border-t border-slate-100 px-6 pb-5 pt-3 text-sm leading-7 text-slate-600">
              {{ faq.a }}
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- =====================================================
         13. FINAL CTA
    ====================================================== -->
    <section class="bg-white px-4 py-16 sm:px-6 lg:px-8">
      <div class="mx-auto max-w-7xl">
        <div class="cta-section relative overflow-hidden rounded-[2rem] bg-[#a8ff3e] px-6 py-16 text-[#0b1f16] shadow-2xl shadow-emerald-950/15 sm:px-10 lg:px-16">
          <div class="absolute inset-0 bg-gradient-to-br from-[#a8ff3e] via-[#a8ff3e] to-[#96ee2b]" />
          <div class="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/25 blur-3xl" />
          <div class="absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-emerald-900/10 blur-3xl" />
          <div class="absolute -right-5 -top-20 hidden h-60 w-60 rounded-full border-2 border-emerald-950/20 lg:block" />
          <div class="absolute -bottom-24 right-8 hidden h-72 w-72 rounded-full border-2 border-emerald-950/20 lg:block" />

          <div class="relative z-10 text-center">
            <p class="text-xs font-black uppercase tracking-[0.2em] text-emerald-950/75">Ready to play?</p>
            <h2 class="mt-3 text-3xl font-black uppercase text-[#0b1f16] sm:text-4xl lg:text-5xl">Your next game is waiting.</h2>
            <p class="mx-auto mt-4 max-w-xl text-sm leading-7 text-emerald-950/80">
              Find a venue, discover a game and start your next sports experience with CombolojoSPORT.
            </p>
            <div class="mt-8 flex flex-wrap justify-center gap-4">
              <button
                type="button"
                class="inline-flex items-center gap-2 rounded-full bg-[#0b1f16] px-7 py-3.5 text-sm font-black text-[#a8ff3e] shadow-xl shadow-emerald-950/20 transition duration-300 hover:-translate-y-0.5 hover:bg-[#173324]"
                @click="exploreVenues"
              >
                <Icon name="lucide:compass" class="h-4 w-4" />
                <span>Explore Venues</span>
              </button>
              <button
                type="button"
                class="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white px-7 py-3.5 text-sm font-black text-[#0b1f16] shadow-lg shadow-emerald-950/10 transition duration-300 hover:-translate-y-0.5 hover:bg-slate-50"
                @click="registerVenue"
              >
                <Icon name="lucide:smartphone" class="h-4 w-4" />
                <span>Download App</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.about-page {
  overflow-x: clip;
}

.about-hero {
  isolation: isolate;
}

.about-hero::after {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  content: '';
  background-image: radial-gradient(rgba(167, 243, 208, 0.22) 0.8px, transparent 0.8px);
  background-size: 30px 30px;
  mask-image: linear-gradient(90deg, transparent 15%, #000 100%);
  opacity: 0.28;
}

.hero-background {
  object-position: center center;
  transform: scale(1.01);
  filter: saturate(1.04) contrast(1.04);
  transition: transform 0.8s ease, filter 0.5s ease;
}

.hero-title {
  animation: heroTitleIn 0.8s ease-out both;
}

.about-badge {
  animation: heroBadgeIn 0.7s ease-out both;
}

@keyframes heroTitleIn {
  from {
    opacity: 0;
    transform: translateY(24px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes heroBadgeIn {
  from {
    opacity: 0;
    transform: translateY(15px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.stat-card,
.feature-card,
.purpose-card,
.platform-card,
.review-card,
.location-card,
.tag-card {
  transition-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);
}

.about-image-wrapper {
  transform: translateZ(0);
}

.about-image,
.ecosystem-image {
  transition: transform 0.8s cubic-bezier(0.2, 0.8, 0.2, 1), filter 0.5s ease;
}

.about-image-wrapper:hover .about-image,
.ecosystem-image:hover {
  transform: scale(1.04);
  filter: saturate(1.06);
}

.ecosystem-tab:active {
  transform: scale(0.97);
}

.primary-button,
.secondary-button {
  position: relative;
  overflow: hidden;
}

.primary-button::after,
.secondary-button::after {
  position: absolute;
  inset: 0;
  content: '';
  background: linear-gradient(120deg, transparent 20%, rgba(255, 255, 255, 0.14) 50%, transparent 80%);
  transform: translateX(-120%);
  transition: transform 0.6s ease;
}

.primary-button:hover::after,
.secondary-button:hover::after {
  transform: translateX(120%);
}

.cta-section {
  isolation: isolate;
}

button:focus-visible,
a:focus-visible {
  outline: 2px solid #16a34a;
  outline-offset: 3px;
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
</style>