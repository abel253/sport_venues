import type { AuthSessionEntity } from './auth-session.entity'
import type { LoginCredentials, OtpVerificationPayload } from './auth.types'
import type { UserEntity } from './user.entity'

export interface AuthActionResult {
  success: boolean
  message: string
  nextScreen?: string
  session?: AuthSessionEntity | null
  raw?: Record<string, any>
}

export interface IAuthRepository {
  login(credentials: LoginCredentials): Promise<AuthActionResult>
  register(payload: FormData | Record<string, unknown>): Promise<AuthActionResult>
  sendOtp(payload: { email?: string; phone?: string; name?: string }): Promise<AuthActionResult>
  verifyOtp(payload: OtpVerificationPayload): Promise<AuthActionResult>
  completeProfile(payload: { name: string; password: string; password_confirmation: string }): Promise<AuthActionResult>
  forgotPassword(payload: { email: string }): Promise<Record<string, any>>
  resetPassword(payload: {
    email: string
    otp: string
    password: string
    password_confirmation: string
  }): Promise<Record<string, any>>
  me(): Promise<UserEntity | null>
  updateProfile(payload: FormData | Record<string, unknown>): Promise<Record<string, any>>
  logout(): Promise<void>
}
