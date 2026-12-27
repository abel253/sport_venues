export interface NotificationDto {
  id: number | string
  type?: string | null
  category?: string | null
  title?: string | null
  message?: string | null
  body?: string | null
  url?: string | null
  link?: string | null
  data?: {
    url?: string | null
  } | null
  created_at?: string | null
  read_at?: string | null
  is_read?: boolean | number | null
}
