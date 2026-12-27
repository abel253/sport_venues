import type { HttpMethod, IHttpClient } from '../../core/http/http.types'
import type { IAdminRepository } from '../../domain/admin/admin.repository'
import type { EntityId } from '../../domain/shared/common.types'
import { extractListFromEnvelope } from '../mappers/pagination.mapper'

export class HttpAdminRepository implements IAdminRepository {
  constructor(private readonly http: IHttpClient) {}

  async getDashboard(): Promise<Record<string, any>> {
    return await this.http.get<Record<string, any>>('/admin/dashboard')
  }

  async listVenues(): Promise<Record<string, any>[]> {
    const res = await this.http.get('/admin/venues')
    return extractListFromEnvelope<Record<string, any>>(res)
  }

  async listPendingApprovals(): Promise<Record<string, any>[]> {
    const res = await this.http.get('/admin/approvals/pending')
    return extractListFromEnvelope<Record<string, any>>(res)
  }

  async approveVenue(id: EntityId): Promise<void> {
    await this.http.post(`/admin/approvals/${id}/approve`)
  }

  async rejectVenue(id: EntityId, reason?: string): Promise<void> {
    await this.http.post(`/admin/approvals/${id}/reject`, reason ? { reason } : undefined)
  }

  async request<T = unknown>(
    method: HttpMethod,
    path: string,
    body?: unknown,
    query?: Record<string, unknown>,
  ): Promise<T> {
    return await this.http.request<T>(method, path, body, { query })
  }

  async downloadBlob(path: string): Promise<Blob> {
    return await this.http.get<Blob>(path, { responseType: 'blob' })
  }
}
