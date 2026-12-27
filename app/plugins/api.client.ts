import { createUseCases } from '~/application/index'
import { authStorage } from '~/core/auth/auth-storage'
import { normalizeApiBase } from '~/core/config/api.config'
import { createHttpClient } from '~/core/http/http-client'
import type { HttpRequestOptions } from '~/core/http/http.types'
import { createRepositories } from '~/infrastructure/index'

interface LegacyAxiosRequestConfig {
  params?: Record<string, unknown>
  headers?: Record<string, string>
  timeout?: number
}

/**
 * Provides a single Nuxt-native ($fetch) HTTP client and DI composition root:
 * - `$http`: Clean Architecture typed client returning `T` directly.
 * - `$repositories`: Infrastructure repository implementations.
 * - `$useCases`: Application layer use cases.
 * - `$api`: Backward-compatible adapter returning `{ data: T }` for legacy `services/*.ts`.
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

  const toOptions = (cfg?: LegacyAxiosRequestConfig): HttpRequestOptions | undefined =>
    cfg
      ? { params: cfg.params, headers: cfg.headers, timeout: cfg.timeout }
      : undefined

  const api = {
    get: async <T = any>(path: string, cfg?: LegacyAxiosRequestConfig) => ({
      data: await http.get<T>(path, toOptions(cfg)),
    }),
    post: async <T = any>(path: string, body?: unknown, cfg?: LegacyAxiosRequestConfig) => ({
      data: await http.post<T>(path, body, toOptions(cfg)),
    }),
    put: async <T = any>(path: string, body?: unknown, cfg?: LegacyAxiosRequestConfig) => ({
      data: await http.put<T>(path, body, toOptions(cfg)),
    }),
    patch: async <T = any>(path: string, body?: unknown, cfg?: LegacyAxiosRequestConfig) => ({
      data: await http.patch<T>(path, body, toOptions(cfg)),
    }),
    delete: async <T = any>(path: string, cfg?: LegacyAxiosRequestConfig) => ({
      data: await http.delete<T>(path, toOptions(cfg)),
    }),
  }

  const repositories = createRepositories(http, getApiBase())
  const useCases = createUseCases(repositories)

  return {
    provide: {
      http,
      repositories,
      useCases,
      api,
    },
  }
})
