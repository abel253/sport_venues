import { buildApiUrl } from '../config/api.config'
import { normalizeApiError } from '../errors/error-handler'
import type {
  HttpClientConfig,
  HttpMethod,
  HttpRequestOptions,
  IHttpClient,
} from './http.types'

/**
 * Nuxt-native ($fetch) typed HTTP client.
 * Centralizes auth headers, base URL resolution, and error normalization.
 */
export function createHttpClient(config: HttpClientConfig): IHttpClient {
  const defaultTimeout = config.defaultTimeout ?? 30_000

  async function request<T = unknown>(
    method: HttpMethod,
    path: string,
    body?: unknown,
    options: HttpRequestOptions = {},
  ): Promise<T> {
    const url = buildApiUrl(path, config.getBaseUrl())
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...(options.headers || {}),
    }

    if (!options.skipAuth && config.getToken) {
      const token = config.getToken()
      if (token && !headers.Authorization) {
        headers.Authorization = `Bearer ${token}`
      }
    }

    try {
      const fetchOptions: Record<string, unknown> = {
        method,
        headers,
        query: options.query ?? options.params,
        timeout: options.timeout ?? defaultTimeout,
      }

      if (body !== undefined && method !== 'GET' && method !== 'DELETE') {
        fetchOptions.body = body
      }

      if (options.responseType) {
        fetchOptions.responseType = options.responseType
      }

      return (await $fetch(url, fetchOptions as any)) as T
    } catch (error) {
      const normalized = normalizeApiError(error)
      if (normalized.status === 401 && config.onUnauthorized) {
        config.onUnauthorized()
      }
      throw normalized
    }
  }

  return {
    request,
    get: <T = unknown>(path: string, options?: HttpRequestOptions) =>
      request<T>('GET', path, undefined, options),
    post: <T = unknown>(path: string, body?: unknown, options?: HttpRequestOptions) =>
      request<T>('POST', path, body, options),
    put: <T = unknown>(path: string, body?: unknown, options?: HttpRequestOptions) =>
      request<T>('PUT', path, body, options),
    patch: <T = unknown>(path: string, body?: unknown, options?: HttpRequestOptions) =>
      request<T>('PATCH', path, body, options),
    delete: <T = unknown>(path: string, options?: HttpRequestOptions) =>
      request<T>('DELETE', path, undefined, options),
  }
}
