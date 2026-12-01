import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import type { Database } from '../types/database.types'

type AdminStats = Database['public']['Functions']['get_admin_dashboard_stats']['Returns'][number]
type AdminUser = Database['public']['Views']['admin_user_profiles']['Row']
type Listing = Database['public']['Tables']['listings']['Row']
type Booking = Database['public']['Tables']['bookings']['Row']
type Transaction = Database['public']['Tables']['transactions']['Row']
type ListingReport = Database['public']['Tables']['listing_reports']['Row']
type ConversationReport = Database['public']['Tables']['conversation_reports']['Row']
type Conversation = Database['public']['Tables']['conversations']['Row']

type AdminDataState = {
  stats: AdminStats | null
  users: AdminUser[]
  listings: Listing[]
  bookings: Booking[]
  transactions: Transaction[]
  listingReports: ListingReport[]
  conversationReports: ConversationReport[]
  conversations: Conversation[]
  isLoading: boolean
  error: string | null
  refresh: () => Promise<void>
  setVerification: (userId: string, status: 'verified' | 'rejected') => Promise<void>
  setAccountStatus: (userId: string, status: 'active' | 'suspended') => Promise<void>
  setListingStatus: (listingId: string, status: Listing['listing_status']) => Promise<void>
  approveListing: (listingId: string) => Promise<void>
  reviewListingReport: (reportId: string) => Promise<void>
  reviewConversationReport: (reportId: string) => Promise<void>
  resolveDispute: (bookingId: string, decision: 'complete' | 'refund') => Promise<void>
}

function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add the project URL and publishable key.')
  }
  return supabase
}

async function runAdminMutation(
  action: () => PromiseLike<{ error: { message: string } | null }>,
  refresh: () => Promise<void>,
) {
  const { error } = await action()
  if (error) throw error
  await refresh()
}

export const useAdminData = create<AdminDataState>()((set, get) => ({
  stats: null,
  users: [],
  listings: [],
  bookings: [],
  transactions: [],
  listingReports: [],
  conversationReports: [],
  conversations: [],
  isLoading: false,
  error: null,
  refresh: async () => {
    set({ isLoading: true, error: null })
    try {
      const client = requireSupabase()
      const [
        statsResult,
        usersResult,
        listingsResult,
        bookingsResult,
        transactionsResult,
        listingReportsResult,
        conversationReportsResult,
        conversationsResult,
      ] = await Promise.all([
        client.rpc('get_admin_dashboard_stats'),
        client.from('admin_user_profiles').select('*').order('created_at', { ascending: false }),
        client.from('listings').select('*').order('created_at', { ascending: false }),
        client.from('bookings').select('*').order('created_at', { ascending: false }),
        client.from('transactions').select('*').order('created_at', { ascending: false }),
        client.from('listing_reports').select('*').order('created_at', { ascending: false }),
        client.from('conversation_reports').select('*').order('created_at', { ascending: false }),
        client.from('conversations').select('*').order('created_at', { ascending: false }),
      ])
      const resultErrors = [
        statsResult.error,
        usersResult.error,
        listingsResult.error,
        bookingsResult.error,
        transactionsResult.error,
        listingReportsResult.error,
        conversationReportsResult.error,
        conversationsResult.error,
      ]
      const failedResult = resultErrors.find((error) => error !== null)
      if (failedResult) throw failedResult
      const stats = statsResult.data?.[0]
      if (!stats) throw new Error('The admin statistics service returned no result.')
      set({
        stats,
        users: usersResult.data ?? [],
        listings: listingsResult.data ?? [],
        bookings: bookingsResult.data ?? [],
        transactions: transactionsResult.data ?? [],
        listingReports: listingReportsResult.data ?? [],
        conversationReports: conversationReportsResult.data ?? [],
        conversations: conversationsResult.data ?? [],
        isLoading: false,
      })
    } catch (failure) {
      const error = failure instanceof Error ? failure.message : 'Could not load administrator records.'
      set({ isLoading: false, error })
      throw failure
    }
  },
  setVerification: async (userId, status) => {
    const now = status === 'verified' ? new Date().toISOString() : null
    await runAdminMutation(
      () => requireSupabase().from('profiles').update({ verification_status: status, verified_at: now }).eq('id', userId).select('id').single(),
      get().refresh,
    )
  },
  setAccountStatus: async (userId, status) => {
    await runAdminMutation(
      () => requireSupabase().from('profiles').update({ account_status: status }).eq('id', userId).select('id').single(),
      get().refresh,
    )
  },
  setListingStatus: async (listingId, status) => {
    await runAdminMutation(
      () => requireSupabase().from('listings').update({ listing_status: status }).eq('id', listingId).select('id').single(),
      get().refresh,
    )
  },
  approveListing: async (listingId) => {
    await runAdminMutation(
      () => requireSupabase()
        .from('listings')
        .update({
          listing_status: 'active',
          moderation_status: 'approved',
          approved_at: new Date().toISOString(),
        })
        .eq('id', listingId)
        .select('id')
        .single(),
      get().refresh,
    )
  },
  reviewListingReport: async (reportId) => {
    await runAdminMutation(
      () => requireSupabase()
        .from('listing_reports')
        .update({ status: 'reviewed', reviewed_at: new Date().toISOString() })
        .eq('id', reportId)
        .select('id')
        .single(),
      get().refresh,
    )
  },
  reviewConversationReport: async (reportId) => {
    await runAdminMutation(
      () => requireSupabase()
        .from('conversation_reports')
        .update({ status: 'reviewed', reviewed_at: new Date().toISOString() })
        .eq('id', reportId)
        .select('id')
        .single(),
      get().refresh,
    )
  },
  resolveDispute: async (bookingId, decision) => {
    const { error } = await requireSupabase().rpc('resolve_booking_dispute', {
      p_booking_id: bookingId,
      p_decision: decision,
    })
    if (error) throw error
    await get().refresh()
  },
}))
