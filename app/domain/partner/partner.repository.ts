import type { EntityId } from '../shared/common.types'

export interface IPartnerRepository {
  getDashboard(): Promise<Record<string, any>>
  getEarnings(): Promise<Record<string, any>>
  listPayouts(): Promise<Record<string, any>[]>
  requestPayout(payload: Record<string, unknown>): Promise<Record<string, any>>
  listBankAccounts(): Promise<Record<string, any>[]>
  addBankAccount(payload: Record<string, unknown>): Promise<Record<string, any>>
  removeBankAccount(id: EntityId): Promise<void>
  getVerificationRequirements(): Promise<Record<string, any>[]>
  getVerificationStatus(): Promise<Record<string, any> | null>
  submitVerification(payload: FormData): Promise<Record<string, any>>
}
