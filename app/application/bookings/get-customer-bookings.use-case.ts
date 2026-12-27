import type { BookingEntity } from '../../domain/bookings/booking.entity'
import type { IBookingRepository } from '../../domain/bookings/booking.repository'

export class GetCustomerBookingsUseCase {
  constructor(private readonly bookingRepository: IBookingRepository) {}

  execute(): Promise<BookingEntity[]> {
    return this.bookingRepository.listMine()
  }
}
