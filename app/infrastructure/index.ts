import type { IHttpClient } from '../core/http/http.types'
import type { IAdminRepository } from '../domain/admin/admin.repository'
import type { IAuthRepository } from '../domain/auth/auth.repository'
import type { IBookingRepository } from '../domain/bookings/booking.repository'
import type { IContactRepository } from '../domain/contact/contact.repository'
import type { IEventRepository } from '../domain/events/event.repository'
import type { IGameRepository } from '../domain/games/game.repository'
import type { INotificationRepository } from '../domain/notifications/notification.repository'
import type { IPartnerRepository } from '../domain/partner/partner.repository'
import type { IVenueRepository } from '../domain/venues/venue.repository'
import { HttpAdminRepository } from './repositories/http-admin.repository'
import { HttpAuthRepository } from './repositories/http-auth.repository'
import { HttpBookingRepository } from './repositories/http-booking.repository'
import { HttpContactRepository } from './repositories/http-contact.repository'
import { HttpEventRepository } from './repositories/http-event.repository'
import { HttpGameRepository } from './repositories/http-game.repository'
import { HttpNotificationRepository } from './repositories/http-notification.repository'
import { HttpPartnerRepository } from './repositories/http-partner.repository'
import { HttpVenueRepository } from './repositories/http-venue.repository'

export interface AppRepositories {
  auth: IAuthRepository
  venues: IVenueRepository
  bookings: IBookingRepository
  events: IEventRepository
  games: IGameRepository
  notifications: INotificationRepository
  contact: IContactRepository
  partner: IPartnerRepository
  admin: IAdminRepository
}

/**
 * Dependency-injected repository container backed by a single IHttpClient.
 */
export function createRepositories(http: IHttpClient, apiBase?: string | null): AppRepositories {
  return {
    auth: new HttpAuthRepository(http, apiBase),
    venues: new HttpVenueRepository(http, apiBase),
    bookings: new HttpBookingRepository(http, apiBase),
    events: new HttpEventRepository(http, apiBase),
    games: new HttpGameRepository(http),
    notifications: new HttpNotificationRepository(http),
    contact: new HttpContactRepository(http),
    partner: new HttpPartnerRepository(http),
    admin: new HttpAdminRepository(http),
  }
}
