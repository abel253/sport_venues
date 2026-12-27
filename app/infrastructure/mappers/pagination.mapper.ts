import type { PaginatedResult } from '../../domain/shared/pagination.types'

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

/**
 * Unwraps a single object or nested payload from a Laravel API response envelope
 * using runtime checks, preserving fallback to the original response.
 */
export function unwrapEnvelope<T>(
  response: unknown,
  keys: readonly string[] = ['data'],
): T | null {
  if (response === null || response === undefined) return null
  if (!isRecord(response)) return response as T

  for (const key of keys) {
    const candidate = response[key]
    if (candidate !== undefined && candidate !== null) {
      if (isRecord(candidate) && 'data' in candidate && isRecord(candidate.data) && key === 'data') {
        return candidate as T
      }
      return candidate as T
    }
  }

  return response as T
}

export function extractListFromEnvelope<T>(response: unknown): T[] {
  if (Array.isArray(response)) return response as T[]
  if (!isRecord(response)) return []

  if (Array.isArray(response.data)) return response.data as T[]
  if (isRecord(response.data) && Array.isArray(response.data.data)) {
    return response.data.data as T[]
  }
  if (Array.isArray(response.venues)) return response.venues as T[]
  if (Array.isArray(response.bookings)) return response.bookings as T[]
  if (Array.isArray(response.notifications)) return response.notifications as T[]
  return []
}

export function toPaginatedResult<TDto, TEntity>(
  response: unknown,
  mapper: (dto: TDto) => TEntity,
): PaginatedResult<TEntity> {
  const rawItems = extractListFromEnvelope<TDto>(response)
  const env = isRecord(response) ? response : {}
  const metaSrc = isRecord(env.meta) ? env.meta : isRecord(env.data) ? env.data : env

  return {
    items: rawItems.map(mapper),
    meta: {
      currentPage: Number(metaSrc.current_page ?? 1),
      lastPage: Number(metaSrc.last_page ?? 1),
      perPage: Number(metaSrc.per_page ?? (rawItems.length || 15)),
      total: Number(metaSrc.total ?? rawItems.length),
    },
  }
}
