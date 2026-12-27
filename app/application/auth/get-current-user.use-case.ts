import type { IAuthRepository } from '../../domain/auth/auth.repository'
import type { UserEntity } from '../../domain/auth/user.entity'

export class GetCurrentUserUseCase {
  constructor(private readonly authRepository: IAuthRepository) {}

  execute(): Promise<UserEntity | null> {
    return this.authRepository.me()
  }
}
