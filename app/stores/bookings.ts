import { defineStore } from 'pinia'
import { extractErrorMessage } from '~/core/errors/error-handler'
import type { BookingEntity } from '~/domain/bookings/booking.entity'
import type { BookingStatus, PaymentStatus } from '~/domain/bookings/booking.types'
import type { EntityId } from '~/domain/shared/common.types'

export const useBookingsStore = defineStore('bookings', {
  state: () => ({
    customerBookings: [] as BookingEntity[],
    partnerBookings: [] as BookingEntity[],
    selectedBooking: null as BookingEntity | null,
    loading: false,
    error: null as string | null,
  }),

  actions: {
    async createBooking(payload: FormData | Record<string, unknown>): Promise<BookingEntity> {
      const { $useCases } = useNuxtApp()
      this.loading = true
      this.error = null

      try {
        const created = await $useCases.bookings.createBooking.execute(payload)
        this.selectedBooking = created
        return created
      } catch (err) {
        this.error = extractErrorMessage(err, 'Failed to create booking.')
        throw err
      } finally {
        this.loading = false
      }
    },

    async fetchCustomerBookings(): Promise<BookingEntity[]> {
      const { $useCases } = useNuxtApp()
      this.loading = true
      this.error = null

      try {
        this.customerBookings = await $useCases.bookings.getCustomerBookings.execute()
        return this.customerBookings
      } catch (err) {
        this.error = extractErrorMessage(err, 'Failed to load customer bookings.')
        return []
      } finally {
        this.loading = false
      }
    },

    async fetchPartnerBookings(params?: Record<string, unknown>): Promise<BookingEntity[]> {
      const { $useCases } = useNuxtApp()
      this.loading = true
      this.error = null

      try {
        this.partnerBookings = await $useCases.bookings.getPartnerBookings.execute(params)
        useState('partner-booking-count', () => 0).value = this.partnerBookings.length
        return this.partnerBookings
      } catch (err) {
        this.error = extractErrorMessage(err, 'Failed to load partner bookings.')
        return []
      } finally {
        this.loading = false
      }
    },

    async fetchPartnerBookingsRaw(params?: Record<string, unknown>): Promise<Record<string, any>[]> {
      const { $useCases } = useNuxtApp()
      return await $useCases.bookings.getPartnerBookingsRaw(params)
    },

    async fetchPartnerStats(): Promise<Record<string, any>> {
      const { $useCases } = useNuxtApp()
      return await $useCases.bookings.getPartnerStats()
    },

    async confirmPartnerBooking(id: EntityId): Promise<void> {
      const { $useCases } = useNuxtApp()
      await $useCases.bookings.confirmPartner(id)
    },

    async rejectPartnerBooking(id: EntityId): Promise<void> {
      const { $useCases } = useNuxtApp()
      await $useCases.bookings.rejectPartner(id)
    },

    async fetchAdminBookingsRaw(params?: Record<string, unknown>): Promise<Record<string, any>[]> {
      const { $useCases } = useNuxtApp()
      return await $useCases.bookings.getAdminBookingsRaw(params)
    },

    async confirmAdminBooking(id: EntityId): Promise<void> {
      const { $useCases } = useNuxtApp()
      await $useCases.bookings.confirmAdmin(id)
    },

    async rejectAdminBooking(id: EntityId): Promise<void> {
      const { $useCases } = useNuxtApp()
      await $useCases.bookings.rejectAdmin(id)
    },

    async updateAdminBookingStatus(
      id: EntityId,
      payload: { status?: BookingStatus; paymentStatus?: PaymentStatus; specialRequests?: string },
    ): Promise<void> {
      const { $useCases } = useNuxtApp()
      await $useCases.bookings.updateAdminStatus(id, payload)
    },

    reset() {
      this.customerBookings = []
      this.partnerBookings = []
      this.selectedBooking = null
      this.error = null
    },
  },
})
