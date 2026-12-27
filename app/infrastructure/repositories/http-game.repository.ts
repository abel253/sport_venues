import type { IHttpClient } from '../../core/http/http.types'
import type { GameEntity } from '../../domain/games/game.entity'
import type { IGameRepository } from '../../domain/games/game.repository'
import type { GameFilterQuery } from '../../domain/games/game.types'
import type { EntityId } from '../../domain/shared/common.types'
import type { GameDto } from '../dto/games/game.dto'
import { toDomainGame } from '../mappers/game.mapper'
import { extractListFromEnvelope } from '../mappers/pagination.mapper'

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
    const res = await this.http.get<{ data?: GameDto } | GameDto>(`/games/${id}`, { skipAuth: true })
    const raw = (res as any)?.data ?? res
    return raw && (raw as GameDto).id ? toDomainGame(raw as GameDto) : null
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
