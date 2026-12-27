import { isClientEnvironment } from '../utils/index'

const AUTH_TOKEN_KEY = 'auth_token'
const LEGACY_TOKEN_KEY = 'token'
const AUTH_USER_KEY = 'auth_user'
const USER_ROLE_KEY = 'userRole'

export interface AuthStorageSnapshot {
  token: string | null
  userJson: string | null
  role: string | null
}

/**
 * Centralized browser storage adapter for auth tokens and cached user metadata.
 * Preserves read compatibility with legacy `token` key while standardizing on `auth_token`.
 */
export const authStorage = {
  readToken(): string | null {
    if (!isClientEnvironment()) return null
    return localStorage.getItem(AUTH_TOKEN_KEY) || localStorage.getItem(LEGACY_TOKEN_KEY)
  },

  readSnapshot(): AuthStorageSnapshot {
    if (!isClientEnvironment()) {
      return { token: null, userJson: null, role: null }
    }
    return {
      token: localStorage.getItem(AUTH_TOKEN_KEY) || localStorage.getItem(LEGACY_TOKEN_KEY),
      userJson: localStorage.getItem(AUTH_USER_KEY),
      role: localStorage.getItem(USER_ROLE_KEY),
    }
  },

  writeSession(token: string, user: unknown, role?: string | null): void {
    if (!isClientEnvironment()) return
    localStorage.setItem(AUTH_TOKEN_KEY, token)
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user))
    localStorage.setItem(USER_ROLE_KEY, role || 'user')
  },

  writeUser(user: unknown, role?: string | null): void {
    if (!isClientEnvironment()) return
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user))
    if (role) {
      localStorage.setItem(USER_ROLE_KEY, role)
    }
  },

  clear(): void {
    if (!isClientEnvironment()) return
    localStorage.removeItem(AUTH_TOKEN_KEY)
    localStorage.removeItem(LEGACY_TOKEN_KEY)
    localStorage.removeItem(AUTH_USER_KEY)
    localStorage.removeItem(USER_ROLE_KEY)
  },
}
