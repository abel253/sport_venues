import { ApiError, type ApiErrorKind, type ValidationErrors } from './api-error'

function resolveErrorKind(status: number): ApiErrorKind {
  if (status === 0) return 'network'
  if (status === 401) return 'unauthorized'
  if (status === 403) return 'forbidden'
  if (status === 404) return 'not_found'
  if (status === 409) return 'conflict'
  if (status === 422) return 'validation'
  if (status >= 500) return 'server'
  return 'unknown'
}

function extractValidationErrors(payload: unknown): ValidationErrors {
  if (!payload || typeof payload !== 'object') return {}
  const record = payload as Record<string, unknown>
  const rawErrors = record.errors
  if (!rawErrors || typeof rawErrors !== 'object') return {}

  const result: ValidationErrors = {}
  for (const [field, messages] of Object.entries(rawErrors as Record<string, unknown>)) {
    if (Array.isArray(messages)) {
      result[field] = messages.map((m) => String(m))
    } else if (typeof messages === 'string') {
      result[field] = [messages]
    }
  }
  return result
}

/**
 * Converts any thrown $fetch / network / runtime error into a safe, normalized ApiError.
 */
export function normalizeApiError(
  error: unknown,
  fallbackMessage = 'An unexpected error occurred. Please try again.',
): ApiError {
  if (error instanceof ApiError) return error

  const err = (error && typeof error === 'object' ? error : {}) as Record<string, any>
  const status = Number(err.statusCode ?? err.status ?? err.response?.status ?? 0)
  const payload = err.data ?? err.response?._data ?? null
  const validationErrors = extractValidationErrors(payload)

  const firstValidationMessage = Object.values(validationErrors)[0]?.[0]
  const payloadMessage =
    payload && typeof payload === 'object' && typeof payload.message === 'string'
      ? payload.message
      : null

  const rawMessage =
    firstValidationMessage ||
    payloadMessage ||
    (status === 0 && typeof err.message === 'string' && /fetch|network/i.test(err.message)
      ? 'Network error. Please check your internet connection.'
      : null) ||
    (typeof err.statusMessage === 'string' && err.statusMessage) ||
    fallbackMessage

  return new ApiError({
    message: rawMessage,
    status,
    kind: resolveErrorKind(status),
    validationErrors,
  })
}

/**
 * Safely extracts a user-facing error message without leaking tokens or internal stack traces.
 */
export function extractErrorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  return normalizeApiError(error, fallback).message
}
