import type { EntityId } from '../../domain/shared/common.types'
import type { VenueEntity } from '../../domain/venues/venue.entity'
import type { IVenueRepository } from '../../domain/venues/venue.repository'

export class GetVenueDetailsUseCase {
  constructor(private readonly venueRepository: IVenueRepository) {}

  execute(id: EntityId): Promise<VenueEntity | null> {
    return this.venueRepository.getById(id)
  }
}
