import type { NotificationCategory, NotificationEntity } from '../../domain/notifications/notification.entity'
import type { NotificationDto } from '../dto/notifications/notification.dto'

function normalizeCategory(raw?: string | null): NotificationCategory {
  const value = String(raw || '').toLowerCase()
  if (value.includes('admin_reply') || value.includes('reply')) return 'admin_reply'
  if (value.includes('contact') || value.includes('message') || value.includes('feedback')) return 'contact'
  if (value.includes('approval') || value.includes('venue') || value.includes('partner')) return 'approval'
  if (value.includes('booking')) return 'booking'
  return 'system'
}

export function toDomainNotification(dto: NotificationDto): NotificationEntity {
  return {
    id: dto.id,
    type: normalizeCategory(dto.type || dto.category),
    title: String(dto.title || 'Notification'),
    message: String(dto.message || dto.body || ''),
    url: String(dto.url || dto.link || dto.data?.url || '/'),
    createdAt: String(dto.created_at || ''),
    readAt: dto.read_at ?? null,
  }
}
