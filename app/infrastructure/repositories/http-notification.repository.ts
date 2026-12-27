import type { IHttpClient } from '../../core/http/http.types'
import type {
  INotificationRepository,
  NotificationFeedResult,
} from '../../domain/notifications/notification.repository'
import type { EntityId } from '../../domain/shared/common.types'
import type { NotificationDto } from '../dto/notifications/notification.dto'
import { toDomainNotification } from '../mappers/notification.mapper'
import { extractListFromEnvelope } from '../mappers/pagination.mapper'

export class HttpNotificationRepository implements INotificationRepository {
  constructor(private readonly http: IHttpClient) {}

  async listUnread(): Promise<NotificationFeedResult> {
    const res = await this.http.get<{ unread_count?: number } | NotificationDto[]>(
      '/notifications',
      { query: { unread_only: 1 } },
    )
    const rawList = extractListFromEnvelope<NotificationDto>(res)
    const items = rawList
      .filter((n) => !n.read_at && n.is_read !== true)
      .map(toDomainNotification)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    const unreadCount =
      !Array.isArray(res) && typeof res?.unread_count === 'number'
        ? res.unread_count
        : items.length

    return { items, unreadCount }
  }

  async markAsRead(id: EntityId): Promise<void> {
    await this.http.patch(`/notifications/${id}/read`)
  }

  async markAllAsRead(): Promise<void> {
    await this.http.patch('/notifications/read-all')
  }
}
