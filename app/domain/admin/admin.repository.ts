import type { EntityId } from '../shared/common.types'

export interface IAdminRepository {
  getDashboard(): Promise<Record<string, any>>
  listVenues(): Promise<Record<string, any>[]>
  listPendingApprovals(): Promise<Record<string, any>[]>
  approveVenue(id: EntityId): Promise<void>
  rejectVenue(id: EntityId, reason?: string): Promise<void>
  request(method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', path: string, body?: unknown, query?: Record<string, unknown>): Promise<any>
  downloadBlob(path: string): Promise<Blob>
}
