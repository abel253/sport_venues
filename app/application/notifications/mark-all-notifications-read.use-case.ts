import type { INotificationRepository } from '../../domain/notifications/notification.repository'

export class MarkAllNotificationsReadUseCase {
  constructor(private readonly notificationRepository: INotificationRepository) {}

  execute(): Promise<void> {
    return this.notificationRepository.markAllAsRead()
  }
}
