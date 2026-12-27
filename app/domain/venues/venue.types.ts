export type TimeSlotStatus = 'OPEN' | 'CLOSED' | 'BLOCKED' | 'BOOKED'

export interface VenueTimeSlot {
  id: number
  time: string
  startTime: string
  endTime: string
  startHour: number
  endHour: number
  status: TimeSlotStatus
  isBookable: boolean
}

export interface VenueFilterQuery {
  search?: string
  sport?: string
  city?: string
  page?: number
}
