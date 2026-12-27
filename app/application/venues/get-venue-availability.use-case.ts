import type { EntityId } from '../../domain/shared/common.types'
import type { IVenueRepository } from '../../domain/venues/venue.repository'
import type { VenueTimeSlot } from '../../domain/venues/venue.types'

export class GetVenueAvailabilityUseCase {
  constructor(private readonly venueRepository: IVenueRepository) {}

  execute(params: {
    venueId: EntityId
    fieldId?: EntityId
    date: string
    duration?: number
    includeClosed?: boolean
  }): Promise<VenueTimeSlot[]> {
    return this.venueRepository.getAvailableTimeSlots(params)
  }
}
