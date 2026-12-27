import type { IHttpClient } from '../../core/http/http.types'
import type { IPartnerRepository } from '../../domain/partner/partner.repository'
import type { EntityId } from '../../domain/shared/common.types'
import { extractListFromEnvelope } from '../mappers/pagination.mapper'

export class HttpPartnerRepository implements IPartnerRepository {
  constructor(private readonly http: IHttpClient) {}

  async getDashboard(): Promise<Record<string, any>> {
    return await this.http.get<Record<string, any>>('/partner/dashboard')
  }

  async getEarnings(): Promise<Record<string, any>> {
    return await this.http.get<Record<string, any>>('/partner/earnings')
  }

  async listPayouts(): Promise<Record<string, any>[]> {
    const res = await this.http.get('/partner/payouts')
    return extractListFromEnvelope<Record<string, any>>(res)
  }

  async requestPayout(payload: Record<string, unknown>): Promise<Record<string, any>> {
    return await this.http.post<Record<string, any>>('/partner/payouts/request', payload)
  }

  async listBankAccounts(): Promise<Record<string, any>[]> {
    const res = await this.http.get('/partner/bank-accounts')
    return extractListFromEnvelope<Record<string, any>>(res)
  }

  async addBankAccount(payload: Record<string, unknown>): Promise<Record<string, any>> {
    return await this.http.post<Record<string, any>>('/partner/bank-accounts', payload)
  }

  async removeBankAccount(id: EntityId): Promise<void> {
    await this.http.delete(`/partner/bank-accounts/${id}`)
  }

  async getVerificationRequirements(): Promise<Record<string, any>[]> {
    const res = await this.http.get('/partner/verification/requirements')
    return extractListFromEnvelope<Record<string, any>>(res)
  }

  async getVerificationStatus(): Promise<Record<string, any> | null> {
    return await this.http.get<Record<string, any>>('/partner/verification/status').catch(() => null)
  }

  async submitVerification(payload: FormData): Promise<Record<string, any>> {
    return await this.http.post<Record<string, any>>('/partner/verification/submit', payload)
  }
}
