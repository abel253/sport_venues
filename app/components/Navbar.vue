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
      <div class="bg-gradient-to-r from-[#FCE58A] via-[#F7B731] to-[#F59E0B] text-white shadow-[0_1px_0_rgba(15,23,42,0.06)] dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div class="mx-auto flex min-h-8 max-w-[1380px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div class="flex min-w-0 items-center gap-3 text-xs">
            <i class="truncate text-black/85 dark:text-slate-300">Developed by internship students</i>

            <a
              href="tel:+251911000000"
              class="hidden items-center gap-1.5 whitespace-nowrap text-[#0F172A]/85 transition duration-200 hover:text-[#0F172A] dark:text-slate-300 dark:hover:text-white md:inline-flex"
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
            <!-- SOCIAL LINKS -->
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
              <Icon :name="social.icon" class="h-3.5 w-3.5" />
            </a>

            <!-- DIVIDER -->
            <span class="h-3.5 w-px bg-white/35" aria-hidden="true" />

            <!-- LIGHT / NIGHT MODE TOGGLE -->
            <button
              type="button"
              @click="toggleDarkMode"
              :aria-label="isDark ? 'Switch to Light Mode' : 'Switch to Night Mode'"
              :title="isDark ? 'Light Mode' : 'Night Mode'"
              class="flex h-6 items-center gap-1 rounded-full border border-white/30 bg-black/15 px-2 text-[10px] font-bold text-white transition-all duration-200 hover:bg-black/25 active:scale-95"
            >
              <Icon
                :name="isDark ? 'lucide:sun' : 'lucide:moon'"
                class="h-3.5 w-3.5 shrink-0"
                :class="isDark ? 'text-amber-300' : 'text-white'"
              />
              <span class="hidden sm:inline">{{ isDark ? 'Light' : 'Night' }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- MAIN NAVBAR -->
    <div class="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
      <div class="flex h-16 items-center lg:h-[68px]">
        <!-- LEFT: LOGO -->
        <NuxtLink
          to="/"
          class="group inline-flex flex-shrink-0 items-center gap-2.5"
          aria-label="CombolojoSPORT Home"
        >
          <div
            class="flex h-9 w-9 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl shadow-sm transition-transform duration-200 group-hover:scale-105"
            :class="isLightText ? 'bg-transparent ring-1 ring-white/25' : 'border border-emerald-200/80 bg-emerald-50'"
          >
            <img
              src="~/assets/images/venue.jpg"
              alt="CombolojoSPORT Logo"
              class="h-full w-full object-cover"
            />
          </div>

          <div class="flex items-center gap-1 leading-none">
            <span
              class="text-base font-black tracking-tight transition-colors duration-300 sm:text-lg"
              :class="isLightText ? 'text-white' : 'text-slate-900'"
            >
              COMBOLOJO
            </span>
            <span
              class="text-base font-black tracking-tight transition-colors duration-300 sm:text-lg"
              :class="isLightText ? 'text-lime-300' : 'text-[#16A34A]'"
            >
            </span>
          </div>
        </NuxtLink>

        <!-- RIGHT-ALIGNED NAV LINKS -->
        <div class="hidden min-w-0 items-center gap-0.5 lg:ml-auto lg:flex xl:gap-1">
          <NuxtLink
            v-for="item in navItems"
            :key="item.path"
            :to="item.path"
            class="group inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1.5 text-[12.5px] transition-all duration-200 xl:px-2.5 xl:text-[13.5px]"
            :class="navLinkClass(item.path)"
          >
           
            <span>{{ item.label }}</span>
          </NuxtLink>
        </div>

        <!-- VERTICAL DIVIDER -->
        <div
          class="mx-2.5 hidden h-5 w-px shrink-0 transition-colors duration-300 lg:block xl:mx-3.5"
          :class="isLightText ? 'bg-white/20' : 'bg-slate-200'"
          aria-hidden="true"
        />

        <!-- RIGHT ACTIONS -->
        <div class="ml-auto flex shrink-0 items-center gap-0.5 lg:ml-0 xl:gap-1">
          <!-- ADD VENUE -->
          <NuxtLink
            v-if="props.overlay ? !isAdmin : canAddVenue"
            :to="isLoggedIn ? '/venues/create' : '/auth?redirect=/venues/create'"
            class="items-center gap-1 whitespace-nowrap rounded-lg px-1.5 py-2 text-[12.5px] font-semibold transition-all xl:px-2 xl:text-[13.5px]"
            :class="[
              props.overlay ? 'hidden lg:inline-flex' : 'hidden md:inline-flex',
              isLightText
                ? 'text-lime-300 hover:bg-white/10 hover:text-white'
                : 'text-[#15803D] hover:bg-emerald-50'
            ]"
          >
            <Icon name="lucide:plus" class="h-3.5 w-3.5 shrink-0 xl:h-4 xl:w-4" />
            <span>Add Venue</span>
          </NuxtLink>

          <!-- AUTH BUTTONS -->
          <div
            v-if="!isLoggedIn"
            class="hidden items-center gap-1 lg:flex xl:gap-1.5"
          >
            <NuxtLink
              to="/auth"
              class="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-1.5 py-2 text-[12.5px] font-semibold transition-all xl:px-2 xl:text-[13.5px]"
              :class="isLightText
                ? 'text-white/95 hover:bg-white/10 hover:text-lime-200'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'"
            >
              <Icon name="lucide:log-in" class="h-3.5 w-3.5 shrink-0 xl:h-4 xl:w-4" />
              <span>Sign In</span>
            </NuxtLink>

            <NuxtLink
              to="/auth?mode=register"
              class="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[12.5px] font-semibold shadow-sm transition-all active:scale-95 xl:h-10 xl:px-5 xl:text-[13.5px]"
              :class="isLightText
                ? 'bg-lime-400 text-slate-950 hover:bg-lime-300'
                : 'bg-gradient-to-r from-[#16A34A] to-[#059669] text-white shadow-emerald-600/20 hover:from-[#15803D] hover:to-[#047857]'"
            >
              <Icon name="lucide:user-plus" class="h-3.5 w-3.5 shrink-0 xl:h-4 xl:w-4" />
              <span>Register</span>
            </NuxtLink>
          </div>

          <!-- LOGGED-IN NOTIFICATIONS -->
          <NotificationBell v-if="isLoggedIn" />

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
              :class="isLightText ? 'hover:bg-white/15' : 'hover:bg-emerald-50'"
            >
              <div
                class="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#16A34A] to-[#059669] shadow-sm ring-2 ring-emerald-100"
              >
                <img
                  v-if="userAvatar && !avatarFailed"
                  :src="userAvatar"
                  :alt="userProfile?.name || 'User'"
                  class="h-full w-full object-cover"
                  @error="onAvatarError"
                />
                <span v-else class="text-xs font-black text-white">
                  {{ userInitials }}
                </span>
              </div>

              <Icon
                name="lucide:chevron-down"
                class="hidden h-3.5 w-3.5 transition-transform sm:block"
                :class="[
                  isLightText ? 'text-white/90' : 'text-slate-500',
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
                class="absolute right-0 mt-3 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900"
              >
                <!-- USER INFO -->
                <div class="mb-1 border-b border-slate-100 px-3 py-3 dark:border-slate-800">
                  <div class="flex items-center gap-3">
                    <div
                      class="flex h-10 w-10 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#16A34A] to-[#059669]"
                    >
                      <img
                        v-if="userAvatar && !avatarFailed"
                        :src="userAvatar"
                        :alt="userProfile?.name || 'User'"
                        class="h-full w-full object-cover"
                        @error="onAvatarError"
                      />
                      <span v-else class="text-sm font-black text-white">
                        {{ userInitials }}
                      </span>
                    </div>

                    <div class="min-w-0 flex-1">
                      <p class="truncate text-sm font-bold text-slate-900 dark:text-white">
                        {{ userProfile?.name || 'User' }}
                      </p>
                      <p class="truncate text-xs font-semibold capitalize text-[#16A34A]">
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
                  class="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-emerald-50 hover:text-[#16A34A] dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Icon name="lucide:layout-dashboard" class="h-4 w-4" />
                  <span>{{ dashboardLabel }}</span>
                </NuxtLink>

                <!-- PROFILE -->
                <NuxtLink
                  :to="profileLink"
                  @click="isDropdownOpen = false"
                  class="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-emerald-50 hover:text-[#16A34A] dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Icon name="lucide:user" class="h-4 w-4" />
                  <span>My Profile</span>
                </NuxtLink>

                <!-- MY MESSAGES -->
                <NuxtLink
                  to="/my-messages"
                  @click="isDropdownOpen = false"
                  class="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-emerald-50 hover:text-[#16A34A] dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Icon name="lucide:mail" class="h-4 w-4" />
                  <span>My Messages</span>
                </NuxtLink>

                <div class="my-1 border-t border-slate-100 dark:border-slate-800" />

                <!-- SIGN OUT -->
                <button
                  type="button"
                  @click="handleLogout"
                  class="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                >
                  <Icon name="lucide:log-out" class="h-4 w-4" />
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
            class="flex h-9 w-9 items-center justify-center rounded-full transition lg:hidden"
            :class="isLightText
              ? 'bg-white/15 text-white hover:bg-white/25 hover:text-lime-200'
              : 'bg-emerald-50 text-[#064E3B] hover:bg-emerald-100'"
          >
            <Icon
              :name="isOpen ? 'lucide:x' : 'lucide:menu'"
              class="h-5 w-5"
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
        class="max-h-[70vh] overflow-y-auto p-4"
        :class="props.overlay
          ? (isLightText
            ? 'absolute right-4 top-full mt-2 w-72 rounded-xl border border-white/10 bg-slate-950/95 text-white shadow-2xl backdrop-blur-xl'
            : 'absolute right-4 top-full mt-2 w-72 rounded-xl border border-slate-200 bg-white text-slate-800 shadow-2xl')
          : 'border-t border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900 lg:hidden'"
      >
        <!-- MOBILE THEME TOGGLE -->
        <button
          type="button"
          @click="toggleDarkMode"
          class="mb-3 flex w-full items-center justify-between rounded-lg border px-4 py-2.5 text-sm font-semibold transition"
          :class="isLightText
            ? 'border-white/15 bg-white/10 text-white hover:bg-white/20'
            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'"
        >
          <span class="flex items-center gap-2">
            <Icon
              :name="isDark ? 'lucide:sun' : 'lucide:moon'"
              class="h-4 w-4"
              :class="isDark ? 'text-amber-400' : 'text-slate-600'"
            />
            <span>{{ isDark ? 'Switch to Light Mode' : 'Switch to Night Mode' }}</span>
          </span>
        </button>

        <!-- ADD VENUE -->
        <NuxtLink
          v-if="props.overlay ? !isAdmin : canAddVenue"
          :to="isLoggedIn ? '/venues/create' : '/auth?redirect=/venues/create'"
          @click="isOpen = false"
          class="mb-3 flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#16A34A] to-[#059669] py-3 font-bold text-white"
        >
          <Icon name="lucide:plus" class="h-5 w-5" />
          <span>Add Venue</span>
        </NuxtLink>

        <!-- ADMIN PANEL -->
        <NuxtLink
          v-if="isAdmin"
          to="/admin"
          @click="isOpen = false"
          class="mb-3 flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-violet-600 to-fuchsia-600 py-3 font-bold text-white"
        >
          <Icon name="lucide:shield-check" class="h-5 w-5" />
          <span>Admin Panel</span>
        </NuxtLink>

        <!-- PARTNER PANEL -->
        <NuxtLink
          v-if="isPartner"
          to="/partner"
          @click="isOpen = false"
          class="mb-3 flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 py-3 font-bold text-white"
        >
          <Icon name="lucide:layout-dashboard" class="h-5 w-5" />
          <span>Partner Panel</span>
        </NuxtLink>

        <!-- NAVIGATION LINKS -->
        <div class="space-y-1">
          <NuxtLink
            v-for="item in navItems"
            :key="item.path"
            :to="item.path"
            @click="isOpen = false"
            class="flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-semibold transition"
            :class="isActivePath(item.path)
              ? (isLightText ? 'bg-white/10 text-lime-300' : 'bg-emerald-50 text-[#15803D]')
              : (isLightText ? 'text-white/90 hover:bg-white/10 hover:text-lime-300' : 'text-slate-700 hover:bg-slate-50')"
          >
            <Icon :name="item.icon" class="h-5 w-5 shrink-0" />
            <span>{{ item.label }}</span>
          </NuxtLink>
        </div>

        <!-- MOBILE AUTH -->
        <div
          v-if="!isLoggedIn"
          class="mt-3 border-t pt-3"
          :class="isLightText ? 'border-white/20' : 'border-slate-200'"
        >
          <NuxtLink
            to="/auth"
            @click="isOpen = false"
            class="flex items-center justify-center gap-2 rounded-lg border py-3 font-bold transition"
            :class="isLightText
              ? 'border-white/30 text-white hover:bg-white/10'
              : 'border-slate-300 text-slate-700 hover:bg-slate-50'"
          >
            <Icon name="lucide:log-in" class="h-4 w-4" />
            <span>Sign In</span>
          </NuxtLink>

          <NuxtLink
            to="/auth?mode=register"
            @click="isOpen = false"
            class="mt-2 flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#16A34A] to-[#059669] py-3 font-bold text-white transition hover:from-[#15803D] hover:to-[#047857]"
          >
            <Icon name="lucide:user-plus" class="h-4 w-4" />
            <span>Register</span>
          </NuxtLink>
        </div>

        <!-- MOBILE USER INFO -->
        <div
          v-if="isLoggedIn"
          class="mt-3 border-t pt-3"
          :class="isLightText ? 'border-white/20' : 'border-slate-200'"
        >
          <div class="flex items-center gap-3 px-2 py-3">
            <div
              class="flex h-11 w-11 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#16A34A] to-[#059669]"
            >
              <img
                v-if="userAvatar && !avatarFailed"
                :src="userAvatar"
                :alt="userProfile?.name || 'User'"
                class="h-full w-full object-cover"
                @error="onAvatarError"
              />
              <span v-else class="text-sm font-black text-white">
                {{ userInitials }}
              </span>
            </div>

            <div class="min-w-0">
              <p
                class="truncate text-sm font-bold"
                :class="isLightText ? 'text-white' : 'text-slate-900'"
              >
                {{ userProfile?.name || 'User' }}
              </p>
              <p class="text-xs font-semibold capitalize text-[#16A34A]">
                {{ userProfile?.role || 'User' }}
              </p>
            </div>
          </div>

          <NuxtLink
            :to="profileLink"
            @click="isOpen = false"
            class="flex items-center gap-3 rounded-lg px-4 py-3 font-bold"
            :class="isLightText ? 'text-white hover:bg-white/10' : 'text-slate-700 hover:bg-emerald-50 hover:text-[#16A34A]'"
          >
            <Icon name="lucide:user" class="h-5 w-5" />
            <span>My Profile</span>
          </NuxtLink>

          <button
            type="button"
            @click="handleMobileLogout"
            class="flex w-full items-center gap-3 rounded-lg px-4 py-3 font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
          >
            <Icon name="lucide:log-out" class="h-5 w-5" />
            <span>Sign Out</span>
          </button>
        </div>

        <!-- MOBILE SOCIAL LINKS -->
        <div
          class="mt-4 border-t pt-4"
          :class="isLightText ? 'border-white/20' : 'border-slate-200'"
        >
          <div class="flex items-center justify-between gap-3">
            <span
              class="text-xs font-semibold"
              :class="isLightText ? 'text-slate-400' : 'text-slate-500'"
            >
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
                class="transition hover:text-[#16A34A]"
                :class="isLightText ? 'text-slate-400' : 'text-slate-500'"
              >
                <Icon :name="social.icon" class="h-5 w-5" />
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
import { resolveAvatarUrl } from '~/composables/useUserAvatar'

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
const isDark = ref(false)
const dropdownRef = ref<HTMLElement | null>(null)

const isOnHero = computed(() => props.overlay && !hasPassedHero.value)
const isLightText = computed(() => isOnHero.value || isDark.value)
const isAuthRoute = computed(
  () => route.path === '/auth' || route.path.startsWith('/auth/')
)

const navClass = computed(() => {
  if (props.overlay && !isScrolled.value) {
    return 'bg-transparent transition-all duration-300'
  }

  if (props.overlay && !hasPassedHero.value) {
    return 'border-b border-white/10 bg-slate-950/55 backdrop-blur-xl transition-all duration-300'
  }

  if (isDark.value) {
    return 'border-b border-slate-800 bg-slate-900/95 shadow-[0_4px_20px_-6px_rgba(0,0,0,0.45)] backdrop-blur-md transition-all duration-300'
  }

  return 'border-b border-slate-200/80 bg-white/95 shadow-[0_4px_20px_-6px_rgba(6,78,59,0.12)] backdrop-blur-md transition-all duration-300'
})

/* LIGHT / NIGHT MODE */
const applyTheme = (dark: boolean) => {
  isDark.value = dark
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', dark)
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
  }
}

const toggleDarkMode = () => {
  const next = !isDark.value
  applyTheme(next)
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('theme', next ? 'dark' : 'light')
  }
}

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
const avatarFailed = ref(false)

const userAvatar = computed(() => {
  const raw =
    userProfile.value?.avatar_url ||
    userProfile.value?.avatar ||
    userProfile.value?.profile_photo_url ||
    ''
  return resolveAvatarUrl(raw, config.public.apiBase, authStore.avatarVersion)
})

watch(userAvatar, () => {
  avatarFailed.value = false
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

const onAvatarError = () => {
  avatarFailed.value = true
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

  if (isLightText.value) {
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

  // Restore saved theme or follow system preference
  const savedTheme = localStorage.getItem('theme')
  if (savedTheme === 'dark') {
    applyTheme(true)
  } else if (savedTheme === 'light') {
    applyTheme(false)
  } else {
    applyTheme(window.matchMedia('(prefers-color-scheme: dark)').matches)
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

<!-- GLOBAL FULL-PAGE DARK MODE STYLES (unscoped so it affects all pages) -->
<style>
html.dark,
html.dark body {
  background-color: #0b1120 !important;
  color: #f1f5f9 !important;
}

/* Light surfaces -> Dark surfaces across the entire page */
html.dark .bg-white,
html.dark .bg-\[\#f7faf8\],
html.dark .bg-\[\#f0f5f2\] {
  background-color: #111827 !important;
}

html.dark .bg-slate-50,
html.dark .bg-slate-100,
html.dark .bg-gray-50,
html.dark .bg-gray-100 {
  background-color: #1e293b !important;
}

/* Text colors */
html.dark .text-slate-900,
html.dark .text-slate-800,
html.dark .text-gray-900,
html.dark .text-gray-800 {
  color: #f8fafc !important;
}

html.dark .text-slate-700,
html.dark .text-slate-600,
html.dark .text-gray-700,
html.dark .text-gray-600 {
  color: #cbd5e1 !important;
}

html.dark .text-slate-500,
html.dark .text-slate-400,
html.dark .text-gray-500 {
  color: #94a3b8 !important;
}

/* Borders & Dividers */
html.dark .border-slate-200,
html.dark .border-slate-100,
html.dark .border-slate-300,
html.dark .border-gray-200,
html.dark .border-gray-100 {
  border-color: #1e293b !important;
}

html.dark .bg-slate-100.h-px,
html.dark .bg-slate-200.h-px {
  background-color: #334155 !important;
}

/* Form inputs & selects */
html.dark input,
html.dark select,
html.dark textarea {
  color: #f8fafc;
}

html.dark input::placeholder,
html.dark textarea::placeholder {
  color: #64748b;
}

/* Smooth transition for the whole site */
body,
section,
article,
header,
footer,
main {
  transition: background-color 0.25s ease, color 0.25s ease, border-color 0.25s ease;
}
</style>