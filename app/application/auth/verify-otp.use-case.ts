import type { AuthActionResult, IAuthRepository } from '../../domain/auth/auth.repository'
import type { OtpVerificationPayload } from '../../domain/auth/auth.types'

export class VerifyOtpUseCase {
  constructor(private readonly authRepository: IAuthRepository) {}

  execute(payload: OtpVerificationPayload): Promise<AuthActionResult> {
    return this.authRepository.verifyOtp(payload)
  }
}
