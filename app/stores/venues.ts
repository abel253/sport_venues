import { defineStore } from 'pinia'
import { extractErrorMessage } from '~/core/errors/error-handler'
import type { EntityId } from '~/domain/shared/common.types'
import type { VenueEntity } from '~/domain/venues/venue.entity'
import type { AvailabilityCheckResult } from '~/domain/venues/venue.repository'
import type { VenueFilterQuery, VenueTimeSlot } from '~/domain/venues/venue.types'

export const useVenuesStore = defineStore('venues', {
  state: () => ({
    venues: [] as VenueEntity[],
    selectedVenue: null as VenueEntity | null,
    availableSlots: [] as VenueTimeSlot[],
    filters: {} as VenueFilterQuery,
    loading: false,
    loadingDetails: false,
    loadingSlots: false,
    error: null as string | null,
  }),

  actions: {
    async fetchVenues(query?: VenueFilterQuery): Promise<VenueEntity[]> {
      const { $useCases } = useNuxtApp()
      this.loading = true
      this.error = null
      if (query) this.filters = query

      try {
        this.venues = await $useCases.venues.getVenues.execute(query ?? this.filters)
        return this.venues
      } catch (err) {
        this.error = extractErrorMessage(err, 'Failed to load venues.')
        return []
      } finally {
        this.loading = false
      }
    },

    async fetchRawVenues(): Promise<Record<string, any>[]> {
      const { $useCases } = useNuxtApp()
      return await $useCases.venues.getRawVenues()
    },

    async fetchVenueDetails(id: EntityId): Promise<VenueEntity | null> {
      const { $useCases } = useNuxtApp()
      this.loadingDetails = true
      this.error = null

      try {
        this.selectedVenue = await $useCases.venues.getVenueDetails.execute(id)
        return this.selectedVenue
      } catch (err) {
        this.error = extractErrorMessage(err, 'Failed to load venue details.')
        return null
      } finally {
        this.loadingDetails = false
      }
    },

    async fetchRawVenueDetails(id: EntityId): Promise<Record<string, any> | null> {
      const { $useCases } = useNuxtApp()
      return await $useCases.venues.getRawVenueDetails(id)
    },

    async fetchAvailability(params: {
      venueId: EntityId
      fieldId?: EntityId
      date: string
      duration?: number
      includeClosed?: boolean
    }): Promise<VenueTimeSlot[]> {
      const { $useCases } = useNuxtApp()
      this.loadingSlots = true
      this.error = null

      try {
        this.availableSlots = await $useCases.venues.getVenueAvailability.execute(params)
        return this.availableSlots
      } catch (err) {
        this.error = extractErrorMessage(err, 'Failed to load availability.')
        return []
      } finally {
        this.loadingSlots = false
      }
    },

    async checkAvailability(params: {
      venueId: EntityId
      fieldId?: EntityId
      startTime: string
      endTime: string
    }): Promise<AvailabilityCheckResult> {
      const { $useCases } = useNuxtApp()
      return await $useCases.venues.checkAvailability.execute(params)
    },

    async fetchMyVenues(): Promise<Record<string, any>[]> {
      const { $useCases } = useNuxtApp()
      return await $useCases.venues.getMyVenues()
    },

    async createVenue(payload: FormData | Record<string, unknown>): Promise<Record<string, any>> {
      const { $useCases } = useNuxtApp()
      return await $useCases.venues.createVenue(payload)
    },

    async updateMyVenue(id: EntityId, payload: FormData | Record<string, unknown>): Promise<Record<string, any>> {
      const { $useCases } = useNuxtApp()
      return await $useCases.venues.updateMyVenue(id, payload)
    },

    async deleteMyVenue(id: EntityId): Promise<void> {
      const { $useCases } = useNuxtApp()
      await $useCases.venues.deleteMyVenue(id)
    },

    async fetchSchedule(id: EntityId, date?: string): Promise<Record<string, any>> {
      const { $useCases } = useNuxtApp()
      return await $useCases.venues.getSchedule(id, date)
    },

    async saveSchedule(id: EntityId, payload: Record<string, unknown>): Promise<Record<string, any>> {
      const { $useCases } = useNuxtApp()
      return await $useCases.venues.saveSchedule(id, payload)
    },

    async toggleScheduleBlock(id: EntityId, payload: Record<string, unknown>): Promise<Record<string, any>> {
      const { $useCases } = useNuxtApp()
      return await $useCases.venues.toggleScheduleBlock(id, payload)
    },

    reset() {
      this.venues = []
      this.selectedVenue = null
      this.availableSlots = []
      this.filters = {}
      this.error = null
    },
  },
})
