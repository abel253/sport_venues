import { defineStore } from 'pinia'
import { extractErrorMessage } from '~/core/errors/error-handler'
import type { NotificationEntity } from '~/domain/notifications/notification.entity'
import type { EntityId } from '~/domain/shared/common.types'

export const useNotificationsStore = defineStore('notifications', {
  state: () => ({
    items: [] as NotificationEntity[],
    unreadCount: 0,
    loading: false,
    error: null as string | null,
  }),

  actions: {
    async fetchUnread(): Promise<void> {
      const { $useCases } = useNuxtApp()
      this.loading = true
      this.error = null

      try {
        const feed = await $useCases.notifications.getNotifications.execute()
        this.items = feed.items
        this.unreadCount = feed.unreadCount
      } catch (err) {
        this.error = extractErrorMessage(err, 'Failed to load notifications.')
      } finally {
        this.loading = false
      }
    },

    async markAsRead(id: EntityId): Promise<void> {
      const { $useCases } = useNuxtApp()
      this.items = this.items.filter((n) => n.id !== id)
      this.unreadCount = Math.max(0, this.unreadCount - 1)

      try {
        await $useCases.notifications.markRead.execute(id)
      } catch (err) {
        this.error = extractErrorMessage(err, 'Failed to mark notification as read.')
      }
    },

    async markAllAsRead(): Promise<void> {
      const { $useCases } = useNuxtApp()
      this.items = []
      this.unreadCount = 0

      try {
        await $useCases.notifications.markAllRead.execute()
      } catch (err) {
        this.error = extractErrorMessage(err, 'Failed to mark all notifications as read.')
      }
    },

    reset() {
      this.items = []
      this.unreadCount = 0
      this.error = null
    },
  },
})
