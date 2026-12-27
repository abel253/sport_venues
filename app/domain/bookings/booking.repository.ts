import type { EntityId } from '../shared/common.types'
import type { BookingEntity } from './booking.entity'
import type { BookingStatus, PaymentStatus } from './booking.types'

export interface IBookingRepository {
  create(payload: FormData | Record<string, unknown>): Promise<BookingEntity>
  listMine(): Promise<BookingEntity[]>
  getById(id: EntityId): Promise<BookingEntity | null>
  listAdmin(params?: Record<string, unknown>): Promise<BookingEntity[]>
  listAdminRaw(params?: Record<string, unknown>): Promise<Record<string, any>[]>
  listPartner(params?: Record<string, unknown>): Promise<BookingEntity[]>
  listPartnerRaw(params?: Record<string, unknown>): Promise<Record<string, any>[]>
  getPartnerStats(): Promise<Record<string, any>>
  updateAdminStatus(
    id: EntityId,
    payload: { status?: BookingStatus; paymentStatus?: PaymentStatus; specialRequests?: string },
  ): Promise<BookingEntity>
  confirmAdmin(id: EntityId): Promise<void>
  rejectAdmin(id: EntityId): Promise<void>
  confirmPartner(id: EntityId): Promise<void>
  rejectPartner(id: EntityId): Promise<void>
}
