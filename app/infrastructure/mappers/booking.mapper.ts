import { resolveStorageUrl } from '../../core/config/storage.config'
import type { BookingEntity } from '../../domain/bookings/booking.entity'
import type { BookingSource, BookingStatus, PaymentStatus } from '../../domain/bookings/booking.types'
import type { BookingDto } from '../dto/bookings/booking.dto'

function normalizeSource(raw?: string | null): BookingSource {
  const val = String(raw || 'website').trim().toLowerCase()
  if (val === 'mobile_app' || val === 'mobile' || val === 'app') return 'mobile_app'
  if (val === 'partner') return 'partner'
  if (val === 'admin') return 'admin'
  return 'website'
}

function normalizeStatus(raw?: string | null): BookingStatus {
  const val = String(raw || 'pending').trim().toLowerCase()
  if (val === 'confirmed' || val === 'rejected' || val === 'cancelled' || val === 'completed') {
    return val
  }
  return 'pending'
}

function normalizePaymentStatus(raw?: string | null): PaymentStatus {
  const val = String(raw || 'unpaid').trim().toLowerCase()
  if (val === 'pending' || val === 'paid' || val === 'failed' || val === 'refunded') {
    return val
  }
  return 'unpaid'
}

export function toDomainBooking(dto: BookingDto, apiBase?: string | null): BookingEntity {
  const rawScreenshot =
    dto.payment_screenshot_url || dto.screenshot_url || dto.payment_screenshot || null

  return {
    id: dto.id,
    bookingCode: dto.booking_code ?? undefined,
    venueId: dto.venue?.id ?? dto.venue_id ?? 0,
    venueName: String(dto.venue?.name || dto.venue_name || '').trim(),
    customerName: String(
      dto.user_name || dto.customer_name || dto.full_name || dto.user?.name || dto.customer?.name || '',
    ).trim(),
    phoneNumber: String(dto.phone_number || '').trim(),
    email: dto.email ?? dto.user?.email ?? null,
    isGuest: Boolean(dto.is_guest),
    bookingSource: normalizeSource(dto.booking_source ?? dto.source),
    sportType: String(dto.sport_type || dto.sport || '').trim(),
    startTime: String(dto.start_time || dto.time || ''),
    endTime: String(dto.end_time || ''),
    numberOfPlayers: Number(dto.number_of_players || 1),
    totalPrice: Number(dto.total_price ?? dto.price ?? 0),
    status: normalizeStatus(dto.status),
    paymentStatus: normalizePaymentStatus(dto.payment_status),
    paymentMethod: dto.payment_method ?? dto.payment_type ?? undefined,
    transactionRef: dto.transaction_ref ?? null,
    paymentScreenshotUrl: resolveStorageUrl(rawScreenshot, apiBase),
    specialRequests: dto.special_requests ?? null,
  }
}
