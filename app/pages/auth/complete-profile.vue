<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '~/stores/auth'
import { getInternalRedirect } from '~/utils/internalRedirect'
import { getAccountLandingPath } from '~/utils/accountRoles'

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
const redirectTarget = computed(() => getInternalRedirect(route.query.redirect) || '')

onMounted(() => {
  authStore.init()

  if (authStore.token) {
    router.replace(getAccountLandingPath(authStore.user, redirectTarget.value))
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
      :redirect-to="redirectTarget"
      @close="handleClose"
    />
  </main>
</template>