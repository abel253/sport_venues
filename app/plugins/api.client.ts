import { createUseCases } from '~/application/index'
import { authStorage } from '~/core/auth/auth-storage'
import { normalizeApiBase } from '~/core/config/api.config'
import { createHttpClient } from '~/core/http/http-client'
import { createRepositories } from '~/infrastructure/index'

/**
 * Provides a single Nuxt-native ($fetch) HTTP client and DI composition root:
 * - `$http`: Clean Architecture typed client returning `T` directly.
 * - `$repositories`: Infrastructure repository implementations.
 * - `$useCases`: Application layer use cases.
 */
export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig()
  const getApiBase = () => normalizeApiBase(String(config.public.apiBase || ''))

  const http = createHttpClient({
    getBaseUrl: getApiBase,
    getToken: () => authStorage.readToken(),
    onUnauthorized: () => {
      authStorage.clear()
      if (import.meta.client) {
        const tokenCookie = useCookie<string | null>('auth_token')
        tokenCookie.value = null
      }
    },
    defaultTimeout: 30_000,
  })

  const repositories = createRepositories(http, getApiBase())
  const useCases = createUseCases(repositories)

  return {
    provide: {
      http,
      repositories,
      useCases,
    },
  }
})
