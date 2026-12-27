import type { UserEntity } from './user.entity'

export interface AuthSessionEntity {
  token: string
  user: UserEntity | null
}
