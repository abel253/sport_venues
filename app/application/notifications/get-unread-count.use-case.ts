import type { INotificationRepository } from '../../domain/notifications/notification.repository'

export class GetUnreadCountUseCase {
  constructor(private readonly notificationRepository: INotificationRepository) {}

  async execute(): Promise<number> {
    const feed = await this.notificationRepository.listUnread()
    return feed.unreadCount
  }
}
