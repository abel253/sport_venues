import { defineStore } from 'pinia'
import { authStorage } from '~/core/auth/auth-storage'
import { buildApiUrl } from '~/core/config/api.config'
import { ApiError } from '~/core/errors/api-error'
import type { UserEntity } from '~/domain/auth/user.entity'
import type { RegistrationAccountType } from '~/domain/auth/auth.types'
import { useBookingsStore } from './bookings'
import { useNotificationsStore } from './notifications'

/**
 * Store user shape: extends clean Domain UserEntity while preserving
 * snake_case aliases read by legacy presentation pages until Phase 5.
 */
export interface AuthStoreUser extends Partial<UserEntity> {
  id: number | string
  name: string
  email: string
  role: UserEntity['role']
  phone?: string | null
  phone_number?: string | null
  avatar?: string | null
  avatar_url?: string | null
  profile_photo_url?: string | null
  verification_status?: string | null
  rejection_reason?: string | null
  email_verified_at?: string | null
  email_verified?: boolean
  created_at?: string | null
}

function toStoreUser(entity: UserEntity): AuthStoreUser {
  return {
    ...entity,
    phone: entity.phoneNumber ?? null,
    phone_number: entity.phoneNumber ?? null,
    avatar: entity.avatarUrl ?? null,
    avatar_url: entity.avatarUrl ?? null,
    verification_status: entity.verificationStatus ?? null,
    rejection_reason: entity.rejectionReason ?? null,
    email_verified_at: entity.emailVerifiedAt ?? null,
    created_at: entity.createdAt ?? null,
  }
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null as AuthStoreUser | null,
    token: null as string | null,
    tempEmail: '',
    tempPhone: '',
    tempName: '',
    tempPassword: '',
    tempAccountType: null as RegistrationAccountType | null,
    googleLoading: false,
    avatarVersion: 0,
  }),

  getters: {
    isLoggedIn: (state) => !!state.token,
    isAdmin: (state) => String(state.user?.role || '').toLowerCase() === 'admin',
    isPartner: (state) => {
      const role = String(state.user?.role || '').toLowerCase()
      return role === 'partner' || role === 'owner'
    },
  },

  actions: {
    getApiUrl(path: string): string {
      const config = useRuntimeConfig()
      return buildApiUrl(path, String(config.public.apiBase || ''))
    },

    saveAuth(token: string, user: AuthStoreUser | null) {
      this.token = token
      this.user = user

      if (import.meta.client) {
        authStorage.writeSession(token, user, user?.role || 'user')

        const cookie = useCookie<string | null>('auth_token', {
          maxAge: 60 * 60 * 24 * 7,
          path: '/',
          sameSite: 'lax',
        })
        cookie.value = token

        const roleState = useState<string | null>('userRole')
        roleState.value = user?.role || 'user'
      }
    },

    async register(payload: FormData | Record<string, unknown>) {
      const { $useCases } = useNuxtApp()
      const result = await $useCases.auth.register.execute(payload)
      return result.raw ?? result
    },

    async updateProfile(payload: FormData | Record<string, unknown>) {
      const { $useCases } = useNuxtApp()
      return await $useCases.auth.updateProfile(payload)
    },

    async login(payload: { email: string; password: string }) {
      const { $useCases } = useNuxtApp()
      try {
        const result = await $useCases.auth.login.execute(payload)
        if (result.success && result.session?.token) {
          const mappedUser = result.session.user ? toStoreUser(result.session.user) : null
          this.saveAuth(result.session.token, mappedUser)
        }
        return {
          success: result.success,
          message: result.message,
          next_screen: result.nextScreen,
          data: {
            token: result.session?.token,
            user: this.user,
            role: this.user?.role,
          },
        }
      } catch (error: unknown) {
        if (error instanceof ApiError) {
          if (error.status === 404) {
            throw { message: 'user not found ፤ please first register' }
          }
          if (error.status === 401) {
            throw { message: 'invalid credintial' }
          }
          throw { message: error.message }
        }
        throw { message: 'server error!' }
      }
    },

    async signInWithGoogle(): Promise<{
      success: boolean
      message: string
      nextScreen?: 'home' | 'complete_profile'
    }> {
      if (!import.meta.client) {
        return { success: false, message: 'Google Sign-In is client-only' }
      }

      this.googleLoading = true

      try {
        const config = useRuntimeConfig()
        const expectedOrigin = String(config.public.frontendOrigin || '').replace(/\/$/, '')
        const popupUrl = this.getApiUrl('/auth/google/redirect?origin=web')

        const popup = window.open(
          popupUrl,
          'google-oauth',
          'width=500,height=650,left=200,top=100',
        )

        if (!popup) {
          throw new Error('Popup blocked. Please allow popups for this site.')
        }

        const result = await new Promise<{
          token: string
          user: AuthStoreUser | null
          next_screen: 'home' | 'complete_profile'
        }>((resolve, reject) => {
          const timeout = setTimeout(() => {
            window.removeEventListener('message', onMessage)
            reject(new Error('Google Sign-In timed out'))
          }, 120_000)

          const onMessage = (event: MessageEvent) => {
            if (event.origin !== expectedOrigin) return
            if (event.data?.type !== 'google-oauth-success') return

            clearTimeout(timeout)
            window.removeEventListener('message', onMessage)

            if (event.data.error) {
              reject(new Error(event.data.error))
              return
            }

            resolve({
              token: event.data.token,
              user: event.data.user,
              next_screen: event.data.next_screen || 'home',
            })
          }

          window.addEventListener('message', onMessage)
        })

        this.saveAuth(result.token, result.user)

        return {
          success: true,
          message: 'Signed in with Google',
          nextScreen: result.next_screen,
        }
      } catch (e: unknown) {
        const raw = e instanceof Error ? e.message : String(e || '')
        return {
          success: false,
          message: raw || 'Google Sign-In failed',
        }
      } finally {
        this.googleLoading = false
      }
    },

    async sendOTP(payload: { email: string; phone: string; name?: string }) {
      const { $useCases } = useNuxtApp()
      try {
        const result = await $useCases.auth.sendOtp.execute({
          email: payload.email,
          phone: payload.phone,
        })
        this.tempEmail = payload.email
        this.tempPhone = payload.phone
        this.tempName = payload.name?.trim() || ''
        return {
          success: result.success,
          message: result.message,
          next_screen: result.nextScreen,
        }
      } catch (error: unknown) {
        if (error instanceof ApiError) {
          throw { message: error.message }
        }
        throw { message: 'Failed to send OTP' }
      }
    },

    async verifyOTP(email: string, otp: string) {
      const { $useCases } = useNuxtApp()
      const result = await $useCases.auth.verifyOtp.execute({ email, otp })

      if (result.success && result.session?.token) {
        const mappedUser = result.session.user ? toStoreUser(result.session.user) : null
        this.saveAuth(result.session.token, mappedUser)
      }

      return {
        success: result.success,
        message: result.message,
        next_screen: result.nextScreen,
        data: {
          token: result.session?.token,
          user: this.user,
        },
      }
    },

    async completeProfile(payload: {
      name: string
      password: string
      password_confirmation: string
    }) {
      const { $useCases } = useNuxtApp()
      const result = await $useCases.auth.completeProfile.execute(payload)

      if (result.success) {
        const nextToken = result.session?.token || this.token
        const nextUser = result.session?.user ? toStoreUser(result.session.user) : this.user
        if (nextToken) {
          this.saveAuth(nextToken, nextUser)
        }
      }

      return {
        success: result.success,
        message: result.message,
        data: {
          token: result.session?.token || this.token,
          user: this.user,
        },
      }
    },

    async forgotPassword(payload: { email: string }) {
      const { $http } = useNuxtApp()
      return await $http.post('/auth/forgot-password', payload, { skipAuth: true })
    },

    async resetPassword(payload: {
      email: string
      otp: string
      password: string
      password_confirmation: string
    }) {
      const { $http } = useNuxtApp()
      return await $http.post('/auth/reset-password', payload, { skipAuth: true })
    },

    setUser(user: Partial<AuthStoreUser> | null, bustAvatarCache = false) {
      if (!user) return
      this.user = { ...(this.user || {}), ...user } as AuthStoreUser
      if (bustAvatarCache) {
        this.avatarVersion = Date.now()
      }
      if (import.meta.client) {
        authStorage.writeUser(this.user, this.user?.role)
        if (this.user?.role) {
          const roleState = useState<string | null>('userRole')
          roleState.value = this.user.role
        }
      }
    },

    async fetchUser(): Promise<AuthStoreUser | null> {
      if (!import.meta.client) return null
      if (!this.token) this.init()
      if (!this.token) return null

      const { $useCases } = useNuxtApp()
      try {
        const entity = await $useCases.auth.getCurrentUser.execute()
        if (entity) {
          const mapped = toStoreUser(entity)
          this.user = mapped
          authStorage.writeUser(mapped, mapped.role)
          return mapped
        }
        return null
      } catch (error: unknown) {
        if (error instanceof ApiError && error.status === 401) {
          this.logout()
        }
        return null
      }
    },

    init() {
      if (!import.meta.client) return

      const snapshot = authStorage.readSnapshot()
      let token = snapshot.token

      if (!token) {
        const cookie = useCookie<string | null>('auth_token')
        if (cookie.value) token = cookie.value
      }

      if (token) this.token = token

      if (snapshot.userJson) {
        try {
          this.user = JSON.parse(snapshot.userJson) as AuthStoreUser
        } catch {
          this.user = null
        }
      }

      if (snapshot.role) {
        const roleState = useState<string | null>('userRole')
        roleState.value = snapshot.role
      }
    },

    logout() {
      this.token = null
      this.user = null
      this.tempEmail = ''
      this.tempPhone = ''
      this.tempName = ''
      this.tempPassword = ''
      this.tempAccountType = null

      if (import.meta.client) {
        authStorage.clear()

        const cookie = useCookie<string | null>('auth_token')
        cookie.value = null

        const roleState = useState<string | null>('userRole')
        roleState.value = null
      }

      // Reset user-scoped Pinia stores and global states to prevent stale data across account switches
      useBookingsStore().reset()
      useNotificationsStore().reset()
      useState('app_notifications', () => []).value = []
      useState('app_notifications_unread', () => 0).value = 0
      useState('admin-unread-messages', () => 0).value = 0
      useState('partner-booking-count', () => 0).value = 0
    },
  },
})
