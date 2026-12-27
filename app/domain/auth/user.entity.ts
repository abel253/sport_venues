import type { EntityId } from '../shared/common.types'

export type UserRole = 'admin' | 'partner' | 'owner' | 'customer' | 'user'
export type PartnerVerificationStatus = 'pending' | 'approved' | 'rejected' | 'changes_requested'

export interface UserEntity {
  id: EntityId
  name: string
  email: string
  role: UserRole
  phoneNumber?: string | null
  avatarUrl?: string | null
  verificationStatus?: PartnerVerificationStatus | null
  rejectionReason?: string | null
  emailVerifiedAt?: string | null
  createdAt?: string | null
}
