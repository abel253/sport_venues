<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import {
  useNotifications,
  type AppNotification,
  type NotificationType,
} from '~/composables/useNotifications'
import { useAuthStore } from '~/stores/auth'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const {
  notifications,
  unreadCount,
  loading,
  fetchNotifications,
  markAsRead,
  markAllAsRead,
  formatRelativeTime,
} = useNotifications()

const isOpen = ref(false)
const containerRef = ref<HTMLElement | null>(null)
let pollTimer: ReturnType<typeof setInterval> | null = null

const badgeMeta: Record<NotificationType, { label: string; icon: string; badgeClass: string; iconClass: string }> = {
  contact: {
    label: 'Contact Feedback',
    icon: 'lucide:mail',
    badgeClass: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
    iconClass: 'bg-sky-100 text-sky-600 dark:bg-sky-500/20 dark:text-sky-300',
  },
  admin_reply: {
    label: 'Admin Reply',
    icon: 'lucide:message-square-reply',
    badgeClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
    iconClass: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
  approval: {
    label: 'Approval',
    icon: 'lucide:shield-check',
    badgeClass: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
    iconClass: 'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300',
  },
  booking: {
    label: 'Booking',
    icon: 'lucide:calendar-check',
    badgeClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
    iconClass: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
  system: {
    label: 'System',
    icon: 'lucide:bell-ring',
    badgeClass: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    iconClass: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  },
}

const toggleOpen = () => {
  isOpen.value = !isOpen.value
  if (isOpen.value) {
    fetchNotifications()
  }
}

const handleClickNotification = async (item: AppNotification) => {
  isOpen.value = false
  await markAsRead(item)
  if (item.url) {
    await router.push(item.url)
  }
}

const handleMarkAll = async () => {
  await markAllAsRead()
}

const handleOutsideClick = (event: MouseEvent) => {
  if (containerRef.value && !containerRef.value.contains(event.target as Node)) {
    isOpen.value = false
  }
}

const handleWindowFocus = () => {
  if (authStore.token) {
    fetchNotifications()
  }
}

watch(
  () => route.fullPath,
  () => {
    isOpen.value = false
    if (authStore.token) {
      fetchNotifications()
    }
  }
)

onMounted(() => {
  if (authStore.token) {
    fetchNotifications()
  }
  document.addEventListener('click', handleOutsideClick)
  window.addEventListener('focus', handleWindowFocus)
  pollTimer = setInterval(() => {
    if (authStore.token) {
      fetchNotifications()
    }
  }, 45000)
})

onUnmounted(() => {
  document.removeEventListener('click', handleOutsideClick)
  window.removeEventListener('focus', handleWindowFocus)
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
})
</script>

<template>
  <div ref="containerRef" class="relative">
    <button
      type="button"
      class="relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
      title="Notifications"
      aria-label="Notifications"
      :aria-expanded="isOpen"
      @click="toggleOpen"
    >
      <Icon name="lucide:bell" class="h-5 w-5" />
      <span
        v-if="unreadCount > 0"
        class="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-black leading-none text-white ring-2 ring-white dark:ring-[#0d1421]"
      >
        {{ unreadCount > 99 ? '99+' : unreadCount }}
      </span>
    </button>

    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="translate-y-1 scale-95 opacity-0"
      enter-to-class="translate-y-0 scale-100 opacity-100"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="translate-y-0 scale-100 opacity-100"
      leave-to-class="translate-y-1 scale-95 opacity-0"
    >
      <div
        v-if="isOpen"
        class="absolute right-0 z-50 mt-2.5 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0d1421] sm:w-96"
      >
        <!-- Header -->
        <div class="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
          <div class="flex items-center gap-2">
            <h3 class="text-sm font-black text-slate-900 dark:text-white">
              Notifications
            </h3>
            <span
              v-if="unreadCount > 0"
              class="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-black text-red-600 dark:bg-red-500/15 dark:text-red-400"
            >
              {{ unreadCount }} unread
            </span>
          </div>

          <button
            v-if="unreadCount > 0"
            type="button"
            class="text-xs font-bold text-emerald-600 transition hover:text-emerald-700 hover:underline dark:text-emerald-400"
            @click="handleMarkAll"
          >
            Mark all as read
          </button>
        </div>

        <!-- Body -->
        <div class="max-h-96 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          <div
            v-if="loading && notifications.length === 0"
            class="px-4 py-8 text-center text-xs font-medium text-slate-400"
          >
            Loading notifications...
          </div>

          <div
            v-else-if="notifications.length === 0"
            class="px-4 py-10 text-center"
          >
            <div class="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
              <Icon name="lucide:bell-off" class="h-5 w-5" />
            </div>
            <p class="mt-3 text-xs font-bold text-slate-700 dark:text-slate-200">
              You're all caught up
            </p>
            <p class="mt-1 text-[11px] text-slate-400">
              No unread notifications right now.
            </p>
          </div>

          <button
            v-for="item in notifications"
            :key="item.id"
            type="button"
            class="flex w-full items-start gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60"
            @click="handleClickNotification(item)"
          >
            <span
              class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
              :class="badgeMeta[item.type].iconClass"
            >
              <Icon :name="badgeMeta[item.type].icon" class="h-4 w-4" />
            </span>

            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-2">
                <span
                  class="rounded-md px-1.5 py-0.5 text-[10px] font-bold"
                  :class="badgeMeta[item.type].badgeClass"
                >
                  {{ badgeMeta[item.type].label }}
                </span>
                <span class="shrink-0 text-[10px] font-medium text-slate-400">
                  {{ formatRelativeTime(item.created_at) }}
                </span>
              </div>

              <p class="mt-1 truncate text-xs font-bold text-slate-900 dark:text-white">
                {{ item.title }}
              </p>
              <p class="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                {{ item.message }}
              </p>
            </div>
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>
