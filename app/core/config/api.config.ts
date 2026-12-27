export const DEFAULT_API_BASE = 'https://combolojo.etsgood.com/api'

/**
 * Normalizes an API base URL so it has no trailing slash and always ends with `/api`.
 */
export function normalizeApiBase(rawBase?: string | null): string {
  const cleaned = String(rawBase || DEFAULT_API_BASE).trim().replace(/\/+$/, '')
  if (!cleaned) return DEFAULT_API_BASE
  return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`
}

/**
 * Returns the backend origin (without `/api`) for resolving asset/storage URLs.
 */
export function getApiOrigin(rawBase?: string | null): string {
  return normalizeApiBase(rawBase).replace(/\/api\/?$/, '')
}

/**
 * Builds a full API endpoint URL from a normalized base and relative path.
 */
export function buildApiUrl(path: string, rawBase?: string | null): string {
  const base = normalizeApiBase(rawBase)
  const cleanPath = path.startsWith('/') ? path : `/${path}`
  return `${base}${cleanPath}`
}
