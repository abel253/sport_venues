import type { EntityId } from '../shared/common.types'

export interface GameEntity {
  id: EntityId
  title: string
  sport: string
  location: string
  date: string
  time: string
  playersCount?: number
  maxPlayers?: number
  status?: string
}
