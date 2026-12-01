import { createClient } from '@supabase/supabase-js'
import type { Database } from '../types/database.types'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

function createSupabaseClient() {
  if (!supabaseUrl && !supabasePublishableKey) return null
  if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error(
      'Configure both VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY, or leave both unset.',
    )
  }

  return createClient<Database>(supabaseUrl, supabasePublishableKey, {
    auth: {
      autoRefreshToken: true,
      detectSessionInUrl: true,
      persistSession: true,
    },
  })
}

export const supabase = createSupabaseClient()
export const isSupabaseConfigured = supabase !== null
