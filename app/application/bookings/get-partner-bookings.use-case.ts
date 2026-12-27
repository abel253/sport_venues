import type { BookingEntity } from '../../domain/bookings/booking.entity'
import type { IBookingRepository } from '../../domain/bookings/booking.repository'

export class GetPartnerBookingsUseCase {
  constructor(private readonly bookingRepository: IBookingRepository) {}

  execute(params?: Record<string, unknown>): Promise<BookingEntity[]> {
    return this.bookingRepository.listPartner(params)
  }
}
