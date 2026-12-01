import { create } from 'zustand'
import { DEFAULT_COMMISSION_PERCENT } from '../data/products'
import { supabase } from '../lib/supabase'

type PlatformSettingsState = {
  commissionPercent: number
  isLoading: boolean
  error: string | null
  refresh: () => Promise<void>
  setCommissionPercent: (value: number) => Promise<void>
}

function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add the project URL and publishable key to your local environment.')
  }
  return supabase
}

export const usePlatformSettings = create<PlatformSettingsState>()((set) => ({
  commissionPercent: DEFAULT_COMMISSION_PERCENT,
  isLoading: false,
  error: null,
  refresh: async () => {
    set({ isLoading: true, error: null })
    try {
      const { data, error } = await requireSupabase()
        .from('platform_settings')
        .select('commission_percent')
        .eq('id', true)
        .single()
      if (error) throw error
      set({ commissionPercent: data.commission_percent, isLoading: false })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not load platform settings.'
      set({ isLoading: false, error: message })
      throw error
    }
  },
  setCommissionPercent: async (value) => {
    const commissionPercent = Math.min(5, Math.max(3, Math.round(value)))
    set({ error: null })
    try {
      const { error } = await requireSupabase()
        .from('platform_settings')
        .update({ commission_percent: commissionPercent })
        .eq('id', true)
      if (error) throw error
      set({ commissionPercent })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not save platform settings.'
      set({ error: message })
      throw error
    }
  },
}))
