export type BookingSource = 'website' | 'mobile_app' | 'partner' | 'admin'

export type BookingStatus = 'pending' | 'confirmed' | 'rejected' | 'cancelled' | 'completed'

export type PaymentStatus = 'unpaid' | 'pending' | 'paid' | 'failed' | 'refunded'

export interface CreateBookingInput {
  venueId: number | string
  userName: string
  phoneNumber: string
  email?: string
  sportType: string
  startTime: string
  endTime: string
  durationUnits: number
  numberOfPlayers: number
  totalPrice: number
  paymentMethod: string
  paymentStatus: PaymentStatus
  bookingSource: BookingSource
  isGuest: boolean
  transactionRef?: string
  specialRequests?: string
}
