import { useAuthStore } from '~/stores/auth'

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
  const authStore = useAuthStore()
  const config = useRuntimeConfig()

  const notifications = useState<AppNotification[]>('app_notifications', () => [])
  const unreadCount = useState<number>('app_notifications_unread', () => 0)
  const loading = useState<boolean>('app_notifications_loading', () => false)

  const apiBase = computed(() => {
    const base = String(
      config.public.apiBase || 'https://combolojo.etsgood.com/api'
    ).replace(/\/+$/, '')
    return base.endsWith('/api') ? base : `${base}/api`
  })

  const getToken = () => {
    if (authStore.token) return authStore.token
    if (import.meta.client) {
      return localStorage.getItem('auth_token') || localStorage.getItem('token') || ''
    }
    return ''
  }

  const normalizeType = (rawType: unknown): NotificationType => {
    const t = String(rawType || '').toLowerCase()
    if (t.includes('admin_reply') || t.includes('reply')) {
      return 'admin_reply'
    }
    if (t.includes('contact') || t.includes('message') || t.includes('feedback')) {
      return 'contact'
    }
    if (t.includes('approval') || t.includes('venue') || t.includes('partner')) {
      return 'approval'
    }
    if (t.includes('booking')) {
      return 'booking'
    }
    return 'system'
  }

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

  const fetchAdminFallback = async (token: string) => {
    const items: AppNotification[] = []

    const [contactRes, approvalsRes] = await Promise.allSettled([
      $fetch<any>(`${apiBase.value}/admin/contact-messages`, {
        query: { status: 'unread' },
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      }),
      $fetch<any>(`${apiBase.value}/admin/approvals/pending`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      }),
    ])

    if (contactRes.status === 'fulfilled') {
      const list = Array.isArray(contactRes.value?.data)
        ? contactRes.value.data
        : Array.isArray(contactRes.value)
          ? contactRes.value
          : []
      list
        .filter((m: any) => m.status === 'unread')
        .forEach((m: any) => {
          items.push({
            id: `contact-${m.id}`,
            type: 'contact',
            title: `Contact: ${m.subject || 'New Feedback'}`,
            message: `${m.full_name || m.email || 'User'}: ${m.message || ''}`,
            url: '/admin/messages',
            created_at: m.created_at || new Date().toISOString(),
            source: 'contact_fallback',
            source_id: m.id,
          })
        })
    }

    if (approvalsRes.status === 'fulfilled') {
      const list = Array.isArray(approvalsRes.value?.data)
        ? approvalsRes.value.data
        : Array.isArray(approvalsRes.value?.venues)
          ? approvalsRes.value.venues
          : Array.isArray(approvalsRes.value)
            ? approvalsRes.value
            : []
      list.forEach((v: any) => {
        items.push({
          id: `approval-${v.id}`,
          type: 'approval',
          title: 'Pending Venue Approval',
          message: `${v.name || 'New venue'} in ${v.city || 'Ethiopia'} awaits review.`,
          url: '/admin/approvals',
          created_at: v.created_at || new Date().toISOString(),
          source: 'approval_fallback',
          source_id: v.id,
        })
      })
    }

    items.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )
    notifications.value = items
    unreadCount.value = items.length
  }

  const fetchNotifications = async () => {
    const token = getToken()
    if (!token) {
      notifications.value = []
      unreadCount.value = 0
      return
    }

    loading.value = true
    try {
      const res: any = await $fetch(`${apiBase.value}/notifications`, {
        query: { unread_only: 1 },
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      })

      const rawList = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.notifications)
          ? res.notifications
          : Array.isArray(res)
            ? res
            : []

      const normalized: AppNotification[] = rawList
        .filter((n: any) => !n.read_at && n.is_read !== true)
        .map((n: any) => {
          const type = normalizeType(n.type || n.category)
          return {
            id: n.id,
            type,
            title: n.title || 'Notification',
            message: n.message || n.body || '',
            url: n.url || n.link || resolveDefaultUrl(type),
            created_at: n.created_at || new Date().toISOString(),
            read_at: n.read_at ?? null,
            source: 'notifications',
          }
        })
        .sort(
          (a: AppNotification, b: AppNotification) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        )

      notifications.value = normalized
      unreadCount.value =
        typeof res?.unread_count === 'number' ? res.unread_count : normalized.length
    } catch (error: any) {
      const status = error?.status || error?.statusCode
      const role = String(authStore.user?.role || '').toLowerCase()
      if ((status === 404 || status === 405) && role === 'admin') {
        await fetchAdminFallback(token)
      }
    } finally {
      loading.value = false
    }
  }

  const markAsRead = async (item: AppNotification) => {
    const token = getToken()
    notifications.value = notifications.value.filter((n) => n.id !== item.id)
    unreadCount.value = Math.max(0, unreadCount.value - 1)

    if (!token) return

    try {
      if (item.source === 'contact_fallback' && item.source_id) {
        await $fetch(`${apiBase.value}/admin/contact-messages/${item.source_id}/status`, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          body: { status: 'read' },
        })
        const unreadMsgs = useState<number>('admin-unread-messages', () => 0)
        unreadMsgs.value = Math.max(0, unreadMsgs.value - 1)
      } else if (item.source === 'notifications') {
        await $fetch(`${apiBase.value}/notifications/${item.id}/read`, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
        })
      }
    } catch {
      // Keep UI responsive even if mark-read fails transiently
    }
  }

  const markAllAsRead = async () => {
    const token = getToken()
    const current = [...notifications.value]
    notifications.value = []
    unreadCount.value = 0

    if (!token || current.length === 0) return

    try {
      const hasPrimary = current.some((n) => n.source === 'notifications')
      if (hasPrimary) {
        await $fetch(`${apiBase.value}/notifications/read-all`, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
        })
      } else {
        await Promise.allSettled(
          current
            .filter((n) => n.source === 'contact_fallback' && n.source_id)
            .map((n) =>
              $fetch(`${apiBase.value}/admin/contact-messages/${n.source_id}/status`, {
                method: 'PATCH',
                headers: {
                  Authorization: `Bearer ${token}`,
                  Accept: 'application/json',
                  'Content-Type': 'application/json',
                },
                body: { status: 'read' },
              })
            )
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
