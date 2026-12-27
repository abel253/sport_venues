export interface CookiePreferences {
  essential: boolean
  preferences: boolean
  analytics: boolean
  marketing: boolean
  updatedAt: string | null
  decision: 'accepted' | 'rejected' | 'custom' | null
}

const STORAGE_KEY = 'combolojo_cookie_consent'
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365 // 1 year

const defaultPreferences = (): CookiePreferences => ({
  essential: true,
  preferences: true,
  analytics: false,
  marketing: false,
  updatedAt: null,
  decision: null,
})

const normalizePreferences = (raw: any): CookiePreferences => ({
  essential: true,
  preferences: Boolean(raw?.preferences),
  analytics: Boolean(raw?.analytics),
  marketing: Boolean(raw?.marketing),
  updatedAt: typeof raw?.updatedAt === 'string' ? raw.updatedAt : null,
  decision:
    raw?.decision === 'accepted' ||
    raw?.decision === 'rejected' ||
    raw?.decision === 'custom'
      ? raw.decision
      : 'custom',
})

export function useCookieConsent() {
  const preferences = useState<CookiePreferences>('cookie_preferences', defaultPreferences)
  const isModalOpen = useState<boolean>('cookie_modal_open', () => false)
  const hasHydrated = useState<boolean>('cookie_hydrated', () => false)
  const listenerBound = useState<boolean>('cookie_storage_bound', () => false)

  const consentCookie = useCookie<CookiePreferences | null>(STORAGE_KEY, {
    maxAge: COOKIE_MAX_AGE_SECONDS,
    path: '/',
    sameSite: 'lax',
    default: () => null,
  })

  const persist = (next: CookiePreferences) => {
    const normalized: CookiePreferences = { ...next, essential: true }
    preferences.value = normalized
    consentCookie.value = normalized

    if (import.meta.client) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized))
      } catch {
        // Ignore storage quota errors
      }
      window.dispatchEvent(
        new CustomEvent('combolojo:cookie-consent-changed', {
          detail: normalized,
        })
      )
    }
  }

  const loadConsent = () => {
    if (!import.meta.client) return

    let loaded: CookiePreferences | null = null

    if (consentCookie.value && typeof consentCookie.value === 'object') {
      loaded = normalizePreferences(consentCookie.value)
    } else {
      try {
        const raw = localStorage.getItem(STORAGE_KEY)
        if (raw) {
          loaded = normalizePreferences(JSON.parse(raw))
          // Backfill real browser cookie if only localStorage existed
          consentCookie.value = loaded
        }
      } catch {
        loaded = null
      }
    }

    if (!loaded) {
      preferences.value = defaultPreferences()
      isModalOpen.value = true
    } else {
      preferences.value = loaded
      isModalOpen.value = false
    }

    if (!listenerBound.value) {
      listenerBound.value = true
      window.addEventListener('storage', (event) => {
        if (event.key !== STORAGE_KEY) return
        if (!event.newValue) {
          preferences.value = defaultPreferences()
          consentCookie.value = null
          isModalOpen.value = true
          return
        }
        try {
          const synced = normalizePreferences(JSON.parse(event.newValue))
          preferences.value = synced
          consentCookie.value = synced
          isModalOpen.value = false
        } catch {
          // Ignore malformed cross-tab value
        }
      })
    }

    hasHydrated.value = true
  }

  const acceptAll = () => {
    persist({
      essential: true,
      preferences: true,
      analytics: true,
      marketing: true,
      updatedAt: new Date().toISOString(),
      decision: 'accepted',
    })
    isModalOpen.value = false
  }

  const rejectAll = () => {
    persist({
      essential: true,
      preferences: false,
      analytics: false,
      marketing: false,
      updatedAt: new Date().toISOString(),
      decision: 'rejected',
    })
    isModalOpen.value = false
  }

  const saveCustom = (values: Pick<CookiePreferences, 'preferences' | 'analytics' | 'marketing'>) => {
    persist({
      essential: true,
      preferences: Boolean(values.preferences),
      analytics: Boolean(values.analytics),
      marketing: Boolean(values.marketing),
      updatedAt: new Date().toISOString(),
      decision: 'custom',
    })
    isModalOpen.value = false
  }

  const resetConsent = () => {
    preferences.value = defaultPreferences()
    consentCookie.value = null
    if (import.meta.client) {
      localStorage.removeItem(STORAGE_KEY)
    }
    isModalOpen.value = true
  }

  const isAllowed = (category: 'essential' | 'preferences' | 'analytics' | 'marketing') => {
    if (category === 'essential') return true
    return Boolean(preferences.value[category])
  }

  const openModal = () => {
    isModalOpen.value = true
  }

  const closeModal = () => {
    isModalOpen.value = false
  }

  return {
    preferences,
    isModalOpen,
    hasHydrated,
    loadConsent,
    acceptAll,
    rejectAll,
    saveCustom,
    resetConsent,
    isAllowed,
    openModal,
    closeModal,
  }
}
