import { resolveStorageUrl } from '../../core/config/storage.config'
import { parseStringList } from '../../core/utils/index'
import type { VenueApprovalStatus, VenueEntity, VenueReviewEntity } from '../../domain/venues/venue.entity'
import type { TimeSlotStatus, VenueTimeSlot } from '../../domain/venues/venue.types'
import type { TimeSlotDto, VenueDto, VenueReviewDto } from '../dto/venues/venue.dto'

function toFiniteNumber(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') return undefined
  const num = Number(value)
  return Number.isFinite(num) ? num : undefined
}

function normalizeVenueStatus(status?: string | null): VenueApprovalStatus | undefined {
  if (!status) return undefined
  const val = status.trim().toLowerCase()
  if (val === 'pending' || val === 'approved' || val === 'rejected' || val === 'active' || val === 'inactive') {
    return val
  }
  return undefined
}

function toDomainReview(dto: VenueReviewDto): VenueReviewEntity {
  return {
    id: dto.id,
    userName: String(dto.user_name || dto.author || 'Player').trim(),
    rating: toFiniteNumber(dto.rating) ?? 5,
    comment: String(dto.comment || dto.text || '').trim(),
    createdAt: dto.created_at ?? undefined,
  }
}

export function toDomainVenue(dto: VenueDto, apiBase?: string | null): VenueEntity {
  const mainImage = resolveStorageUrl(
    dto.image_full_url || dto.image_url || dto.image || null,
    apiBase,
  )

  const extraImages = [...(dto.images || []), ...(dto.gallery || []), ...(dto.photos || [])]
    .map((item) => resolveStorageUrl(item, apiBase))
    .filter((url): url is string => Boolean(url))

  const galleryImages = Array.from(
    new Set([...(mainImage ? [mainImage] : []), ...extraImages]),
  )

  const googleMapsUrl =
    dto.google_maps_url ||
    dto.map_url ||
    (dto.latitude && dto.longitude
      ? `https://www.google.com/maps/search/?api=1&query=${dto.latitude},${dto.longitude}`
      : undefined)

  const operatingHours =
    dto.operating_hours ||
    (dto.opening_time && dto.closing_time
      ? `${dto.opening_time} - ${dto.closing_time}`
      : undefined)

  return {
    id: dto.id,
    name: String(dto.name || '').trim(),
    description: dto.description ?? undefined,
    location: dto.location ?? undefined,
    city: dto.city ?? undefined,
    subCity: dto.sub_city ?? undefined,
    sportTypes: parseStringList(dto.sport_types ?? dto.sport_type),
    pricePerHour: toFiniteNumber(dto.price_per_hour),
    pricePerDay: toFiniteNumber(dto.price_per_day),
    pricePerWeek: toFiniteNumber(dto.price_per_week),
    rating: toFiniteNumber(dto.rating),
    reviewsCount: toFiniteNumber(dto.reviews_count),
    reviews: Array.isArray(dto.reviews) ? dto.reviews.map(toDomainReview) : undefined,
    imageUrl: mainImage,
    galleryImages: galleryImages.length > 0 ? galleryImages : undefined,
    amenities: parseStringList(dto.amenities ?? dto.facilities ?? dto.features),
    operatingHours,
    contactPhone: dto.phone ?? dto.contact_phone ?? undefined,
    contactEmail: dto.email ?? dto.contact_email ?? undefined,
    googleMapsUrl,
    status: normalizeVenueStatus(dto.status),
  }
}

export function toDomainTimeSlot(
  dto: TimeSlotDto,
  index: number,
  duration = 1,
): VenueTimeSlot {
  const startHour = Number(dto.start_hour ?? dto.hour ?? dto.id ?? 6 + index)
  const endHour = Number(dto.end_hour ?? startHour + duration)
  const formatHour = (h24: number) => {
    const period = h24 >= 12 ? 'PM' : 'AM'
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12
    return `${String(h12).padStart(2, '0')}:00 ${period}`
  }

  const startTime = String(dto.start_time || formatHour(startHour))
  const endTime = String(dto.end_time || formatHour(endHour))
  const rawStatus = String(dto.status || '').toUpperCase()

  const status: TimeSlotStatus =
    rawStatus === 'CLOSED' || dto.is_closed
      ? 'CLOSED'
      : rawStatus === 'BLOCKED' || dto.is_blocked
        ? 'BLOCKED'
        : rawStatus === 'BOOKED' || dto.is_booked || dto.isBooked
          ? 'BOOKED'
          : 'OPEN'

  return {
    id: Number(dto.id ?? startHour),
    time: String(dto.time || `${startTime} - ${endTime}`),
    startTime,
    endTime,
    startHour,
    endHour,
    status,
    isBookable: status === 'OPEN' && dto.is_bookable !== false,
  }
}
