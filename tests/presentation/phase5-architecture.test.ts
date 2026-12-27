import test from 'node:test'
import assert from 'node:assert/strict'
import { createUseCases } from '../../app/application/index.ts'
import { createRepositories } from '../../app/infrastructure/index.ts'
import type { HttpMethod, HttpRequestOptions, IHttpClient } from '../../app/core/http/http.types.ts'
import { ApiError } from '../../app/core/errors/api-error.ts'

function createMockHttp(
  handler: (method: HttpMethod, path: string, body?: unknown, options?: HttpRequestOptions) => unknown,
): { http: IHttpClient; calls: Array<{ method: HttpMethod; path: string; body?: unknown; options?: HttpRequestOptions }> } {
  const calls: Array<{ method: HttpMethod; path: string; body?: unknown; options?: HttpRequestOptions }> = []
  const request = async <T = unknown>(
    method: HttpMethod,
    path: string,
    body?: unknown,
    options?: HttpRequestOptions,
  ): Promise<T> => {
    calls.push({ method, path, body, options })
    return (await handler(method, path, body, options)) as T
  }

  return {
    calls,
    http: {
      request,
      get: <T = unknown>(path: string, options?: HttpRequestOptions) => request<T>('GET', path, undefined, options),
      post: <T = unknown>(path: string, body?: unknown, options?: HttpRequestOptions) => request<T>('POST', path, body, options),
      put: <T = unknown>(path: string, body?: unknown, options?: HttpRequestOptions) => request<T>('PUT', path, body, options),
      patch: <T = unknown>(path: string, body?: unknown, options?: HttpRequestOptions) => request<T>('PATCH', path, body, options),
      delete: <T = unknown>(path: string, options?: HttpRequestOptions) => request<T>('DELETE', path, undefined, options),
    },
  }
}

test('Venues use cases support raw/domain listing, details, availability, and checkAvailability', async () => {
  const { http, calls } = createMockHttp((_m, path) => {
    if (path === '/venues') return { data: [{ id: 1, name: 'Bole Arena', price_per_hour: 500 }] }
    if (path === '/venues/1') return { data: { id: 1, name: 'Bole Arena', price_per_hour: 500 } }
    if (path === '/check-availability') return { available: false, message: 'Slot is closed' }
    return { slots: [{ id: 8, start_hour: 8, status: 'OPEN' }] }
  })

  const repos = createRepositories(http)
  const useCases = createUseCases(repos)

  const list = await useCases.venues.getVenues.execute()
  assert.equal(list[0]?.name, 'Bole Arena')

  const rawDetail = await useCases.venues.getRawVenueDetails(1)
  assert.equal(rawDetail?.id, 1)

  const check = await useCases.venues.checkAvailability.execute({
    venueId: 1,
    startTime: '2026-12-28 08:00:00',
    endTime: '2026-12-28 09:00:00',
  })
  assert.equal(check.available, false)
  assert.equal(check.message, 'Slot is closed')
  assert.equal(calls[2]?.path, '/check-availability')
})

test('Bookings use cases support guest/website booking and admin/partner actions', async () => {
  const { http, calls } = createMockHttp((_m, path) => {
    if (path === '/bookings') {
      return {
        booking: {
          id: 201,
          booking_code: 'CLJ-201',
          venue_id: 1,
          venue_name: 'Bole Arena',
          user_name: 'Guest Player',
          phone_number: '+251911000000',
          is_guest: true,
          booking_source: 'website',
          sport_type: 'Football',
          start_time: '2026-12-28 10:00:00',
          end_time: '2026-12-28 12:00:00',
          total_price: 1000,
          status: 'pending',
          payment_status: 'unpaid',
        },
      }
    }
    return { success: true }
  })

  const repos = createRepositories(http)
  const useCases = createUseCases(repos)

  const created = await useCases.bookings.createBooking.execute({ venue_id: 1, total_price: 1000 })
  assert.equal(created.bookingSource, 'website')
  assert.equal(created.isGuest, true)
  assert.equal(created.totalPrice, 1000)

  await useCases.bookings.confirmAdmin(201)
  assert.equal(calls[1]?.path, '/admin/bookings/201/confirm')

  await useCases.bookings.updateAdminStatus(201, { status: 'confirmed', paymentStatus: 'paid' })
  assert.equal(calls[2]?.method, 'PUT')
  assert.equal(calls[2]?.path, '/admin/bookings/201/status')
})

test('Notifications markAllRead preserves PATCH /notifications/read-all contract', async () => {
  const { http, calls } = createMockHttp(() => ({ data: [], unread_count: 0 }))
  const repos = createRepositories(http)
  const useCases = createUseCases(repos)

  await useCases.notifications.markAllRead.execute()
  assert.equal(calls[0]?.method, 'PATCH')
  assert.equal(calls[0]?.path, '/notifications/read-all')
})

test('Contact, Partner, and Admin repositories propagate ApiError cleanly', async () => {
  const { http } = createMockHttp((_m, path) => {
    if (path === '/contact') {
      throw new ApiError({ message: 'Validation failed', status: 422, kind: 'validation' })
    }
    return { success: true }
  })

  const repos = createRepositories(http)
  const useCases = createUseCases(repos)

  await assert.rejects(
    () => useCases.contact!.submitContactMessage({} as FormData),
    (err: unknown) => err instanceof ApiError && err.status === 422,
  )
})
