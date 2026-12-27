// composables/usePartnerDashboard.ts

export interface Stat {
  title: string
  value: string
  change: string
  icon: string
  trend?: 'up' | 'down' | 'neutral'
}

export interface Booking {
  id: number
  customer: string
  date: string
  time: string
  amount: string
  status: 'Confirmed' | 'Pending' | 'Cancelled' | 'Completed'
}

export interface Venue {
  id: number
  name: string
  location: string
  sportType: string
  pricePerHour: number
  status: 'Active' | 'Inactive' | 'Pending'
  completion: number
}

export interface DashboardData {
  venue: Venue
  stats: Stat[]
  bookings: Booking[]
}

interface ApiResponse {
  success: boolean
  data: DashboardData
  message?: string
}

import { ApiError } from '~/core/errors/api-error'
import { extractErrorMessage } from '~/core/errors/error-handler'
import { useAuthStore } from '~/stores/auth'
import { usePartnerStore } from '~/stores/partner'

export const usePartnerDashboard = () => {
  const authStore = useAuthStore()
  const partnerStore = usePartnerStore()

  const data    = ref<DashboardData | null>(null)
  const loading = ref(false)
  const error   = ref<string | null>(null)

  const fetchDashboard = async () => {
    loading.value = true
    error.value   = null

    try {
      authStore.init()
      if (!authStore.token) {
        error.value = 'No auth token found. Please log in again.'
        await navigateTo('/auth')
        return
      }

      const response = await partnerStore.fetchDashboard()
      data.value = response.data
    } catch (e: unknown) {
      const status = e instanceof ApiError ? e.status : 0

      if (status === 401) {
        error.value = 'Session expired. Please log in again.'
        await navigateTo('/auth')
      } else if (status === 403) {
        error.value = 'Access denied. Partner account required.'
      } else if (status === 404) {
        error.value = 'Venue not found for this partner.'
      } else {
        error.value = extractErrorMessage(e, 'Failed to load dashboard data.')
      }
    } finally {
      loading.value = false
    }
  }

  const refresh = async () => {
    await fetchDashboard()
  }

  return {
    data,
    loading,
    error,
    fetchDashboard,
    refresh,
  }
}