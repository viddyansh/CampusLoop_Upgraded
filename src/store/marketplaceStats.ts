import { create } from 'zustand'
import { supabase } from '../lib/supabase'

type MarketplaceStatsState = {
  activeListings: number | null
  completedRentals: number | null
  totalReviews: number | null
  isLoading: boolean
  error: string | null
  refresh: () => Promise<void>
}

export const useMarketplaceStats = create<MarketplaceStatsState>()((set) => ({
  activeListings: null,
  completedRentals: null,
  totalReviews: null,
  isLoading: false,
  error: null,
  refresh: async () => {
    if (!supabase) {
      const error = new Error('Supabase is not configured. Add the project URL and publishable key.')
      set({ isLoading: false, error: error.message })
      throw error
    }
    set({ isLoading: true, error: null })
    try {
      const { data, error } = await supabase.rpc('get_marketplace_stats')
      if (error) throw error
      const stats = data?.[0]
      if (!stats) throw new Error('The marketplace statistics service returned no result.')
      set({
        activeListings: Number(stats.active_listings),
        completedRentals: Number(stats.completed_rentals),
        totalReviews: Number(stats.total_reviews),
        isLoading: false,
      })
    } catch (failure) {
      const message = failure instanceof Error ? failure.message : 'Could not load marketplace statistics.'
      set({ isLoading: false, error: message })
      throw failure
    }
  },
}))
