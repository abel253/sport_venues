import test from 'node:test'
import assert from 'node:assert/strict'
import { createUseCases } from '../../app/application/index.ts'
import { authStorage } from '../../app/core/auth/auth-storage.ts'
import { ApiError } from '../../app/core/errors/api-error.ts'
import type { IAuthRepository } from '../../app/domain/auth/auth.repository.ts'
import type { IBookingRepository } from '../../app/domain/bookings/booking.repository.ts'
import type { INotificationRepository } from '../../app/domain/notifications/notification.repository.ts'
import type { IVenueRepository } from '../../app/domain/venues/venue.repository.ts'

function createMockRepositories() {
  const auth: IAuthRepository = {
    login: async (creds) => ({
      success: true,
      message: 'Login successful',
      session: {
        token: 'tok-123',
        user: { id: 1, name: 'Abebe', email: creds.email, role: 'customer' },
      },
    }),
    register: async () => ({
      success: true,
      message: 'Registered',
      nextScreen: 'verify_otp',
    }),
    sendOtp: async () => ({
      success: true,
      message: 'OTP sent',
      nextScreen: 'verify_otp',
    }),
    verifyOtp: async ({ email, otp }) => ({
      success: otp === '123456',
      message: otp === '123456' ? 'Verified' : 'Invalid OTP',
      session: {
        token: 'tok-otp',
        user: { id: 2, name: 'Partner', email, role: 'partner', verificationStatus: 'pending' },
      },
    }),
    completeProfile: async ({ name }) => ({
      success: true,
      message: 'Completed',
      session: {
        token: 'tok-otp',
        user: { id: 2, name, email: 'p@test.et', role: 'partner' },
      },
    }),
    me: async () => ({ id: 1, name: 'Abebe', email: 'a@test.et', role: 'customer' }),
    logout: async () => {},
  }

  const venues: IVenueRepository = {
    list: async () => [{ id: 10, name: 'Hawassa Stadium', sportTypes: ['Football'], pricePerHour: 600 }],
    getById: async (id) => ({ id, name: 'Hawassa Stadium', sportTypes: ['Football'], pricePerHour: 600 }),
    listMine: async () => [],
    getAvailableTimeSlots: async () => [
      { id: 6, time: '06:00 AM - 07:00 AM', startTime: '06:00 AM', endTime: '07:00 AM', startHour: 6, endHour: 7, status: 'CLOSED', isBookable: false },
    ],
    checkAvailability: async () => ({ available: true }),
  }

  const bookings: IBookingRepository = {
    create: async () => ({
      id: 100,
      bookingCode: 'CLJ-100',
      venueId: 10,
      venueName: 'Hawassa Stadium',
      customerName: 'Abebe',
      phoneNumber: '+251911000000',
      isGuest: true,
      bookingSource: 'website',
      sportType: 'Football',
      startTime: '2026-12-28 08:00:00',
      endTime: '2026-12-28 09:00:00',
      numberOfPlayers: 10,
      totalPrice: 600,
      status: 'pending',
      paymentStatus: 'unpaid',
    }),
    listMine: async () => [],
    getById: async () => null,
    listAdmin: async () => [],
    listPartner: async () => [],
    updateAdminStatus: async () => {
      throw new ApiError({ message: 'Not implemented in mock', status: 500 })
    },
    confirmAdmin: async () => {},
    rejectAdmin: async () => {},
    confirmPartner: async () => {},
    rejectPartner: async () => {},
  }

  const notifications: INotificationRepository = {
    listUnread: async () => ({
      items: [{ id: 1, type: 'booking', title: 'New Booking', message: 'Booking #100', url: '/admin/bookings', createdAt: '2026-12-27T10:00:00Z' }],
      unreadCount: 1,
    }),
    markAsRead: async () => {},
    markAllAsRead: async () => {},
  }

  return { auth, venues, bookings, notifications }
}

test('Application Auth use cases delegate cleanly to IAuthRepository', async () => {
  const repos = createMockRepositories()
  const useCases = createUseCases(repos)

  const loginRes = await useCases.auth.login.execute({ email: 'a@test.et', password: 'secret' })
  assert.equal(loginRes.success, true)
  assert.equal(loginRes.session?.token, 'tok-123')

  const regRes = await useCases.auth.register.execute({ email: 'p@test.et' })
  assert.equal(regRes.nextScreen, 'verify_otp')

  const otpRes = await useCases.auth.verifyOtp.execute({ email: 'p@test.et', otp: '123456' })
  assert.equal(otpRes.success, true)
  assert.equal(otpRes.session?.user?.role, 'partner')

  const me = await useCases.auth.getCurrentUser.execute()
  assert.equal(me?.email, 'a@test.et')

  await useCases.auth.logout.execute()
})

test('Application Venues, Bookings, and Notifications use cases propagate data and ApiError', async () => {
  const repos = createMockRepositories()
  const useCases = createUseCases(repos)

  const venues = await useCases.venues.getVenues.execute()
  assert.equal(venues[0]?.name, 'Hawassa Stadium')

  const slots = await useCases.venues.getVenueAvailability.execute({ venueId: 10, date: '2026-12-28' })
  assert.equal(slots[0]?.status, 'CLOSED')
  assert.equal(slots[0]?.isBookable, false)

  const booking = await useCases.bookings.createBooking.execute({ venue_id: 10 })
  assert.equal(booking.bookingSource, 'website')
  assert.equal(booking.paymentStatus, 'unpaid')

  const unread = await useCases.notifications.getUnreadCount.execute()
  assert.equal(unread, 1)

  repos.bookings.create = async () => {
    throw new ApiError({ message: 'Slot is closed', status: 409, kind: 'conflict' })
  }
  await assert.rejects(
    () => useCases.bookings.createBooking.execute({ venue_id: 10 }),
    (err: unknown) => err instanceof ApiError && err.status === 409,
  )
})

test('authStorage handles legacy token migration and cleanup safely', () => {
  const store = new Map<string, string>()
  ;(globalThis as any).window = {}
  ;(globalThis as any).document = {}
  ;(globalThis as any).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k),
  }

  store.set('token', 'legacy-tok')
  assert.equal(authStorage.readToken(), 'legacy-tok')

  authStorage.writeSession('new-tok', { id: 1, role: 'partner' }, 'partner')
  assert.equal(authStorage.readToken(), 'new-tok')
  assert.equal(authStorage.readSnapshot().role, 'partner')

  authStorage.clear()
  assert.equal(authStorage.readToken(), null)
  assert.equal(authStorage.readSnapshot().userJson, null)
  assert.equal(authStorage.readSnapshot().role, null)

  delete (globalThis as any).window
  delete (globalThis as any).document
  delete (globalThis as any).localStorage
})
