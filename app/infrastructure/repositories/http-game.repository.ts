import type { IHttpClient } from '../../core/http/http.types'
import type { GameEntity } from '../../domain/games/game.entity'
import type { IGameRepository } from '../../domain/games/game.repository'
import type { GameFilterQuery } from '../../domain/games/game.types'
import type { EntityId } from '../../domain/shared/common.types'
import type { GameDto } from '../dto/games/game.dto'
import { toDomainGame } from '../mappers/game.mapper'
import { extractListFromEnvelope, unwrapEnvelope } from '../mappers/pagination.mapper'

export class HttpGameRepository implements IGameRepository {
  constructor(private readonly http: IHttpClient) {}

  async list(query?: GameFilterQuery): Promise<GameEntity[]> {
    const res = await this.http.get('/games', {
      query: query as Record<string, unknown> | undefined,
      skipAuth: true,
    })
    return extractListFromEnvelope<GameDto>(res).map(toDomainGame)
  }

  async getById(id: EntityId): Promise<GameEntity | null> {
    const res = await this.http.get<unknown>(`/games/${id}`, { skipAuth: true })
    const raw = unwrapEnvelope<GameDto>(res, ['data'])
    return raw && raw.id ? toDomainGame(raw) : null
  }

  async listMine(): Promise<GameEntity[]> {
    const res = await this.http.get('/my-games')
    return extractListFromEnvelope<GameDto>(res).map(toDomainGame)
  }

  async join(id: EntityId): Promise<void> {
    await this.http.post(`/games/${id}/join`)
  }

  async leave(id: EntityId): Promise<void> {
    await this.http.post(`/games/${id}/leave`)
  }
}
