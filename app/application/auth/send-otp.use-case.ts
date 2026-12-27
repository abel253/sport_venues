import type { AuthActionResult, IAuthRepository } from '../../domain/auth/auth.repository'

export class SendOtpUseCase {
  constructor(private readonly authRepository: IAuthRepository) {}

  execute(payload: { email?: string; phone?: string; name?: string }): Promise<AuthActionResult> {
    return this.authRepository.sendOtp(payload)
  }
}
