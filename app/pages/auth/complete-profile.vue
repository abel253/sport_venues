<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '~/stores/auth'

definePageMeta({
  layout: false,
})

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const isDrawerOpen = ref(false)
const initialMode = computed(() =>
  route.query.mode === 'register' ? 'register' : 'login'
)

const resolveDashboard = () => {
  const role = String(authStore.user?.role || '')
    .trim()
    .toLowerCase()

  if (role === 'admin') return '/admin'
  if (role === 'partner' || role === 'owner') return '/partner'
  return '/'
}

onMounted(() => {
  authStore.init()

  if (authStore.token) {
    const redirect = route.query.redirect
    if (
      typeof redirect === 'string' &&
      redirect.startsWith('/') &&
      !redirect.startsWith('//')
    ) {
      router.replace(redirect)
    } else {
      router.replace(resolveDashboard())
    }
    return
  }

  // Trigger slide-in transition on mount
  requestAnimationFrame(() => {
    isDrawerOpen.value = true
  })
})

const handleClose = () => {
  isDrawerOpen.value = false
  setTimeout(() => {
    if (import.meta.client && window.history.length > 1) {
      router.back()
    } else {
      router.replace('/')
    }
  }, 220)
}
</script>

<template>
  <main class="min-h-screen bg-[#070c14]">
    <AuthDrawer
      v-model="isDrawerOpen"
      :initial-mode="initialMode"
      @close="handleClose"
    />
  </main>
</template>