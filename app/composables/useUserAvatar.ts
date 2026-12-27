import { computed, ref, watch } from 'vue'
import { useAuthStore } from '~/stores/auth'

/**
 * Resolves any backend or external avatar path into a loadable URL
 * with optional cache-busting timestamp.
 */
export function resolveAvatarUrl(
  raw: unknown,
  apiBaseRaw: unknown,
  version = 0
): string | null {
  const value = String(raw || '').trim()
  if (!value) return null

  if (value.startsWith('data:') || value.startsWith('blob:')) {
    return value
  }

  const backendOrigin = String(apiBaseRaw || 'https://combolojo.etsgood.com/api')
    .replace(/\/+$/, '')
    .replace(/\/api$/, '')

  let resolved = value

  if (/^https?:\/\//i.test(value)) {
    try {
      const parsed = new URL(value)
      if (
        (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost') &&
        backendOrigin &&
        !backendOrigin.includes(parsed.hostname)
      ) {
        resolved = `${backendOrigin}${parsed.pathname}${parsed.search}`
      }
    } catch {
      // Keep original URL if parsing fails
    }
  } else {
    const clean = value.replace(/^\/+/, '')
    resolved = clean.startsWith('storage/')
      ? `${backendOrigin}/${clean}`
      : `${backendOrigin}/storage/${clean}`
  }

  if (version > 0) {
    const separator = resolved.includes('?') ? '&' : '?'
    resolved = `${resolved}${separator}t=${version}`
  }

  return resolved
}

export const useUserAvatar = () => {
  const authStore = useAuthStore()
  const config = useRuntimeConfig()
  const avatarFailed = ref(false)

  const userAvatar = computed(() => {
    const user = authStore.user as any
    const raw =
      user?.avatar_url ||
      user?.avatar ||
      user?.profile_photo_url ||
      user?.profilePhoto ||
      ''
    return resolveAvatarUrl(raw, config.public.apiBase, authStore.avatarVersion)
  })

  watch(userAvatar, () => {
    avatarFailed.value = false
  })

  const onAvatarError = () => {
    avatarFailed.value = true
  }

  return {
    userAvatar,
    avatarFailed,
    onAvatarError,
  }
}
