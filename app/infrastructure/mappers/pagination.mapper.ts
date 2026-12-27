import type { PaginatedResult } from '../../domain/shared/pagination.types'

export function extractListFromEnvelope<T>(response: unknown): T[] {
  if (Array.isArray(response)) return response as T[]
  if (!response || typeof response !== 'object') return []

  const env = response as Record<string, any>
  if (Array.isArray(env.data)) return env.data as T[]
  if (Array.isArray(env.data?.data)) return env.data.data as T[]
  if (Array.isArray(env.venues)) return env.venues as T[]
  if (Array.isArray(env.bookings)) return env.bookings as T[]
  if (Array.isArray(env.notifications)) return env.notifications as T[]
  return []
}

export function toPaginatedResult<TDto, TEntity>(
  response: unknown,
  mapper: (dto: TDto) => TEntity,
): PaginatedResult<TEntity> {
  const rawItems = extractListFromEnvelope<TDto>(response)
  const env = (response && typeof response === 'object' ? response : {}) as Record<string, any>
  const metaSrc = env.meta ?? env.data ?? env

  return {
    items: rawItems.map(mapper),
    meta: {
      currentPage: Number(metaSrc?.current_page ?? 1),
      lastPage: Number(metaSrc?.last_page ?? 1),
      perPage: Number(metaSrc?.per_page ?? (rawItems.length || 15)),
      total: Number(metaSrc?.total ?? rawItems.length),
    },
  }
}
