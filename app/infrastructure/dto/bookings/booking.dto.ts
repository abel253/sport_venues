export interface BookingDto {
  id: number | string
  booking_code?: string | null
  venue_id?: number | string
  venue_name?: string | null
  venue?: {
    id?: number | string
    name?: string | null
  } | null
  user?: {
    name?: string | null
    email?: string | null
  } | null
  customer?: {
    name?: string | null
  } | null
  user_name?: string | null
  customer_name?: string | null
  full_name?: string | null
  phone_number?: string | null
  email?: string | null
  is_guest?: boolean | number | null
  booking_source?: string | null
  source?: string | null
  sport_type?: string | null
  sport?: string | null
  start_time?: string | null
  end_time?: string | null
  time?: string | null
  number_of_players?: number | string | null
  total_price?: number | string | null
  price?: number | string | null
  status?: string | null
  payment_status?: string | null
  payment_method?: string | null
  payment_type?: string | null
  transaction_ref?: string | null
  payment_screenshot?: string | null
  payment_screenshot_url?: string | null
  screenshot_url?: string | null
  special_requests?: string | null
}
