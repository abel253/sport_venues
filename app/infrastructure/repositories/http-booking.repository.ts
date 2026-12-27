import type { IHttpClient } from '../../core/http/http.types'
import type { BookingEntity } from '../../domain/bookings/booking.entity'
import type { IBookingRepository } from '../../domain/bookings/booking.repository'
import type { BookingStatus, PaymentStatus } from '../../domain/bookings/booking.types'
import type { EntityId } from '../../domain/shared/common.types'
import type { BookingDto } from '../dto/bookings/booking.dto'
import { toDomainBooking } from '../mappers/booking.mapper'
import { extractListFromEnvelope } from '../mappers/pagination.mapper'

export class HttpBookingRepository implements IBookingRepository {
  constructor(
    private readonly http: IHttpClient,
    private readonly apiBase?: string | null,
  ) {}

  async create(payload: FormData | Record<string, unknown>): Promise<BookingEntity> {
    const res = await this.http.post<{ booking?: BookingDto; data?: BookingDto } | BookingDto>(
      '/bookings',
      payload,
    )
    const raw = (res as any)?.booking ?? (res as any)?.data ?? res
    return toDomainBooking(raw as BookingDto, this.apiBase)
  }

  async listMine(): Promise<BookingEntity[]> {
    const res = await this.http.get('/my-bookings')
    return extractListFromEnvelope<BookingDto>(res).map((dto) => toDomainBooking(dto, this.apiBase))
  }

  async getById(id: EntityId): Promise<BookingEntity | null> {
    const res = await this.http.get<{ data?: BookingDto; booking?: BookingDto } | BookingDto>(`/bookings/${id}`)
    const raw = (res as any)?.booking ?? (res as any)?.data ?? res
    return raw && (raw as BookingDto).id ? toDomainBooking(raw as BookingDto, this.apiBase) : null
  }

  async listAdmin(params?: Record<string, unknown>): Promise<BookingEntity[]> {
    const res = await this.http.get('/admin/bookings-list', { query: params })
    return extractListFromEnvelope<BookingDto>(res).map((dto) => toDomainBooking(dto, this.apiBase))
  }

  async listAdminRaw(params?: Record<string, unknown>): Promise<Record<string, any>[]> {
    const res = await this.http.get('/admin/bookings-list', { query: params })
    return extractListFromEnvelope<Record<string, any>>(res)
  }

  async listPartner(params?: Record<string, unknown>): Promise<BookingEntity[]> {
    const res = await this.http.get('/partner/bookings', { query: params })
    return extractListFromEnvelope<BookingDto>(res).map((dto) => toDomainBooking(dto, this.apiBase))
  }

  async listPartnerRaw(params?: Record<string, unknown>): Promise<Record<string, any>[]> {
    const res = await this.http.get('/partner/bookings', { query: params })
    return extractListFromEnvelope<Record<string, any>>(res)
  }

  async getPartnerStats(): Promise<Record<string, any>> {
    const res = await this.http.get<Record<string, any>>('/partner/bookings/stats')
    return (res as any)?.data ?? res ?? {}
  }

  async updateAdminStatus(
    id: EntityId,
    payload: { status?: BookingStatus; paymentStatus?: PaymentStatus; specialRequests?: string },
  ): Promise<BookingEntity> {
    const res = await this.http.put<{ booking?: BookingDto; data?: BookingDto } | BookingDto>(
      `/admin/bookings/${id}/status`,
      {
        ...(payload.status ? { status: payload.status } : {}),
        ...(payload.paymentStatus ? { payment_status: payload.paymentStatus } : {}),
        ...(payload.specialRequests !== undefined ? { special_requests: payload.specialRequests } : {}),
      },
    )
    const raw = (res as any)?.booking ?? (res as any)?.data ?? res
    return toDomainBooking(raw as BookingDto, this.apiBase)
  }

  async confirmAdmin(id: EntityId): Promise<void> {
    await this.http.post(`/admin/bookings/${id}/confirm`)
  }

  async rejectAdmin(id: EntityId): Promise<void> {
    await this.http.post(`/admin/bookings/${id}/reject`)
  }

  async confirmPartner(id: EntityId): Promise<void> {
    await this.http.post(`/partner/bookings/${id}/confirm`)
  }

  async rejectPartner(id: EntityId): Promise<void> {
    await this.http.post(`/partner/bookings/${id}/reject`)
  }
}
