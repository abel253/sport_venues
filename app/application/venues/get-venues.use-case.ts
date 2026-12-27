import type { VenueEntity } from '../../domain/venues/venue.entity'
import type { IVenueRepository } from '../../domain/venues/venue.repository'
import type { VenueFilterQuery } from '../../domain/venues/venue.types'

export class GetVenuesUseCase {
  constructor(private readonly venueRepository: IVenueRepository) {}

  execute(query?: VenueFilterQuery): Promise<VenueEntity[]> {
    return this.venueRepository.list(query)
  }
}
