<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useAuthStore } from '~/stores/auth'
import HomePage from '~/pages/index.vue'
import { getInternalRedirect } from '~/utils/internalRedirect'
import { getAccountLandingPath } from '~/utils/accountRoles'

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

const redirectTarget = computed(() => getInternalRedirect(route.query.redirect) || '')

const resolveRedirect = (): string => {
  return getAccountLandingPath(authStore.user, redirectTarget.value)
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
