import type { EntityId } from '../shared/common.types'
import type { BookingSource, BookingStatus, PaymentStatus } from './booking.types'

export interface BookingEntity {
  id: EntityId
  bookingCode?: string
  venueId: EntityId
  venueName: string
  customerName: string
  phoneNumber: string
  email?: string | null
  isGuest: boolean
  bookingSource: BookingSource
  sportType: string
  startTime: string
  endTime: string
  numberOfPlayers: number
  totalPrice: number
  status: BookingStatus
  paymentStatus: PaymentStatus
  paymentMethod?: string
  transactionRef?: string | null
  paymentScreenshotUrl?: string | null
  specialRequests?: string | null
}
