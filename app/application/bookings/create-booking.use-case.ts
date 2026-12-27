import type { BookingEntity } from '../../domain/bookings/booking.entity'
import type { IBookingRepository } from '../../domain/bookings/booking.repository'

export class CreateBookingUseCase {
  constructor(private readonly bookingRepository: IBookingRepository) {}

  execute(payload: FormData | Record<string, unknown>): Promise<BookingEntity> {
    return this.bookingRepository.create(payload)
  }
}
