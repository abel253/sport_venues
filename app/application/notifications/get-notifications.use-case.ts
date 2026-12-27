import type {
  INotificationRepository,
  NotificationFeedResult,
} from '../../domain/notifications/notification.repository'

export class GetNotificationsUseCase {
  constructor(private readonly notificationRepository: INotificationRepository) {}

  execute(): Promise<NotificationFeedResult> {
    return this.notificationRepository.listUnread()
  }
}
