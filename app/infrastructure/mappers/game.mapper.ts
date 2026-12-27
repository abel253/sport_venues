import type { GameEntity } from '../../domain/games/game.entity'
import type { GameDto } from '../dto/games/game.dto'

export function toDomainGame(dto: GameDto): GameEntity {
  return {
    id: dto.id,
    title: String(dto.title || dto.name || '').trim(),
    sport: String(dto.sport || dto.sport_type || '').trim(),
    location: String(dto.location || '').trim(),
    date: String(dto.date || ''),
    time: String(dto.time || ''),
    playersCount: dto.players_count !== null && dto.players_count !== undefined
      ? Number(dto.players_count)
      : undefined,
    maxPlayers: dto.max_players !== null && dto.max_players !== undefined
      ? Number(dto.max_players)
      : undefined,
    status: dto.status ?? undefined,
  }
}
