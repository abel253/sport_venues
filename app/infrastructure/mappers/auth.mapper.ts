import { resolveStorageUrl } from '../../core/config/storage.config'
import type { PartnerVerificationStatus, UserEntity, UserRole } from '../../domain/auth/user.entity'
import type { UserDto } from '../dto/auth/auth.dto'

function normalizeRole(role?: string | null): UserRole {
  const value = String(role || 'user').trim().toLowerCase()
  if (value === 'admin' || value === 'partner' || value === 'owner' || value === 'customer' || value === 'user') {
    return value
  }
  return 'user'
}

function normalizeVerificationStatus(status?: string | null): PartnerVerificationStatus | null {
  if (!status) return null
  const value = String(status).trim().toLowerCase()
  if (value === 'approved' || value === 'rejected' || value === 'changes_requested' || value === 'pending') {
    return value
  }
  return 'pending'
}

export function toDomainUser(dto: UserDto, apiBase?: string | null): UserEntity {
  const rawAvatar = dto.avatar_url || dto.avatar || dto.profile_photo_url || null
  return {
    id: dto.id,
    name: String(dto.name || dto.full_name || '').trim(),
    email: String(dto.email || '').trim(),
    role: normalizeRole(dto.role),
    phoneNumber: dto.phone_number ?? dto.phone ?? null,
    avatarUrl: resolveStorageUrl(rawAvatar, apiBase),
    verificationStatus: normalizeVerificationStatus(dto.verification_status),
    rejectionReason: dto.rejection_reason ?? null,
    emailVerifiedAt: dto.email_verified_at ?? null,
    createdAt: dto.created_at ?? null,
  }
}
