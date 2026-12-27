import type { AuthActionResult, IAuthRepository } from '../../domain/auth/auth.repository'

export class CompleteProfileUseCase {
  constructor(private readonly authRepository: IAuthRepository) {}

  execute(payload: {
    name: string
    password: string
    password_confirmation: string
  }): Promise<AuthActionResult> {
    return this.authRepository.completeProfile(payload)
  }
}
