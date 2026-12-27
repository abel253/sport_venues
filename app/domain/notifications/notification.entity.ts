import type { EntityId } from '../shared/common.types'

export type NotificationCategory = 'contact' | 'admin_reply' | 'approval' | 'booking' | 'system'

export interface NotificationEntity {
  id: EntityId
  type: NotificationCategory
  title: string
  message: string
  url: string
  createdAt: string
  readAt?: string | null
}
