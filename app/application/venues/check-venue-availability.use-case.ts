import type { EntityId } from '../../domain/shared/common.types'
import type { AvailabilityCheckResult, IVenueRepository } from '../../domain/venues/venue.repository'

export class CheckVenueAvailabilityUseCase {
  constructor(private readonly venueRepository: IVenueRepository) {}

  execute(params: {
    venueId: EntityId
    fieldId?: EntityId
    startTime: string
    endTime: string
  }): Promise<AvailabilityCheckResult> {
    return this.venueRepository.checkAvailability(params)
  }
}
