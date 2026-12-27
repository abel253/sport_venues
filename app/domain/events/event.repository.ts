import type { EntityId } from '../shared/common.types'
import type { SportEventEntity } from './event.entity'
import type { EventFilterQuery } from './event.types'

export interface IEventRepository {
  list(query?: EventFilterQuery): Promise<SportEventEntity[]>
  getById(id: EntityId): Promise<SportEventEntity | null>
  listMine(): Promise<SportEventEntity[]>
  join(id: EntityId): Promise<void>
  leave(id: EntityId): Promise<void>
}
