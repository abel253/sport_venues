import { defineStore } from 'pinia'
import type { EntityId } from '~/domain/shared/common.types'

export const usePartnerStore = defineStore('partner', {
  actions: {
    async fetchDashboard(): Promise<Record<string, any>> {
      const { $useCases } = useNuxtApp()
      return await $useCases.partner!.getDashboard()
    },
    async fetchEarnings(): Promise<Record<string, any>> {
      const { $useCases } = useNuxtApp()
      return await $useCases.partner!.getEarnings()
    },
    async listPayouts(): Promise<Record<string, any>[]> {
      const { $useCases } = useNuxtApp()
      return await $useCases.partner!.listPayouts()
    },
    async requestPayout(payload: Record<string, unknown>): Promise<Record<string, any>> {
      const { $useCases } = useNuxtApp()
      return await $useCases.partner!.requestPayout(payload)
    },
    async listBankAccounts(): Promise<Record<string, any>[]> {
      const { $useCases } = useNuxtApp()
      return await $useCases.partner!.listBankAccounts()
    },
    async addBankAccount(payload: Record<string, unknown>): Promise<Record<string, any>> {
      const { $useCases } = useNuxtApp()
      return await $useCases.partner!.addBankAccount(payload)
    },
    async removeBankAccount(id: EntityId): Promise<void> {
      const { $useCases } = useNuxtApp()
      await $useCases.partner!.removeBankAccount(id)
    },
    async getVerificationRequirements(): Promise<Record<string, any>[]> {
      const { $useCases } = useNuxtApp()
      return await $useCases.partner!.getVerificationRequirements()
    },
    async getVerificationStatus(): Promise<Record<string, any> | null> {
      const { $useCases } = useNuxtApp()
      return await $useCases.partner!.getVerificationStatus()
    },
    async submitVerification(payload: FormData): Promise<Record<string, any>> {
      const { $useCases } = useNuxtApp()
      return await $useCases.partner!.submitVerification(payload)
    },
  },
})
