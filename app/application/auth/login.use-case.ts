import type { AuthActionResult, IAuthRepository } from '../../domain/auth/auth.repository'
import type { LoginCredentials } from '../../domain/auth/auth.types'

export class LoginUseCase {
  constructor(private readonly authRepository: IAuthRepository) {}

  execute(credentials: LoginCredentials): Promise<AuthActionResult> {
    return this.authRepository.login(credentials)
  }
}
