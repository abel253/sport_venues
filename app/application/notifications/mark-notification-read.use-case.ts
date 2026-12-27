import type { INotificationRepository } from '../../domain/notifications/notification.repository'
import type { EntityId } from '../../domain/shared/common.types'

export class MarkNotificationReadUseCase {
  constructor(private readonly notificationRepository: INotificationRepository) {}

  execute(id: EntityId): Promise<void> {
    return this.notificationRepository.markAsRead(id)
  }
}
