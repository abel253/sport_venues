import type { IHttpClient } from '../../core/http/http.types'
import type { EntityId } from '../../domain/shared/common.types'
import type { VenueEntity } from '../../domain/venues/venue.entity'
import type { AvailabilityCheckResult, IVenueRepository } from '../../domain/venues/venue.repository'
import type { VenueFilterQuery, VenueTimeSlot } from '../../domain/venues/venue.types'
import type { TimeSlotDto, VenueDto } from '../dto/venues/venue.dto'
import { extractListFromEnvelope } from '../mappers/pagination.mapper'
import { toDomainTimeSlot, toDomainVenue } from '../mappers/venue.mapper'

export class HttpVenueRepository implements IVenueRepository {
  constructor(
    private readonly http: IHttpClient,
    private readonly apiBase?: string | null,
  ) {}

  async list(query?: VenueFilterQuery): Promise<VenueEntity[]> {
    const res = await this.http.get('/venues', {
      query: query as Record<string, unknown> | undefined,
      skipAuth: true,
    })
    return extractListFromEnvelope<VenueDto>(res).map((dto) => toDomainVenue(dto, this.apiBase))
  }

  async listRaw(): Promise<Record<string, any>[]> {
    const res = await this.http.get('/venues', { skipAuth: true })
    return extractListFromEnvelope<Record<string, any>>(res)
  }

  async getById(id: EntityId): Promise<VenueEntity | null> {
    const res = await this.http.get<{ data?: VenueDto } | VenueDto>(`/venues/${id}`, { skipAuth: true })
    const raw = (res as any)?.data ?? res
    return raw && (raw as VenueDto).id ? toDomainVenue(raw as VenueDto, this.apiBase) : null
  }

  async getRawById(id: EntityId): Promise<Record<string, any> | null> {
    const res = await this.http.get<{ data?: Record<string, any> } | Record<string, any>>(`/venues/${id}`, { skipAuth: true })
    return ((res as any)?.data ?? res ?? null) as Record<string, any> | null
  }

  async listMine(): Promise<VenueEntity[]> {
    const res = await this.http.get('/my-venues')
    return extractListFromEnvelope<VenueDto>(res).map((dto) => toDomainVenue(dto, this.apiBase))
  }

  async listMineRaw(): Promise<Record<string, any>[]> {
    const res = await this.http.get('/my-venues')
    return extractListFromEnvelope<Record<string, any>>(res)
  }

  async create(payload: FormData | Record<string, unknown>): Promise<Record<string, any>> {
    return await this.http.post<Record<string, any>>('/venues', payload)
  }

  async updateMine(id: EntityId, payload: FormData | Record<string, unknown>): Promise<Record<string, any>> {
    if (typeof FormData !== 'undefined' && payload instanceof FormData) {
      return await this.http.post<Record<string, any>>(`/my-venues/${id}`, payload)
    }
    return await this.http.put<Record<string, any>>(`/my-venues/${id}`, payload)
  }

  async deleteMine(id: EntityId): Promise<void> {
    await this.http.delete(`/my-venues/${id}`)
  }

  async getSchedule(id: EntityId, date?: string): Promise<Record<string, any>> {
    return await this.http.get<Record<string, any>>(`/my-venues/${id}/schedule`, {
      query: date ? { date, field_id: id } : undefined,
    })
  }

  async saveSchedule(id: EntityId, payload: Record<string, unknown>): Promise<Record<string, any>> {
    return await this.http.post<Record<string, any>>(`/my-venues/${id}/schedule`, payload)
  }

  async toggleScheduleBlock(id: EntityId, payload: Record<string, unknown>): Promise<Record<string, any>> {
    return await this.http.post<Record<string, any>>(`/my-venues/${id}/schedule/toggle-block`, payload)
  }

  async getAvailableTimeSlots(params: {
    venueId: EntityId
    fieldId?: EntityId
    date: string
    duration?: number
    includeClosed?: boolean
  }): Promise<VenueTimeSlot[]> {
    const duration = params.duration ?? 1
    const res = await this.http.get<{ slots?: TimeSlotDto[]; data?: TimeSlotDto[] } | TimeSlotDto[]>(
      '/available-time-slots',
      {
        query: {
          venue_id: params.venueId,
          field_id: params.fieldId ?? params.venueId,
          date: params.date,
          duration,
          include_closed: params.includeClosed === false ? 0 : 1,
        },
        skipAuth: true,
      },
    )
    const raw = Array.isArray(res) ? res : (res?.slots ?? res?.data ?? [])
    return Array.isArray(raw) ? raw.map((s, idx) => toDomainTimeSlot(s, idx, duration)) : []
  }

  async checkAvailability(params: {
    venueId: EntityId
    fieldId?: EntityId
    startTime: string
    endTime: string
  }): Promise<AvailabilityCheckResult> {
    const res = await this.http.get<{ available?: boolean; message?: string }>('/check-availability', {
      query: {
        venue_id: params.venueId,
        field_id: params.fieldId ?? params.venueId,
        start_time: params.startTime,
        end_time: params.endTime,
      },
      skipAuth: true,
    })
    return {
      available: res?.available !== false,
      message: res?.message,
    }
  }
}
