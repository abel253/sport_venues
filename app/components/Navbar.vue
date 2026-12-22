<template>
  <nav
    v-if="!isAuthRoute"
    ref="navRef"
    class="fixed top-0 left-0 right-0 z-[100] w-full font-['Noto_Sans_Ethiopic',sans-serif]"
    :class="navClass"
  >
    <!-- TOP BAR: Yellow Gradient (collapses on scroll) -->
    <div
      v-if="!props.overlay"
      class="overflow-hidden transition-[max-height,opacity] duration-300 ease-in-out"
      :class="isScrolled ? 'pointer-events-none max-h-0 opacity-0' : 'max-h-9 opacity-100'"
      :aria-hidden="isScrolled"
      :inert="isScrolled"
    >
      <div class="bg-gradient-to-r from-[#FCE58A] via-[#F7B731] to-[#F59E0B] text-white shadow-[0_1px_0_rgba(15,23,42,0.06)]">
        <div class="mx-auto flex min-h-8 max-w-[1380px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div class="flex min-w-0 items-center gap-3 text-xs">
            <i class="text-black/85 truncate">Developed by internship students</i>

            <a
              href="tel:+251911000000"
              class="hidden items-center gap-1.5 text-[#0F172A]/85 transition duration-200 hover:text-[#0F172A] md:inline-flex whitespace-nowrap"
            >
              <Icon name="lucide:phone" class="h-3.5 w-3.5 shrink-0" />
              +251 945 800 348/941 424 529
            </a>
          </div>

          <NuxtLink
            to="/download-app"
            class="hidden min-w-0 items-center gap-2 rounded-full border border-white/30 bg-white/15 px-3 py-0.5 text-center text-[11px] font-semibold text-white transition-all duration-200 hover:bg-white/25 hover:shadow-sm sm:inline-flex"
          >
            <Icon name="lucide:smartphone" class="h-3.5 w-3.5 shrink-0" />
            <span class="truncate">Discover sports venues across Ethiopia!</span>
            <span class="hidden rounded-full bg-[#0F172A]/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white md:inline-block">
              Download App
            </span>
          </NuxtLink>

          <div class="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <a
              v-for="social in topBarSocialLinks"
              :key="social.label"
              :href="social.url"
              :aria-label="social.label"
              :title="social.label"
              target="_blank"
              rel="noopener noreferrer"
              class="flex h-6 w-6 items-center justify-center rounded-md text-white/90 transition-all duration-200 hover:bg-white/20 hover:text-white"
            >
              <Icon :name="social.icon" class="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>

    <!-- MAIN NAVBAR (LOGO    [GAP]    NAV LINKS | RIGHT ACTIONS) -->
    <div class="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
      <div class="flex h-16 items-center lg:h-[68px]">
        <!-- LEFT: LOGO -->
        <NuxtLink
          to="/"
          class="inline-flex items-center gap-2.5 flex-shrink-0 group"
          aria-label="CombolojoSPORT Home"
        >
          <div
            class="w-9 h-9 rounded-xl overflow-hidden flex items-center justify-center flex-shrink-0 shadow-sm transition-transform duration-200 group-hover:scale-105"
            :class="isOnHero ? 'bg-transparent ring-1 ring-white/25' : 'bg-emerald-50 border border-emerald-200/80'"
          >
            <img
              src="~/assets/images/venue.jpg"
              alt="CombolojoSPORT Logo"
              class="w-full h-full object-cover"
            />
          </div>

          <div class="flex items-center gap-1 leading-none">
            <span
              class="text-base font-black tracking-tight transition-colors duration-300 sm:text-lg"
              :class="isOnHero ? 'text-white' : 'text-slate-900'"
            >
              COMBOLOJO
            </span>
            <span
              class="text-base font-black tracking-tight transition-colors duration-300 sm:text-lg"
              :class="isOnHero ? 'text-lime-300' : 'text-[#16A34A]'"
            >
              SPORT
            </span>
          </div>
        </NuxtLink>

        <!-- RIGHT-ALIGNED NAV LINKS (GAP BETWEEN LOGO & NAV LINKS) -->
        <div class="hidden min-w-0 items-center gap-0.5 lg:ml-auto lg:flex xl:gap-1">
          <NuxtLink
            v-for="item in navItems"
            :key="item.path"
            :to="item.path"
            class="group inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[12.5px] xl:px-2.5 xl:text-[13.5px] transition-all duration-200 whitespace-nowrap"
            :class="navLinkClass(item.path)"
          >
            <Icon
              :name="item.icon"
              class="h-3.5 w-3.5 xl:h-4 xl:w-4 shrink-0 transition-transform duration-200 group-hover:scale-105"
            />
            <span>{{ item.label }}</span>
          </NuxtLink>
        </div>

        <!-- VERTICAL DIVIDER BETWEEN NAV LINKS & ADD VENUE -->
        <div
          class="hidden lg:block h-5 w-px mx-2.5 xl:mx-3.5 shrink-0 transition-colors duration-300"
          :class="isOnHero ? 'bg-white/20' : 'bg-slate-200'"
          aria-hidden="true"
        />

        <!-- RIGHT ACTIONS (CLOSE TO NAV LINKS ON DESKTOP, RIGHT-PUSHED ON MOBILE) -->
        <div class="ml-auto lg:ml-0 flex shrink-0 items-center gap-0.5 xl:gap-1">
          <!-- ADD VENUE -->
          <NuxtLink
            v-if="props.overlay ? !isAdmin : canAddVenue"
            :to="isLoggedIn ? '/venues/create' : '/auth?redirect=/venues/create'"
            class="items-center gap-1 rounded-lg px-1.5 py-2 text-[12.5px] xl:px-2 xl:text-[13.5px] font-semibold transition-all whitespace-nowrap"
            :class="[
              props.overlay ? 'hidden lg:inline-flex' : 'hidden md:inline-flex',
              isOnHero
                ? 'text-lime-300 hover:bg-white/10 hover:text-white'
                : 'text-[#15803D] hover:bg-emerald-50'
            ]"
          >
            <Icon name="lucide:plus" class="w-3.5 h-3.5 xl:w-4 xl:h-4 shrink-0" />
            <span>Add Venue</span>
          </NuxtLink>

          <!-- AUTH BUTTONS -->
          <div
            v-if="!isLoggedIn"
            class="hidden lg:flex items-center gap-1 xl:gap-1.5"
          >
            <NuxtLink
              to="/auth"
              class="inline-flex items-center gap-1 rounded-lg px-1.5 py-2 text-[12.5px] xl:px-2 xl:text-[13.5px] font-semibold transition-all whitespace-nowrap"
              :class="isOnHero
                ? 'text-white/95 hover:bg-white/10 hover:text-lime-200'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'"
            >
              <Icon name="lucide:log-in" class="w-3.5 h-3.5 xl:w-4 xl:h-4 shrink-0" />
              <span>Sign In</span>
            </NuxtLink>

            <NuxtLink
              to="/auth?mode=register"
              class="inline-flex h-9 xl:h-10 items-center gap-1.5 rounded-full px-4 xl:px-5 text-[12.5px] xl:text-[13.5px] font-semibold shadow-sm transition-all active:scale-95 whitespace-nowrap"
              :class="isOnHero
                ? 'bg-lime-400 text-slate-950 hover:bg-lime-300'
                : 'bg-gradient-to-r from-[#16A34A] to-[#059669] text-white hover:from-[#15803D] hover:to-[#047857] shadow-emerald-600/20'"
            >
              <Icon name="lucide:user-plus" class="w-3.5 h-3.5 xl:w-4 xl:h-4 shrink-0" />
              <span>Register</span>
            </NuxtLink>
          </div>

          <!-- LOGGED-IN USER DROPDOWN -->
          <div
            v-if="isLoggedIn && !props.overlay"
            ref="dropdownRef"
            class="relative"
          >
            <button
              type="button"
              @click="isDropdownOpen = !isDropdownOpen"
              :aria-expanded="isDropdownOpen"
              aria-label="Open user menu"
              class="flex items-center gap-1.5 rounded-full p-1 pr-2 transition-all"
              :class="isOnHero ? 'hover:bg-white/15' : 'hover:bg-emerald-50'"
            >
              <div
                class="relative w-9 h-9 rounded-full overflow-hidden bg-gradient-to-br from-[#16A34A] to-[#059669] flex items-center justify-center ring-2 ring-emerald-100 shadow-sm"
              >
                <img
                  v-if="userAvatar"
                  :src="userAvatar"
                  :alt="userProfile?.name || 'User'"
                  class="w-full h-full object-cover"
                  @error="onAvatarError"
                />
                <span v-else class="text-white text-xs font-black">
                  {{ userInitials }}
                </span>
              </div>

              <Icon
                name="lucide:chevron-down"
                class="hidden sm:block w-3.5 h-3.5 transition-transform"
                :class="[
                  isOnHero ? 'text-white/90' : 'text-slate-500',
                  { 'rotate-180': isDropdownOpen }
                ]"
              />
            </button>

            <!-- USER DROPDOWN -->
            <Transition
              enter-active-class="transition duration-150 ease-out"
              enter-from-class="opacity-0 scale-95 -translate-y-2"
              enter-to-class="opacity-100 scale-100 translate-y-0"
              leave-active-class="transition duration-100 ease-in"
              leave-from-class="opacity-100 scale-100"
              leave-to-class="opacity-0 scale-95"
            >
              <div
                v-if="isDropdownOpen"
                class="absolute right-0 mt-3 w-64 bg-white border border-slate-200 rounded-xl shadow-xl p-2"
              >
                <!-- USER INFO -->
                <div class="px-3 py-3 border-b border-slate-100 mb-1">
                  <div class="flex items-center gap-3">
                    <div
                      class="w-10 h-10 rounded-full overflow-hidden bg-gradient-to-br from-[#16A34A] to-[#059669] flex items-center justify-center flex-shrink-0"
                    >
                      <img
                        v-if="userAvatar"
                        :src="userAvatar"
                        :alt="userProfile?.name || 'User'"
                        class="w-full h-full object-cover"
                        @error="onAvatarError"
                      />
                      <span v-else class="text-white text-sm font-black">
                        {{ userInitials }}
                      </span>
                    </div>

                    <div class="min-w-0 flex-1">
                      <p class="text-sm font-bold text-slate-900 truncate">
                        {{ userProfile?.name || 'User' }}
                      </p>
                      <p class="text-xs text-[#16A34A] font-semibold capitalize truncate">
                        {{ userProfile?.role || 'User' }}
                      </p>
                    </div>
                  </div>
                </div>

                <!-- ROLE-AWARE DASHBOARD -->
                <NuxtLink
                  v-if="dashboardLink !== '/'"
                  :to="dashboardLink"
                  @click="isDropdownOpen = false"
                  class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-700 hover:bg-emerald-50 hover:text-[#16A34A]"
                >
                  <Icon name="lucide:layout-dashboard" class="w-4 h-4" />
                  <span>{{ dashboardLabel }}</span>
                </NuxtLink>

                <!-- PROFILE -->
                <NuxtLink
                  :to="profileLink"
                  @click="isDropdownOpen = false"
                  class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-700 hover:bg-emerald-50 hover:text-[#16A34A]"
                >
                  <Icon name="lucide:user" class="w-4 h-4" />
                  <span>My Profile</span>
                </NuxtLink>

                <div class="my-1 border-t border-slate-100" />

                <!-- SIGN OUT -->
                <button
                  type="button"
                  @click="handleLogout"
                  class="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold text-red-500 hover:bg-red-50 text-left"
                >
                  <Icon name="lucide:log-out" class="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </Transition>
          </div>

          <!-- MOBILE MENU BUTTON -->
          <button
            type="button"
            @click="isOpen = !isOpen"
            :aria-expanded="isOpen"
            aria-controls="mobile-navigation"
            :aria-label="isOpen ? 'Close menu' : 'Open menu'"
            class="w-9 h-9 lg:hidden flex items-center justify-center rounded-full transition"
            :class="isOnHero
              ? 'bg-white/15 text-white hover:bg-white/25 hover:text-lime-200'
              : 'bg-emerald-50 text-[#064E3B] hover:bg-emerald-100'"
          >
            <Icon
              :name="isOpen ? 'lucide:x' : 'lucide:menu'"
              class="w-5 h-5"
            />
          </button>
        </div>
      </div>
    </div>

    <!-- MOBILE MENU -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 -translate-y-3"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0 -translate-y-2"
    >
      <div
        v-if="isOpen"
        id="mobile-navigation"
        class="p-4 max-h-[70vh] overflow-y-auto"
        :class="props.overlay
          ? (isOnHero
            ? 'absolute right-4 top-full mt-2 w-72 rounded-xl border border-white/10 bg-slate-950/95 text-white shadow-2xl backdrop-blur-xl'
            : 'absolute right-4 top-full mt-2 w-72 rounded-xl border border-slate-200 bg-white text-slate-800 shadow-2xl')
          : 'lg:hidden border-t border-slate-200 bg-white shadow-xl'"
      >
        <!-- ADD VENUE -->
        <NuxtLink
          v-if="props.overlay ? !isAdmin : canAddVenue"
          :to="isLoggedIn ? '/venues/create' : '/auth?redirect=/venues/create'"
          @click="isOpen = false"
          class="flex items-center justify-center gap-2 bg-gradient-to-r from-[#16A34A] to-[#059669] text-white py-3 rounded-lg font-bold mb-3"
        >
          <Icon name="lucide:plus" class="w-5 h-5" />
          <span>Add Venue</span>
        </NuxtLink>

        <!-- ADMIN PANEL -->
        <NuxtLink
          v-if="isAdmin"
          to="/admin"
          @click="isOpen = false"
          class="flex items-center justify-center gap-2 bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white py-3 rounded-lg font-bold mb-3"
        >
          <Icon name="lucide:shield-check" class="w-5 h-5" />
          <span>Admin Panel</span>
        </NuxtLink>

        <!-- PARTNER PANEL -->
        <NuxtLink
          v-if="isPartner"
          to="/partner"
          @click="isOpen = false"
          class="flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3 rounded-lg font-bold mb-3"
        >
          <Icon name="lucide:layout-dashboard" class="w-5 h-5" />
          <span>Partner Panel</span>
        </NuxtLink>

        <!-- NAVIGATION LINKS -->
        <div class="space-y-1">
          <NuxtLink
            v-for="item in navItems"
            :key="item.path"
            :to="item.path"
            @click="isOpen = false"
            class="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold transition"
            :class="isActivePath(item.path)
              ? (isOnHero ? 'bg-white/10 text-lime-300' : 'bg-emerald-50 text-[#15803D]')
              : (isOnHero ? 'text-white/90 hover:bg-white/10 hover:text-lime-300' : 'text-slate-700 hover:bg-slate-50')"
          >
            <Icon :name="item.icon" class="w-5 h-5 shrink-0" />
            <span>{{ item.label }}</span>
          </NuxtLink>
        </div>

        <!-- MOBILE AUTH -->
        <div
          v-if="!isLoggedIn"
          class="mt-3 pt-3 border-t"
          :class="isOnHero ? 'border-white/20' : 'border-slate-200'"
        >
          <NuxtLink
            to="/auth"
            @click="isOpen = false"
            class="flex items-center justify-center gap-2 rounded-lg border py-3 font-bold transition"
            :class="isOnHero
              ? 'border-white/30 text-white hover:bg-white/10'
              : 'border-slate-300 text-slate-700 hover:bg-slate-50'"
          >
            <Icon name="lucide:log-in" class="w-4 h-4" />
            <span>Sign In</span>
          </NuxtLink>

          <NuxtLink
            to="/auth?mode=register"
            @click="isOpen = false"
            class="mt-2 flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#16A34A] to-[#059669] py-3 font-bold text-white transition hover:from-[#15803D] hover:to-[#047857]"
          >
            <Icon name="lucide:user-plus" class="w-4 h-4" />
            <span>Register</span>
          </NuxtLink>
        </div>

        <!-- MOBILE USER INFO -->
        <div
          v-if="isLoggedIn"
          class="mt-3 pt-3 border-t border-slate-200"
        >
          <div class="flex items-center gap-3 px-2 py-3">
            <div
              class="w-11 h-11 rounded-full overflow-hidden bg-gradient-to-br from-[#16A34A] to-[#059669] flex items-center justify-center flex-shrink-0"
            >
              <img
                v-if="userAvatar"
                :src="userAvatar"
                :alt="userProfile?.name || 'User'"
                class="w-full h-full object-cover"
                @error="onAvatarError"
              />
              <span v-else class="text-white text-sm font-black">
                {{ userInitials }}
              </span>
            </div>

            <div class="min-w-0">
              <p class="text-sm font-bold text-slate-900 truncate">
                {{ userProfile?.name || 'User' }}
              </p>
              <p class="text-xs text-[#16A34A] font-semibold capitalize">
                {{ userProfile?.role || 'User' }}
              </p>
            </div>
          </div>

          <NuxtLink
            :to="profileLink"
            @click="isOpen = false"
            class="flex items-center gap-3 px-4 py-3 rounded-lg text-slate-700 hover:bg-emerald-50 hover:text-[#16A34A] font-bold"
          >
            <Icon name="lucide:user" class="w-5 h-5" />
            <span>My Profile</span>
          </NuxtLink>

          <button
            type="button"
            @click="handleMobileLogout"
            class="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-red-500 hover:bg-red-50 font-bold"
          >
            <Icon name="lucide:log-out" class="w-5 h-5" />
            <span>Sign Out</span>
          </button>
        </div>

        <!-- MOBILE SOCIAL LINKS -->
        <div class="mt-4 pt-4 border-t border-slate-200">
          <div class="flex items-center justify-between gap-3">
            <span class="text-xs font-semibold text-slate-500">
              Follow Combolojo
            </span>

            <div class="flex items-center gap-4">
              <a
                v-for="social in socialLinks"
                :key="social.label"
                :href="social.url"
                :aria-label="social.label"
                :title="social.label"
                target="_blank"
                rel="noopener noreferrer"
                class="text-slate-500 hover:text-[#16A34A] transition"
              >
                <Icon :name="social.icon" class="w-5 h-5" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </nav>
</template>

<script setup lang="ts">
import {
  ref,
  computed,
  nextTick,
  onMounted,
  onUnmounted,
  watch,
} from 'vue'
import { useAuthStore } from '~/stores/auth'

const props = withDefaults(defineProps<{
  overlay?: boolean
}>(), {
  overlay: false,
})

const navRef = ref<HTMLElement | null>(null)
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const config = useRuntimeConfig()

const isOpen = ref(false)
const isDropdownOpen = ref(false)
const isScrolled = ref(false)
const hasPassedHero = ref(false)
const dropdownRef = ref<HTMLElement | null>(null)

const isOnHero = computed(() => props.overlay && !hasPassedHero.value)
const isAuthRoute = computed(
  () => route.path === '/auth' || route.path.startsWith('/auth/')
)

const navClass = computed(() => {
  if (props.overlay && !isScrolled.value) {
    return 'bg-transparent transition-all duration-300'
  }

  if (props.overlay && !hasPassedHero.value) {
    return 'bg-slate-950/55 border-b border-white/10 backdrop-blur-xl transition-all duration-300'
  }

  return 'border-b border-slate-200/80 bg-white/95 shadow-[0_4px_20px_-6px_rgba(6,78,59,0.12)] backdrop-blur-md transition-all duration-300'
})

/* Official Combolojo social accounts */
const socialLinks = [
  {
    label: 'Facebook',
    url: 'https://www.facebook.com/combolojosport',
    icon: 'simple-icons:facebook',
  },
  {
    label: 'Instagram',
    url: 'https://www.instagram.com/combolojosport',
    icon: 'simple-icons:instagram',
  },
  {
    label: 'TikTok',
    url: 'https://www.tiktok.com/@combolojosport',
    icon: 'simple-icons:tiktok',
  },
  {
    label: 'Telegram',
    url: 'https://t.me/combolojosport',
    icon: 'simple-icons:telegram',
  },
  {
    label: 'YouTube',
    url: 'https://www.youtube.com/@combolojosport',
    icon: 'simple-icons:youtube',
  },
]

const topBarSocialLinks = socialLinks.filter(
  ({ label }) => !['Facebook', 'TikTok', 'Telegram'].includes(label)
)

/* AUTH STATE */
const isLoggedIn = computed(() => !!authStore?.token)
const userProfile = computed(() => authStore?.user)

const isAdmin = computed(
  () => userProfile.value?.role?.toLowerCase() === 'admin'
)

const isPartner = computed(() => {
  const role = userProfile.value?.role?.toLowerCase()
  return role === 'partner' || role === 'owner'
})

const canAddVenue = computed(() => {
  const role = userProfile.value?.role?.toLowerCase()
  return role !== 'admin' && role !== 'partner' && role !== 'owner'
})

/* API BASE */
const apiBase = computed(() => {
  const base = String(
    config.public.apiBase || 'http://127.0.0.1:8000'
  ).replace(/\/+$/, '')

  return base.endsWith('/api')
    ? base.replace(/\/api$/, '')
    : base
})

/* USER AVATAR */
const userAvatar = computed(() => {
  const raw = userProfile.value?.avatar_url || userProfile.value?.avatar

  if (!raw) return null

  if (
    raw.startsWith('http://') ||
    raw.startsWith('https://') ||
    raw.startsWith('data:')
  ) {
    return raw
  }

  return `${apiBase.value}/storage/${raw.replace(/^\/+/, '')}`
})

const userInitials = computed(() => {
  const name = String(userProfile.value?.name || 'User')

  return (
    name
      .split(' ')
      .slice(0, 2)
      .map((part: string) => part.charAt(0))
      .join('')
      .toUpperCase() || 'U'
  )
})

const onAvatarError = (event: Event) => {
  const img = event.target as HTMLImageElement
  img.style.display = 'none'
}

/* ROLE-AWARE DASHBOARD */
const dashboardLink = computed(() => {
  if (!isLoggedIn.value) return '/auth'

  const role = userProfile.value?.role?.toLowerCase()

  if (role === 'admin') return '/admin'
  if (role === 'partner' || role === 'owner') return '/partner'

  return '/'
})

const dashboardLabel = computed(() => {
  const role = userProfile.value?.role?.toLowerCase()

  if (role === 'admin') return 'Admin Dashboard'
  if (role === 'partner' || role === 'owner') return 'Partner Dashboard'

  return 'Dashboard'
})

/* ROLE-AWARE PROFILE */
const profileLink = computed(() => {
  const role = userProfile.value?.role?.toLowerCase()

  if (role === 'admin') return '/admin/profile'
  if (role === 'partner' || role === 'owner') return '/partner/profile'

  return '/profile'
})

/* NAVIGATION ROUTES + ICONS */
const navItems = [
  { path: '/', label: 'Home', icon: 'lucide:home' },
  { path: '/venues', label: 'Venues', icon: 'lucide:map-pin' },
  { path: '/about', label: 'About', icon: 'lucide:info' },
  { path: '/blogs', label: 'Blogs', icon: 'lucide:newspaper' },
  { path: '/justplay', label: 'Just Play', icon: 'lucide:play-circle' },
  { path: '/contact', label: 'Contact', icon: 'lucide:phone' },
]

/* ACTIVE NAVIGATION */
const isActivePath = (path: string): boolean => {
  if (path === '/') return route.path === '/'

  return route.path === path || route.path.startsWith(`${path}/`)
}

const navLinkClass = (path: string): string => {
  const isActive = isActivePath(path)

  if (isOnHero.value) {
    return isActive
      ? 'bg-white/15 text-lime-300 font-semibold'
      : 'text-white/90 font-medium hover:bg-white/10 hover:text-white'
  }

  return isActive
    ? 'bg-emerald-50 text-[#15803D] font-semibold'
    : 'text-slate-600 font-medium hover:bg-slate-100/80 hover:text-[#16A34A]'
}

/* LOGOUT */
const handleLogout = async () => {
  isDropdownOpen.value = false
  isOpen.value = false

  try {
    if (authStore?.logout) {
      await authStore.logout()
    }
  } catch (error) {
    console.error('Logout error:', error)
  }

  await router.push('/')
}

const handleMobileLogout = async () => {
  await handleLogout()
}

/* CLOSE DROPDOWN WHEN CLICKING OUTSIDE */
const handleClickOutside = (event: MouseEvent) => {
  const target = event.target as Node

  if (dropdownRef.value && !dropdownRef.value.contains(target)) {
    isDropdownOpen.value = false
  }
}

let scrollFrame = 0

const handleScroll = () => {
  if (scrollFrame) return

  scrollFrame = window.requestAnimationFrame(() => {
    scrollFrame = 0
    isScrolled.value = window.scrollY > 0

    if (props.overlay) {
      const hero = document.getElementById('home-hero')
      const navHeight = navRef.value?.getBoundingClientRect().height ?? 0
      hasPassedHero.value = hero
        ? hero.getBoundingClientRect().bottom <= navHeight
        : false
    }
  })
}

/* LIFECYCLE */
onMounted(() => {
  if (authStore?.init) {
    authStore.init()
  }

  if (authStore?.fetchUser) {
    authStore.fetchUser().catch(() => {})
  }

  document.addEventListener('click', handleClickOutside)
  handleScroll()
  window.addEventListener('scroll', handleScroll, { passive: true })
  window.addEventListener('resize', handleScroll)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
  window.removeEventListener('scroll', handleScroll)
  window.removeEventListener('resize', handleScroll)
  if (scrollFrame) window.cancelAnimationFrame(scrollFrame)
})

/* CLOSE MENUS AFTER NAVIGATION */
watch(
  () => route.path,
  async () => {
    isOpen.value = false
    isDropdownOpen.value = false
    await nextTick()
    handleScroll()
  }
)
</script>