// middleware/auth.ts
import {
  getAccountLandingPath,
  isPartnerApproved,
  isPartnerRole,
} from '~/utils/accountRoles'
import { getInternalRedirect } from '~/utils/internalRedirect'

export default defineNuxtRouteMiddleware(async (to, from) => {
  // ✅ SSR ላይ skip
  if (import.meta.server) return

  const authStore = useAuthStore()

  // ✅ 1. Store ን initialize (token ከ localStorage/cookie ይመጣል)
  authStore.init()

  // ✅ 2. Token ን ከ STORE አንብብ
  let token = authStore.token

  // ✅ 3. Token አለ ግን user ከሌለ → user ን ከ API አምጣ
  if (token && !authStore.user?.role) {
    try {
      await authStore.fetchUser?.()
    } catch {
      // fetchUser ሳይሳካ → token ጠፍቷል
      authStore.logout?.()
      token = null
    }
  }

  // Public routes
  const publicRoutes = ['/auth', '/auth/login', '/auth/register', '/auth/otp', '/']
  const isPublicRoute =
    publicRoutes.includes(to.path) || to.path.startsWith('/auth/')

  // ═══════════════════════════════════════════
  // NOT authenticated → redirect to login
  // ═══════════════════════════════════════════
  if (!token && !isPublicRoute) {
    return navigateTo({
      path: '/auth',
      query: { redirect: to.fullPath },
    })
  }

  // ═══════════════════════════════════════════
  // Authenticated → don't show auth pages
  // ═══════════════════════════════════════════
  if (token && isPublicRoute && to.path !== '/') {
    return navigateTo(
      getAccountLandingPath(authStore.user, getInternalRedirect(to.query.redirect)),
    )
  }

  // ═══════════════════════════════════════════
  // Admin routes — admin only
  // ═══════════════════════════════════════════
  if (to.path.startsWith('/admin')) {
    if (!token) {
      return navigateTo({
        path: '/auth',
        query: { redirect: to.fullPath },
      })
    }

    const role = String(authStore.user?.role || '').trim().toLowerCase()
    if (role !== 'admin') {
      return navigateTo('/')
    }
  }

  // ═══════════════════════════════════════════
  // Partner routes — partner/owner only
  // ═══════════════════════════════════════════
  if (to.path === '/partner' || to.path.startsWith('/partner/')) {
    if (!token) {
      return navigateTo({
        path: '/auth',
        query: { redirect: to.fullPath },
      })
    }

    if (!isPartnerRole(authStore.user?.role)) {
      return navigateTo('/')
    }

    if (!isPartnerApproved(authStore.user)) {
      return navigateTo('/partner-verification')
    }
  }

  if (to.path === '/partner-verification') {
    if (!isPartnerRole(authStore.user?.role)) return navigateTo('/')
    if (isPartnerApproved(authStore.user)) return navigateTo('/partner')
  }
})