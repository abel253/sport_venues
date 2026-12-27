export interface UserDto {
  id: number | string
  name?: string | null
  full_name?: string | null
  email?: string | null
  role?: string | null
  phone?: string | null
  phone_number?: string | null
  avatar?: string | null
  avatar_url?: string | null
  profile_photo_url?: string | null
  verification_status?: string | null
  rejection_reason?: string | null
  email_verified_at?: string | null
  created_at?: string | null
}

export interface AuthResponseDto {
  success?: boolean
  message?: string
  next_screen?: string
  token?: string
  user?: UserDto
  data?: {
    token?: string
    user?: UserDto
    next_screen?: string
    role?: string
  }
}
