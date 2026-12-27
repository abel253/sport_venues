import test from 'node:test'
import assert from 'node:assert/strict'
import { ApiError } from '../../app/core/errors/api-error.ts'
import type { HttpMethod, HttpRequestOptions, IHttpClient } from '../../app/core/http/http.types.ts'
import { createRepositories } from '../../app/infrastructure/index.ts'
import { toDomainBooking } from '../../app/infrastructure/mappers/booking.mapper.ts'
import { toPaginatedResult } from '../../app/infrastructure/mappers/pagination.mapper.ts'
import { toDomainTimeSlot, toDomainVenue } from '../../app/infrastructure/mappers/venue.mapper.ts'

interface RecordedCall {
  method: HttpMethod
  path: string
  body?: unknown
  options?: HttpRequestOptions
}

function createMockHttp(
  handler: (call: RecordedCall) => unknown | Promise<unknown>,
): { http: IHttpClient; calls: RecordedCall[] } {
  const calls: RecordedCall[] = []
  const request = async <T = unknown>(
    method: HttpMethod,
    path: string,
    body?: unknown,
    options?: HttpRequestOptions,
  ): Promise<T> => {
    const call: RecordedCall = { method, path, body, options }
    calls.push(call)
    return (await handler(call)) as T
  }

  return {
    calls,
    http: {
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
    },
  }
}

test('toDomainVenue maps snake_case DTO, numeric strings, JSON sports, and storage URLs', () => {
  const venue = toDomainVenue(
    {
      id: 42,
      name: 'Hawassa Stadium',
      city: 'Hawassa',
      sport_types: '["Football","Athletics"]',
      price_per_hour: '600',
      rating: '4.9',
      image: 'venues/hawassa.jpg',
      amenities: 'Parking, Floodlights',
      opening_time: '06:00 AM',
      closing_time: '10:00 PM',
    },
    'https://combolojo.etsgood.com/api',
  )

  assert.equal(venue.id, 42)
  assert.equal(venue.name, 'Hawassa Stadium')
  assert.deepEqual(venue.sportTypes, ['Football', 'Athletics'])
  assert.equal(venue.pricePerHour, 600)
  assert.equal(venue.rating, 4.9)
  assert.equal(venue.imageUrl, 'https://combolojo.etsgood.com/storage/venues/hawassa.jpg')
  assert.deepEqual(venue.amenities, ['Parking', 'Floodlights'])
  assert.equal(venue.operatingHours, '06:00 AM - 10:00 PM')
})

test('toDomainTimeSlot preserves CLOSED and BOOKED states as non-bookable', () => {
  const closed = toDomainTimeSlot({ id: 1, start_hour: 6, status: 'CLOSED' }, 0, 1)
  const booked = toDomainTimeSlot({ id: 2, start_hour: 7, is_booked: true }, 1, 1)
  const open = toDomainTimeSlot({ id: 3, start_hour: 8, status: 'OPEN' }, 2, 2)

  assert.equal(closed.status, 'CLOSED')
  assert.equal(closed.isBookable, false)
  assert.equal(booked.status, 'BOOKED')
  assert.equal(booked.isBookable, false)
  assert.equal(open.status, 'OPEN')
  assert.equal(open.isBookable, true)
  assert.equal(open.endHour, 10)
})

test('toDomainBooking handles null optional fields and normalizes source/status', () => {
  const booking = toDomainBooking({
    id: 99,
    booking_code: 'CLJ-1234',
    venue_id: 5,
    venue_name: 'Bole Arena',
    user_name: 'Abebe',
    phone_number: '+251911000000',
    email: null,
    is_guest: 1,
    booking_source: 'website',
    sport_type: 'Football',
    start_time: '2026-12-28 10:00:00',
    end_time: '2026-12-28 11:00:00',
    total_price: '600.50',
    status: 'confirmed',
    payment_status: 'unpaid',
  })

  assert.equal(booking.bookingCode, 'CLJ-1234')
  assert.equal(booking.isGuest, true)
  assert.equal(booking.bookingSource, 'website')
  assert.equal(booking.totalPrice, 600.5)
  assert.equal(booking.status, 'confirmed')
  assert.equal(booking.paymentStatus, 'unpaid')
  assert.equal(booking.email, null)
})

test('toPaginatedResult maps Laravel pagination envelope', () => {
  const result = toPaginatedResult(
    {
      data: {
        data: [{ id: 1, name: 'Pitch A' }],
        current_page: 2,
        last_page: 5,
        per_page: 10,
        total: 42,
      },
    },
    (dto: any) => toDomainVenue(dto),
  )

  assert.equal(result.items.length, 1)
  assert.equal(result.meta.currentPage, 2)
  assert.equal(result.meta.lastPage, 5)
  assert.equal(result.meta.perPage, 10)
  assert.equal(result.meta.total, 42)
})

test('HttpVenueRepository calls correct endpoints, query params, and maps results', async () => {
  const { http, calls } = createMockHttp((call) => {
    if (call.path === '/available-time-slots') {
      return { slots: [{ id: 6, start_hour: 6, status: 'CLOSED' }] }
    }
    return { available: true }
  })

  const repos = createRepositories(http, 'https://combolojo.etsgood.com/api')
  const slots = await repos.venues.getAvailableTimeSlots({
    venueId: 10,
    date: '2026-12-28',
    duration: 2,
  })

  assert.equal(calls[0]?.method, 'GET')
  assert.equal(calls[0]?.path, '/available-time-slots')
  assert.deepEqual(calls[0]?.options?.query, {
    venue_id: 10,
    field_id: 10,
    date: '2026-12-28',
    duration: 2,
    include_closed: 1,
  })
  assert.equal(slots[0]?.status, 'CLOSED')
  assert.equal(slots[0]?.isBookable, false)
})

test('HttpBookingRepository propagates ApiError and hits verified endpoints', async () => {
  const { http, calls } = createMockHttp((call) => {
    if (call.path === '/bookings') {
      throw new ApiError({ message: 'Slot closed', status: 409, kind: 'conflict' })
    }
    return { success: true }
  })

  const repos = createRepositories(http)
  await assert.rejects(
    () => repos.bookings.create({ venue_id: 1 }),
    (err: unknown) => err instanceof ApiError && err.status === 409 && err.kind === 'conflict',
  )

  await repos.bookings.confirmPartner(55)
  assert.equal(calls[1]?.method, 'POST')
  assert.equal(calls[1]?.path, '/partner/bookings/55/confirm')
})
