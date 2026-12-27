import type { IAdminRepository } from '../domain/admin/admin.repository'
import type { IAuthRepository } from '../domain/auth/auth.repository'
import type { IBookingRepository } from '../domain/bookings/booking.repository'
import type { BookingStatus, PaymentStatus } from '../domain/bookings/booking.types'
import type { IContactRepository } from '../domain/contact/contact.repository'
import type { INotificationRepository } from '../domain/notifications/notification.repository'
import type { IPartnerRepository } from '../domain/partner/partner.repository'
import type { EntityId } from '../domain/shared/common.types'
import type { IVenueRepository } from '../domain/venues/venue.repository'
import { CompleteProfileUseCase } from './auth/complete-profile.use-case'
import { GetCurrentUserUseCase } from './auth/get-current-user.use-case'
import { LoginUseCase } from './auth/login.use-case'
import { LogoutUseCase } from './auth/logout.use-case'
import { RegisterUseCase } from './auth/register.use-case'
import { SendOtpUseCase } from './auth/send-otp.use-case'
import { VerifyOtpUseCase } from './auth/verify-otp.use-case'
import { CreateBookingUseCase } from './bookings/create-booking.use-case'
import { GetCustomerBookingsUseCase } from './bookings/get-customer-bookings.use-case'
import { GetPartnerBookingsUseCase } from './bookings/get-partner-bookings.use-case'
import { GetNotificationsUseCase } from './notifications/get-notifications.use-case'
import { GetUnreadCountUseCase } from './notifications/get-unread-count.use-case'
import { MarkAllNotificationsReadUseCase } from './notifications/mark-all-notifications-read.use-case'
import { MarkNotificationReadUseCase } from './notifications/mark-notification-read.use-case'
import { CheckVenueAvailabilityUseCase } from './venues/check-venue-availability.use-case'
import { GetVenueAvailabilityUseCase } from './venues/get-venue-availability.use-case'
import { GetVenueDetailsUseCase } from './venues/get-venue-details.use-case'
import { GetVenuesUseCase } from './venues/get-venues.use-case'

export interface ApplicationRepositoryDeps {
  auth: IAuthRepository
  venues: IVenueRepository
  bookings: IBookingRepository
  notifications: INotificationRepository
  contact?: IContactRepository
  partner?: IPartnerRepository
  admin?: IAdminRepository
}

export interface AppUseCases {
  auth: {
    login: LoginUseCase
    register: RegisterUseCase
    sendOtp: SendOtpUseCase
    verifyOtp: VerifyOtpUseCase
    logout: LogoutUseCase
    getCurrentUser: GetCurrentUserUseCase
    completeProfile: CompleteProfileUseCase
    updateProfile: (payload: FormData | Record<string, unknown>) => Promise<Record<string, any>>
  }
  venues: {
    getVenues: GetVenuesUseCase
    getRawVenues: () => Promise<Record<string, any>[]>
    getVenueDetails: GetVenueDetailsUseCase
    getRawVenueDetails: (id: EntityId) => Promise<Record<string, any> | null>
    getVenueAvailability: GetVenueAvailabilityUseCase
    checkAvailability: CheckVenueAvailabilityUseCase
    getMyVenues: () => Promise<Record<string, any>[]>
    createVenue: (payload: FormData | Record<string, unknown>) => Promise<Record<string, any>>
    updateMyVenue: (id: EntityId, payload: FormData | Record<string, unknown>) => Promise<Record<string, any>>
    deleteMyVenue: (id: EntityId) => Promise<void>
    getSchedule: (id: EntityId, date?: string) => Promise<Record<string, any>>
    saveSchedule: (id: EntityId, payload: Record<string, unknown>) => Promise<Record<string, any>>
    toggleScheduleBlock: (id: EntityId, payload: Record<string, unknown>) => Promise<Record<string, any>>
  }
  bookings: {
    createBooking: CreateBookingUseCase
    getCustomerBookings: GetCustomerBookingsUseCase
    getPartnerBookings: GetPartnerBookingsUseCase
    getPartnerBookingsRaw: (params?: Record<string, unknown>) => Promise<Record<string, any>[]>
    getPartnerStats: () => Promise<Record<string, any>>
    confirmPartner: (id: EntityId) => Promise<void>
    rejectPartner: (id: EntityId) => Promise<void>
    getAdminBookingsRaw: (params?: Record<string, unknown>) => Promise<Record<string, any>[]>
    confirmAdmin: (id: EntityId) => Promise<void>
    rejectAdmin: (id: EntityId) => Promise<void>
    updateAdminStatus: (
      id: EntityId,
      payload: { status?: BookingStatus; paymentStatus?: PaymentStatus; specialRequests?: string },
    ) => Promise<void>
  }
  notifications: {
    getNotifications: GetNotificationsUseCase
    markRead: MarkNotificationReadUseCase
    markAllRead: MarkAllNotificationsReadUseCase
    getUnreadCount: GetUnreadCountUseCase
  }
  contact?: IContactRepository
  partner?: IPartnerRepository
  admin?: IAdminRepository
}

/**
 * Composes Application use cases using Domain repository interfaces only.
 */
export function createUseCases(repos: ApplicationRepositoryDeps): AppUseCases {
  return {
    auth: {
      login: new LoginUseCase(repos.auth),
      register: new RegisterUseCase(repos.auth),
      sendOtp: new SendOtpUseCase(repos.auth),
      verifyOtp: new VerifyOtpUseCase(repos.auth),
      logout: new LogoutUseCase(repos.auth),
      getCurrentUser: new GetCurrentUserUseCase(repos.auth),
      completeProfile: new CompleteProfileUseCase(repos.auth),
      updateProfile: (payload) => repos.auth.updateProfile(payload),
    },
    venues: {
      getVenues: new GetVenuesUseCase(repos.venues),
      getRawVenues: () => repos.venues.listRaw(),
      getVenueDetails: new GetVenueDetailsUseCase(repos.venues),
      getRawVenueDetails: (id) => repos.venues.getRawById(id),
      getVenueAvailability: new GetVenueAvailabilityUseCase(repos.venues),
      checkAvailability: new CheckVenueAvailabilityUseCase(repos.venues),
      getMyVenues: () => repos.venues.listMineRaw(),
      createVenue: (payload) => repos.venues.create(payload),
      updateMyVenue: (id, payload) => repos.venues.updateMine(id, payload),
      deleteMyVenue: (id) => repos.venues.deleteMine(id),
      getSchedule: (id, date) => repos.venues.getSchedule(id, date),
      saveSchedule: (id, payload) => repos.venues.saveSchedule(id, payload),
      toggleScheduleBlock: (id, payload) => repos.venues.toggleScheduleBlock(id, payload),
    },
    bookings: {
      createBooking: new CreateBookingUseCase(repos.bookings),
      getCustomerBookings: new GetCustomerBookingsUseCase(repos.bookings),
      getPartnerBookings: new GetPartnerBookingsUseCase(repos.bookings),
      getPartnerBookingsRaw: (params) => repos.bookings.listPartnerRaw(params),
      getPartnerStats: () => repos.bookings.getPartnerStats(),
      confirmPartner: (id) => repos.bookings.confirmPartner(id),
      rejectPartner: (id) => repos.bookings.rejectPartner(id),
      getAdminBookingsRaw: (params) => repos.bookings.listAdminRaw(params),
      confirmAdmin: (id) => repos.bookings.confirmAdmin(id),
      rejectAdmin: (id) => repos.bookings.rejectAdmin(id),
      updateAdminStatus: async (id, payload) => {
        await repos.bookings.updateAdminStatus(id, payload)
      },
    },
    notifications: {
      getNotifications: new GetNotificationsUseCase(repos.notifications),
      markRead: new MarkNotificationReadUseCase(repos.notifications),
      markAllRead: new MarkAllNotificationsReadUseCase(repos.notifications),
      getUnreadCount: new GetUnreadCountUseCase(repos.notifications),
    },
    contact: repos.contact,
    partner: repos.partner,
    admin: repos.admin,
  }
}
