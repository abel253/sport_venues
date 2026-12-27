export type RegistrationAccountType = 'customer' | 'partner'

export interface LoginCredentials {
  email: string
  password: string
}

export interface OtpVerificationPayload {
  email: string
  otp: string
}
