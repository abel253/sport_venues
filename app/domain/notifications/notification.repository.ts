import type { EntityId } from '../shared/common.types'
import type { NotificationEntity } from './notification.entity'

export interface NotificationFeedResult {
  items: NotificationEntity[]
  unreadCount: number
}

export interface INotificationRepository {
  listUnread(): Promise<NotificationFeedResult>
  markAsRead(id: EntityId): Promise<void>
  markAllAsRead(): Promise<void>
}
