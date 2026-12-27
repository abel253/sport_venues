import { defineStore } from 'pinia'
import type { HttpMethod } from '~/core/http/http.types'
import type { EntityId } from '~/domain/shared/common.types'

export const useAdminStore = defineStore('admin', {
  actions: {
    async fetchDashboard(): Promise<Record<string, any>> {
      const { $useCases } = useNuxtApp()
      return await $useCases.admin!.getDashboard()
    },
    async listVenues(): Promise<Record<string, any>[]> {
      const { $useCases } = useNuxtApp()
      return await $useCases.admin!.listVenues()
    },
    async listPendingApprovals(): Promise<Record<string, any>[]> {
      const { $useCases } = useNuxtApp()
      return await $useCases.admin!.listPendingApprovals()
    },
    async approveVenue(id: EntityId): Promise<void> {
      const { $useCases } = useNuxtApp()
      await $useCases.admin!.approveVenue(id)
    },
    async rejectVenue(id: EntityId, reason?: string): Promise<void> {
      const { $useCases } = useNuxtApp()
      await $useCases.admin!.rejectVenue(id, reason)
    },
    async request<T = unknown>(
      method: HttpMethod,
      path: string,
      body?: unknown,
      query?: Record<string, unknown>,
    ): Promise<T> {
      const { $useCases } = useNuxtApp()
      return await $useCases.admin!.request<T>(method, path, body, query)
    },
    async downloadBlob(path: string): Promise<Blob> {
      const { $useCases } = useNuxtApp()
      return await $useCases.admin!.downloadBlob(path)
    },
  },
})
