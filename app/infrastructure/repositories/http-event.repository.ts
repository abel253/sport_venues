import type { IHttpClient } from '../../core/http/http.types'
import type { SportEventEntity } from '../../domain/events/event.entity'
import type { IEventRepository } from '../../domain/events/event.repository'
import type { EventFilterQuery } from '../../domain/events/event.types'
import type { EntityId } from '../../domain/shared/common.types'
import type { EventDto } from '../dto/events/event.dto'
import { toDomainEvent } from '../mappers/event.mapper'
import { extractListFromEnvelope, unwrapEnvelope } from '../mappers/pagination.mapper'

export class HttpEventRepository implements IEventRepository {
  constructor(
    private readonly http: IHttpClient,
    private readonly apiBase?: string | null,
  ) {}

  async list(query?: EventFilterQuery): Promise<SportEventEntity[]> {
    const res = await this.http.get('/events', {
      query: query as Record<string, unknown> | undefined,
      skipAuth: true,
    })
    return extractListFromEnvelope<EventDto>(res).map((dto) => toDomainEvent(dto, this.apiBase))
  }

  async getById(id: EntityId): Promise<SportEventEntity | null> {
    const res = await this.http.get<unknown>(`/events/${id}`, { skipAuth: true })
    const raw = unwrapEnvelope<EventDto>(res, ['data'])
    return raw && raw.id ? toDomainEvent(raw, this.apiBase) : null
  }

  async listMine(): Promise<SportEventEntity[]> {
    const res = await this.http.get('/my-events')
    return extractListFromEnvelope<EventDto>(res).map((dto) => toDomainEvent(dto, this.apiBase))
  }

  async join(id: EntityId): Promise<void> {
    await this.http.post(`/events/${id}/join`)
  }

  async leave(id: EntityId): Promise<void> {
    await this.http.post(`/events/${id}/leave`)
  }
}
