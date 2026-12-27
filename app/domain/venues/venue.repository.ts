import type { EntityId } from '../shared/common.types'
import type { VenueEntity } from './venue.entity'
import type { VenueFilterQuery, VenueTimeSlot } from './venue.types'

export interface AvailabilityCheckResult {
  available: boolean
  message?: string
}

export interface IVenueRepository {
  list(query?: VenueFilterQuery): Promise<VenueEntity[]>
  getById(id: EntityId): Promise<VenueEntity | null>
  getRawById(id: EntityId): Promise<Record<string, any> | null>
  listRaw(): Promise<Record<string, any>[]>
  listMine(): Promise<VenueEntity[]>
  listMineRaw(): Promise<Record<string, any>[]>
  create(payload: FormData | Record<string, unknown>): Promise<Record<string, any>>
  updateMine(id: EntityId, payload: FormData | Record<string, unknown>): Promise<Record<string, any>>
  deleteMine(id: EntityId): Promise<void>
  getSchedule(id: EntityId, date?: string): Promise<Record<string, any>>
  saveSchedule(id: EntityId, payload: Record<string, unknown>): Promise<Record<string, any>>
  toggleScheduleBlock(id: EntityId, payload: Record<string, unknown>): Promise<Record<string, any>>
  getAvailableTimeSlots(params: {
    venueId: EntityId
    fieldId?: EntityId
    date: string
    duration?: number
    includeClosed?: boolean
  }): Promise<VenueTimeSlot[]>
  checkAvailability(params: {
    venueId: EntityId
    fieldId?: EntityId
    startTime: string
    endTime: string
  }): Promise<AvailabilityCheckResult>
}
