import type { IHttpClient } from '../../core/http/http.types'
import type { AuthActionResult, IAuthRepository } from '../../domain/auth/auth.repository'
import type { LoginCredentials, OtpVerificationPayload } from '../../domain/auth/auth.types'
import type { UserEntity } from '../../domain/auth/user.entity'
import type { AuthResponseDto, UserDto } from '../dto/auth/auth.dto'
import { toDomainUser } from '../mappers/auth.mapper'
import { unwrapEnvelope } from '../mappers/pagination.mapper'

export class HttpAuthRepository implements IAuthRepository {
  constructor(
    private readonly http: IHttpClient,
    private readonly apiBase?: string | null,
  ) {}

  private mapAuthResponse(res: AuthResponseDto): AuthActionResult {
    const token = res.data?.token || res.token
    const rawUser = res.data?.user || res.user
    const user = rawUser ? toDomainUser(rawUser, this.apiBase) : null

    return {
      success: res.success !== false,
      message: String(res.message || ''),
      nextScreen: res.data?.next_screen || res.next_screen,
      session: token ? { token, user } : null,
      raw: res as unknown as Record<string, any>,
    }
  }

  async login(credentials: LoginCredentials): Promise<AuthActionResult> {
    const res = await this.http.post<AuthResponseDto>('/auth/login', credentials, { skipAuth: true })
    return this.mapAuthResponse(res)
  }

  async register(payload: FormData | Record<string, unknown>): Promise<AuthActionResult> {
    const res = await this.http.post<AuthResponseDto>('/auth/register', payload, { skipAuth: true })
    return this.mapAuthResponse(res)
  }

  async sendOtp(payload: { email?: string; phone?: string; name?: string }): Promise<AuthActionResult> {
    const res = await this.http.post<AuthResponseDto>('/auth/send-otp', payload, { skipAuth: true })
    return this.mapAuthResponse(res)
  }

  async verifyOtp(payload: OtpVerificationPayload): Promise<AuthActionResult> {
    const res = await this.http.post<AuthResponseDto>('/auth/verify-otp', payload, { skipAuth: true })
    return this.mapAuthResponse(res)
  }

  async completeProfile(payload: {
    name: string
    password: string
    password_confirmation: string
  }): Promise<AuthActionResult> {
    const res = await this.http.post<AuthResponseDto>('/auth/complete-profile', payload)
    return this.mapAuthResponse(res)
  }

  async forgotPassword(payload: { email: string }): Promise<Record<string, any>> {
    return await this.http.post<Record<string, any>>('/auth/forgot-password', payload, { skipAuth: true })
  }

  async resetPassword(payload: {
    email: string
    otp: string
    password: string
    password_confirmation: string
  }): Promise<Record<string, any>> {
    return await this.http.post<Record<string, any>>('/auth/reset-password', payload, { skipAuth: true })
  }

  async me(): Promise<UserEntity | null> {
    const res = await this.http.get<unknown>('/auth/me')
    const dataNode = unwrapEnvelope<unknown>(res, ['data'])
    const raw = unwrapEnvelope<UserDto>(dataNode, ['user'])
    return raw && raw.id ? toDomainUser(raw, this.apiBase) : null
  }

  async updateProfile(payload: FormData | Record<string, unknown>): Promise<Record<string, any>> {
    return await this.http.post<Record<string, any>>('/auth/profile', payload)
  }

  async logout(): Promise<void> {
    await this.http.post('/auth/logout')
  }
}
