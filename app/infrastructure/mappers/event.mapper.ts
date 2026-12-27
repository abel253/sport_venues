import { resolveStorageUrl } from '../../core/config/storage.config'
import type { SportEventEntity } from '../../domain/events/event.entity'
import type { EventDto } from '../dto/events/event.dto'

export function toDomainEvent(dto: EventDto, apiBase?: string | null): SportEventEntity {
  return {
    id: dto.id,
    title: String(dto.title || dto.name || '').trim(),
    date: String(dto.date || ''),
    time: String(dto.time || ''),
    location: String(dto.location || dto.place || '').trim(),
    sport: String(dto.sport || dto.sport_type || '').trim(),
    description: String(dto.description || '').trim(),
    imageUrl: resolveStorageUrl(dto.image_url || dto.image || null, apiBase),
    organizer: dto.organizer ?? undefined,
    participants: dto.participants ?? undefined,
  }
}
