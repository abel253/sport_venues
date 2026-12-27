import { getInternalRedirect } from '~/utils/internalRedirect'

export type AccountType = 'customer' | 'partner'

export function normalizeAccountRole(role: unknown): string {
  return String(role || '').trim().toLowerCase()
}

export function isCustomerRole(role: unknown): boolean {
  const normalized = normalizeAccountRole(role)
  return normalized === 'customer' || normalized === 'user'
}

export function isPartnerRole(role: unknown): boolean {
  const normalized = normalizeAccountRole(role)
  return normalized === 'partner' || normalized === 'owner'
}

export function isPartnerApproved(user: unknown): boolean {
  if (!user || typeof user !== 'object') return false
  const account = user as Record<string, unknown>
  return String(account.verification_status || '').trim().toLowerCase() === 'approved'
}

export function getPartnerLandingPath(user?: unknown): string {
  return isPartnerApproved(user) ? '/partner' : '/partner-verification'
}

export function getRegistrationLandingPath(
  accountType: AccountType,
  user: unknown,
  redirect: unknown,
): string {
  if (accountType === 'partner') return getPartnerLandingPath(user)
  return getInternalRedirect(redirect) || '/profile'
}

export function getAccountLandingPath(user: any, redirect: unknown): string {
  const role = normalizeAccountRole(user?.role)

  if (role === 'admin') return '/admin'
  if (isPartnerRole(role)) return getPartnerLandingPath(user)
  if (isCustomerRole(role)) return getInternalRedirect(redirect) || '/profile'
  return '/'
}
