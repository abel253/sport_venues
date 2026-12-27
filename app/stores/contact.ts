import { defineStore } from 'pinia'

export const useContactStore = defineStore('contact', {
  actions: {
    async submitMessage(payload: FormData): Promise<Record<string, any>> {
      const { $useCases } = useNuxtApp()
      return await $useCases.contact!.submitContactMessage(payload)
    },
    async listMyMessages(): Promise<Record<string, any>[]> {
      const { $useCases } = useNuxtApp()
      return await $useCases.contact!.listMyMessages()
    },
    async getAboutData(): Promise<Record<string, any> | null> {
      const { $useCases } = useNuxtApp()
      return await $useCases.contact!.getAboutData()
    },
  },
})
