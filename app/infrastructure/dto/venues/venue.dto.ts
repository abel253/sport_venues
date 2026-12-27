export interface VenueReviewDto {
  id?: number | string
  user_name?: string | null
  author?: string | null
  rating?: number | string | null
  comment?: string | null
  text?: string | null
  created_at?: string | null
}

export interface VenueDto {
  id: number | string
  name?: string | null
  description?: string | null
  location?: string | null
  city?: string | null
  sub_city?: string | null
  sport_type?: string | string[] | null
  sport_types?: string | string[] | null
  price_per_hour?: number | string | null
  price_per_day?: number | string | null
  price_per_week?: number | string | null
  rating?: number | string | null
  reviews_count?: number | string | null
  reviews?: VenueReviewDto[] | null
  image?: string | null
  image_url?: string | null
  image_full_url?: string | null
  images?: string[] | null
  gallery?: string[] | null
  photos?: string[] | null
  amenities?: string | string[] | null
  facilities?: string | string[] | null
  features?: string | string[] | null
  opening_time?: string | null
  closing_time?: string | null
  operating_hours?: string | null
  phone?: string | null
  contact_phone?: string | null
  email?: string | null
  contact_email?: string | null
  latitude?: number | string | null
  longitude?: number | string | null
  google_maps_url?: string | null
  map_url?: string | null
  status?: string | null
}

export interface TimeSlotDto {
  id?: number | string
  time?: string
  start_time?: string
  end_time?: string
  start_hour?: number | string
  end_hour?: number | string
  hour?: number | string
  status?: string
  is_bookable?: boolean
  is_closed?: boolean
  is_blocked?: boolean
  is_booked?: boolean
  isBooked?: boolean
}
