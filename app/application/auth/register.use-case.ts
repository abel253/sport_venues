import type { AuthActionResult, IAuthRepository } from '../../domain/auth/auth.repository'

export class RegisterUseCase {
  constructor(private readonly authRepository: IAuthRepository) {}

  execute(payload: FormData | Record<string, unknown>): Promise<AuthActionResult> {
    return this.authRepository.register(payload)
  }
}
