<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useAuthStore } from '~/stores/auth'
import HomePage from '~/pages/index.vue'

definePageMeta({
  layout: false,
})

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const isDrawerOpen = ref(false)
let closeTimer: ReturnType<typeof setTimeout> | null = null
let isAuthenticating = false

const initialMode = computed<'login' | 'register'>(() =>
  route.query.mode === 'register' ? 'register' : 'login'
)

const redirectTarget = computed(() =>
  typeof route.query.redirect === 'string' ? route.query.redirect : ''
)

const dashboardLink = computed(() => {
  const role = String(authStore.user?.role || '')
    .trim()
    .toLowerCase()

  if (role === 'admin') return '/admin'
  if (role === 'partner' || role === 'owner') return '/partner'

  return '/'
})

const resolveRedirect = (): string => {
  const redirect = redirectTarget.value

  // Prevent external redirects
  if (
    typeof redirect === 'string' &&
    redirect.startsWith('/') &&
    !redirect.startsWith('//')
  ) {
    return redirect
  }

  return dashboardLink.value
}

const clearCloseTimer = () => {
  if (closeTimer) {
    clearTimeout(closeTimer)
    closeTimer = null
  }
}

onMounted(() => {
  authStore.init()

  if (authStore.token) {
    router.replace(resolveRedirect())
    return
  }

  requestAnimationFrame(() => {
    isDrawerOpen.value = true
  })
})

onBeforeUnmount(() => {
  clearCloseTimer()
})

const handleAuthenticated = () => {
  isAuthenticating = true
  clearCloseTimer()
}

const handleClose = () => {
  if (isAuthenticating) return

  isDrawerOpen.value = false
  clearCloseTimer()
  closeTimer = setTimeout(() => {
    router.replace('/')
  }, 220)
}
</script>

<template>
  <div class="relative min-h-screen w-full overflow-x-hidden bg-[#07150f]">
    <div
      :aria-hidden="isDrawerOpen"
      :inert="isDrawerOpen"
      class="min-h-screen w-full"
    >
      <HomePage />
      <Footer />
    </div>

    <AuthDrawer
      v-model="isDrawerOpen"
      :initial-mode="initialMode"
      :redirect-to="redirectTarget"
      @authenticated="handleAuthenticated"
      @close="handleClose"
    />
  </div>
</template>
