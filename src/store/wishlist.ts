import { create } from 'zustand'
import { supabase } from '../lib/supabase'

type WishlistState = {
  productIds: string[]
  isLoading: boolean
  error: string | null
  load: (userId: string) => Promise<void>
  toggle: (userId: string, listingId: string) => Promise<void>
  clear: () => void
}

function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add the project URL and publishable key to your local environment.')
  }
  return supabase
}

export const useWishlistStore = create<WishlistState>()((set, get) => ({
  productIds: [],
  isLoading: false,
  error: null,
  load: async (userId) => {
    set({ isLoading: true, error: null })
    try {
      const { data, error } = await requireSupabase()
        .from('wishlists')
        .select('listing_id')
        .eq('user_id', userId)
      if (error) throw error
      set({ productIds: (data ?? []).map((item) => item.listing_id), isLoading: false })
    } catch (failure) {
      const message = failure instanceof Error ? failure.message : 'Could not load your wishlist.'
      set({ isLoading: false, error: message })
      throw failure
    }
  },
  toggle: async (userId, listingId) => {
    const alreadySaved = get().productIds.includes(listingId)
    set({ error: null })
    try {
      const client = requireSupabase()
      const { error } = alreadySaved
        ? await client.from('wishlists').delete().eq('user_id', userId).eq('listing_id', listingId)
        : await client.from('wishlists').insert({ user_id: userId, listing_id: listingId })
      if (error) throw error
      set((state) => ({
        productIds: alreadySaved
          ? state.productIds.filter((id) => id !== listingId)
          : [...state.productIds, listingId],
      }))
    } catch (failure) {
      const message = failure instanceof Error ? failure.message : 'Could not update your wishlist.'
      set({ error: message })
      throw failure
    }
  },
  clear: () => set({ productIds: [], error: null, isLoading: false }),
}))
