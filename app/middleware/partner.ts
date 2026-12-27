import { isPartnerApproved, isPartnerRole } from '~/utils/accountRoles'

export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server) return

  const authStore = useAuthStore()
  authStore.init()
  if (!authStore.token) {
    return navigateTo({ path: '/auth', query: { redirect: to.fullPath } })
  }

  if (!authStore.user?.role) await authStore.fetchUser()
  if (!isPartnerRole(authStore.user?.role)) {
    return navigateTo('/')
  }

  if (!isPartnerApproved(authStore.user)) {
    return navigateTo('/partner-verification')
  }
})