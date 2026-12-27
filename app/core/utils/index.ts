export function isClientEnvironment(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined'
}

/**
 * Safely parses arrays, JSON-encoded arrays, or comma-separated strings into string[].
 */
export function parseStringList(value: unknown): string[] {
  if (!value) return []
  if (Array.isArray(value)) {
    return value.filter(Boolean).map((item) => String(item).trim()).filter(Boolean)
  }
  if (typeof value !== 'string') {
    return [String(value).trim()].filter(Boolean)
  }

  const trimmed = value.trim()
  if (!trimmed) return []

  try {
    const parsed: unknown = JSON.parse(trimmed)
    if (Array.isArray(parsed)) {
      return parsed.filter(Boolean).map((item) => String(item).trim()).filter(Boolean)
    }
  } catch {
    // Fallback to comma-separated string
  }

  return trimmed.split(',').map((item) => item.trim()).filter(Boolean)
}

/**
 * Formats an ETB currency value consistently.
 */
export function formatEtbCurrency(amount: number | string | null | undefined): string {
  const num = Number(amount)
  if (!Number.isFinite(num)) return 'ETB 0'
  return `ETB ${num.toLocaleString()}`
}
