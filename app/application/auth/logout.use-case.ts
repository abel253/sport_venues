import type { IAuthRepository } from '../../domain/auth/auth.repository'

export class LogoutUseCase {
  constructor(private readonly authRepository: IAuthRepository) {}

  execute(): Promise<void> {
    return this.authRepository.logout()
  }
}
