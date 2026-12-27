import type { EntityId } from '../shared/common.types'
import type { GameEntity } from './game.entity'
import type { GameFilterQuery } from './game.types'

export interface IGameRepository {
  list(query?: GameFilterQuery): Promise<GameEntity[]>
  getById(id: EntityId): Promise<GameEntity | null>
  listMine(): Promise<GameEntity[]>
  join(id: EntityId): Promise<void>
  leave(id: EntityId): Promise<void>
}
