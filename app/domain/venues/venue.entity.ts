import type { EntityId } from '../shared/common.types'

export type VenueApprovalStatus = 'pending' | 'approved' | 'rejected' | 'active' | 'inactive'

export interface VenueReviewEntity {
  id?: EntityId
  userName: string
  rating: number
  comment: string
  createdAt?: string
}

export interface VenueEntity {
  id: EntityId
  name: string
  description?: string
  location?: string
  city?: string
  subCity?: string
  sportTypes: string[]
  pricePerHour?: number
  pricePerDay?: number
  pricePerWeek?: number
  rating?: number
  reviewsCount?: number
  reviews?: VenueReviewEntity[]
  imageUrl?: string | null
  galleryImages?: string[]
  amenities?: string[]
  operatingHours?: string
  contactPhone?: string
  contactEmail?: string
  googleMapsUrl?: string
  status?: VenueApprovalStatus
}
