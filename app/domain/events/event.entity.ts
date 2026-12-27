import type { EntityId } from '../shared/common.types'

export interface SportEventEntity {
  id: EntityId
  title: string
  date: string
  time: string
  location: string
  sport: string
  description: string
  imageUrl?: string | null
  organizer?: string
  participants?: string
}
