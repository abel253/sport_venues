import { getApiOrigin } from './api.config'

/**
 * Resolves a backend storage path or absolute URL into a browser-loadable URL.
 */
export function resolveStorageUrl(
  rawPath?: string | null,
  rawApiBase?: string | null,
): string | null {
  if (!rawPath || typeof rawPath !== 'string') return null
  const trimmed = rawPath.trim()
  if (!trimmed) return null

  if (/^(https?:|data:|blob:)/i.test(trimmed)) {
    return trimmed
  }

  const origin = getApiOrigin(rawApiBase)
  const clean = trimmed.replace(/^\/+/, '')
  if (clean.startsWith('storage/')) {
    return `${origin}/${clean}`
  }

  return `${origin}/storage/${clean}`
}

/**
 * Appends a cache-busting query parameter when a version number is provided.
 */
export function withCacheBust(url: string | null, version?: number): string | null {
  if (!url) return null
  if (!version || version <= 0 || url.startsWith('data:') || url.startsWith('blob:')) {
    return url
  }
  const separator = url.includes('?') ? '&' : '?'
  return `${url}${separator}t=${version}`
}
