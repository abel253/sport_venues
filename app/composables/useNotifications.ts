import { ApiError } from '~/core/errors/api-error'
import { useAdminStore } from '~/stores/admin'
import { useAuthStore } from '~/stores/auth'
import { useNotificationsStore } from '~/stores/notifications'

export type NotificationType = 'contact' | 'admin_reply' | 'approval' | 'booking' | 'system'

export interface AppNotification {
  id: string | number
  type: NotificationType
  title: string
  message: string
  url: string
  created_at: string
  read_at?: string | null
  source?: 'notifications' | 'contact_fallback' | 'approval_fallback'
  source_id?: number
}

export function useNotifications() {
  const adminStore = useAdminStore()
  const authStore = useAuthStore()
  const notificationsStore = useNotificationsStore()

  const notifications = useState<AppNotification[]>('app_notifications', () => [])
  const unreadCount = useState<number>('app_notifications_unread', () => 0)
  const loading = useState<boolean>('app_notifications_loading', () => false)

  const resolveDefaultUrl = (type: NotificationType): string => {
    const role = String(authStore.user?.role || '').toLowerCase()
    if (role === 'admin') {
      if (type === 'contact') return '/admin/messages'
      if (type === 'approval') return '/admin/approvals'
      if (type === 'booking') return '/admin/bookings'
      return '/admin'
    }
    if (role === 'partner' || role === 'owner') {
      if (type === 'admin_reply') return '/my-messages'
      if (type === 'booking') return '/partner/bookings'
      if (type === 'approval') return '/partner/my-venue'
      return '/partner'
    }
    if (type === 'admin_reply' || type === 'contact') return '/my-messages'
    if (type === 'booking') return '/profile'
    return '/'
  }

  const fetchAdminFallback = async () => {
    const items: AppNotification[] = []

    const [contactRes, approvalsRes] = await Promise.allSettled([
      adminStore.request('GET', '/admin/contact-messages', undefined, { status: 'unread' }),
      adminStore.listPendingApprovals(),
    ])

    if (contactRes.status === 'fulfilled' && contactRes.value) {
      const list = Array.isArray(contactRes.value?.data)
        ? contactRes.value.data
        : Array.isArray(contactRes.value)
          ? contactRes.value
          : []
      for (const msg of list) {
        items.push({
          id: `contact-${msg.id}`,
          type: 'contact',
          title: `Contact: ${msg.subject || 'New Inquiry'}`,
          message: `${msg.full_name || 'Visitor'}: ${String(msg.message || '').slice(0, 80)}`,
          url: '/admin/messages',
          created_at: msg.created_at || new Date().toISOString(),
          read_at: null,
          source: 'contact_fallback',
          source_id: msg.id,
        })
      }
    }

    if (approvalsRes.status === 'fulfilled' && approvalsRes.value) {
      const list = Array.isArray(approvalsRes.value?.data)
        ? approvalsRes.value.data
        : Array.isArray(approvalsRes.value)
          ? approvalsRes.value
          : []
      for (const v of list) {
        items.push({
          id: `approval-${v.id}`,
          type: 'approval',
          title: 'Pending Venue Approval',
          message: `${v.name || 'Venue'} awaiting review`,
          url: '/admin/approvals',
          created_at: v.created_at || new Date().toISOString(),
          read_at: null,
          source: 'approval_fallback',
          source_id: v.id,
        })
      }
    }

    items.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    notifications.value = items
    unreadCount.value = items.length
  }

  const fetchNotifications = async () => {
    authStore.init()
    if (!authStore.token) {
      notifications.value = []
      unreadCount.value = 0
      notificationsStore.reset()
      return
    }

    loading.value = true
    try {
      await notificationsStore.fetchUnread()

      if (notificationsStore.error && String(authStore.user?.role || '').toLowerCase() === 'admin') {
        await fetchAdminFallback()
        return
      }

      notifications.value = notificationsStore.items.map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        message: n.message,
        url: n.url && n.url !== '/' ? n.url : resolveDefaultUrl(n.type),
        created_at: n.createdAt || new Date().toISOString(),
        read_at: n.readAt ?? null,
        source: 'notifications',
      }))
      unreadCount.value = notificationsStore.unreadCount
    } catch (error: unknown) {
      const status = error instanceof ApiError ? error.status : 0
      const role = String(authStore.user?.role || '').toLowerCase()
      if ((status === 404 || status === 405) && role === 'admin') {
        await fetchAdminFallback()
      }
    } finally {
      loading.value = false
    }
  }

  const markAsRead = async (item: AppNotification) => {
    notifications.value = notifications.value.filter((n) => n.id !== item.id)
    unreadCount.value = Math.max(0, unreadCount.value - 1)

    if (!authStore.token) return

    try {
      if (item.source === 'contact_fallback' && item.source_id) {
        await adminStore.request('PATCH', `/admin/contact-messages/${item.source_id}/status`, { status: 'read' })
        const unreadMsgs = useState<number>('admin-unread-messages', () => 0)
        unreadMsgs.value = Math.max(0, unreadMsgs.value - 1)
      } else if (item.source === 'notifications') {
        await notificationsStore.markAsRead(item.id)
      }
    } catch {
      // Keep UI responsive even if mark-read fails transiently
    }
  }

  const markAllAsRead = async () => {
    const current = [...notifications.value]
    notifications.value = []
    unreadCount.value = 0

    if (!authStore.token || current.length === 0) return

    try {
      const hasPrimary = current.some((n) => n.source === 'notifications')
      if (hasPrimary) {
        await notificationsStore.markAllAsRead()
      } else {
        await Promise.allSettled(
          current
            .filter((n) => n.source === 'contact_fallback' && n.source_id)
            .map((n) =>
              adminStore.request('PATCH', `/admin/contact-messages/${n.source_id}/status`, { status: 'read' }),
            ),
        )
        const unreadMsgs = useState<number>('admin-unread-messages', () => 0)
        unreadMsgs.value = 0
      }
    } catch {
      // Ignore transient errors
    }
  }

  const formatRelativeTime = (iso: string): string => {
    const ts = new Date(iso).getTime()
    if (Number.isNaN(ts)) return 'Recently'
    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000))
    if (diffSec < 60) return 'Just now'
    const mins = Math.floor(diffSec / 60)
    if (mins < 60) return `${mins} min${mins === 1 ? '' : 's'} ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs} hour${hrs === 1 ? '' : 's'} ago`
    const days = Math.floor(hrs / 24)
    if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  return {
    notifications,
    unreadCount,
    loading,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    formatRelativeTime,
  }
}
