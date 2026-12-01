export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

type TableDefinition<Row, Insert, Update = Partial<Insert>> = {
  Row: Row
  Insert: Insert
  Update: Update
  Relationships: []
}

export type ListingCategory = 'tech' | 'music' | 'apparel' | 'outdoor'
export type RentalPlan = 'hourly' | 'daily' | 'weekly'
export type BookingStatus =
  | 'pending_payment'
  | 'pending_approval'
  | 'confirmed'
  | 'ready_for_pickup'
  | 'active_rental'
  | 'return_requested'
  | 'completed'
  | 'cancelled'
  | 'rejected'
  | 'disputed'
  | 'expired'

export interface Database {
  public: {
    Tables: {
      profiles: TableDefinition<
        {
          id: string
          full_name: string
          university: string
          avatar_path: string | null
          role: 'student' | 'admin'
          verification_status: 'pending' | 'verified' | 'rejected'
          account_status: 'active' | 'suspended'
          verified_at: string | null
          created_at: string
          updated_at: string
        },
        {
          id: string
          full_name: string
          university?: string
          avatar_path?: string | null
        },
        Partial<{
          id: string
          full_name: string
          university: string
          avatar_path: string | null
          role: 'student' | 'admin'
          verification_status: 'pending' | 'verified' | 'rejected'
          account_status: 'active' | 'suspended'
          verified_at: string | null
        }>
      >
      platform_settings: TableDefinition<
        {
          id: boolean
          commission_percent: number
          currency: 'INR'
          updated_at: string
        },
        {
          id?: boolean
          commission_percent?: number
          currency?: 'INR'
        }
      >
      listings: TableDefinition<
        {
          id: string
          owner_id: string
          name: string
          category: ListingCategory
          description: string
          condition: string
          image_path: string
          hourly_price: number | null
          daily_price: number
          weekly_price: number | null
          security_deposit: number
          availability_start: string | null
          availability_end: string | null
          pickup_location: string
          rental_rules: string[]
          listing_status: 'active' | 'paused' | 'removed'
          moderation_status: 'pending' | 'approved' | 'rejected'
          moderation_note: string | null
          approved_at: string | null
          created_at: string
          updated_at: string
        },
        {
          owner_id: string
          name: string
          category: ListingCategory
          description: string
          condition: string
          image_path: string
          daily_price: number
          pickup_location: string
          hourly_price?: number | null
          weekly_price?: number | null
          security_deposit?: number
          availability_start?: string | null
          availability_end?: string | null
          rental_rules?: string[]
          listing_status?: 'active' | 'paused' | 'removed'
        }
      >
      bookings: TableDefinition<
        {
          id: string
          request_key: string
          listing_id: string
          renter_id: string
          owner_id: string
          listing_name_snapshot: string
          listing_image_path_snapshot: string
          plan: RentalPlan
          duration_count: number
          duration_label: string
          start_at: string
          end_at: string
          pickup_location: string
          rate: number
          rental_charge: number
          security_deposit: number
          total_payable: number
          commission_percent: number
          commission_amount: number
          lender_earnings: number
          currency: 'INR'
          status: BookingStatus
          payment_status: 'unpaid' | 'paid' | 'held_dispute' | 'refunded' | 'settled_and_refunded'
          payment_method: 'upi' | 'debit_card' | 'credit_card' | null
          expires_at: string
          handover_otp_hash: string | null
          return_otp_hash: string | null
          return_condition: string | null
          dispute_reason: string | null
          dispute_raised_by: string | null
          dispute_created_at: string | null
          dispute_resolved_at: string | null
          created_at: string
          updated_at: string
        },
        {
          request_key: string
          listing_id: string
          renter_id: string
          plan: RentalPlan
          start_at: string
          end_at: string
          pickup_location: string
          duration_count?: number
          duration_label?: string
          owner_id?: string
          listing_name_snapshot?: string
          listing_image_path_snapshot?: string
          rate?: number
          rental_charge?: number
          security_deposit?: number
          total_payable?: number
          commission_percent?: number
          commission_amount?: number
          lender_earnings?: number
        }
      >
      booking_events: TableDefinition<
        {
          id: string
          booking_id: string
          actor_id: string | null
          actor_role: 'renter' | 'owner' | 'admin' | 'system'
          status: BookingStatus
          message: string
          created_at: string
        },
        {
          booking_id: string
          actor_role: 'renter' | 'owner' | 'admin' | 'system'
          status: BookingStatus
          message: string
          actor_id?: string | null
        }
      >
      transactions: TableDefinition<
        {
          id: string
          booking_id: string
          idempotency_key: string
          transaction_type: 'payment' | 'refund' | 'settlement'
          refund_type: 'full' | 'deposit' | null
          status: 'pending' | 'succeeded' | 'failed' | 'refunded' | 'settled' | 'simulated_success' | 'simulated_refund' | 'simulated_settlement'
          payment_provider: string
          provider_reference: string | null
          payment_method: 'upi' | 'debit_card' | 'credit_card' | null
          amount: number
          rental_charge: number
          security_deposit: number
          deposit_refunded: number
          commission_amount: number
          lender_earnings: number
          currency: 'INR'
          created_at: string
        },
        {
          booking_id: string
          idempotency_key: string
          transaction_type: 'payment' | 'refund' | 'settlement'
          status: 'pending' | 'succeeded' | 'failed' | 'refunded' | 'settled' | 'simulated_success' | 'simulated_refund' | 'simulated_settlement'
          amount: number
          rental_charge: number
          security_deposit: number
          refund_type?: 'full' | 'deposit' | null
          payment_provider?: string
          provider_reference?: string | null
          payment_method?: 'upi' | 'debit_card' | 'credit_card' | null
          deposit_refunded?: number
          commission_amount?: number
          lender_earnings?: number
        }
      >
      notifications: TableDefinition<
        {
          id: string
          booking_id: string | null
          recipient_id: string
          notification_type: 'booking_requested' | 'booking_accepted' | 'booking_rejected' | 'pickup_reminder' | 'return_reminder' | 'rental_completed' | 'deposit_refunded' | 'booking_cancelled' | 'payment_refunded' | 'return_otp' | 'dispute_raised' | 'dispute_resolved'
          message: string
          created_at: string
          read_at: string | null
        },
        {
          recipient_id: string
          notification_type: Database['public']['Tables']['notifications']['Row']['notification_type']
          message: string
          booking_id?: string | null
        }
      >
      wishlists: TableDefinition<
        { user_id: string; listing_id: string; created_at: string },
        { user_id: string; listing_id: string }
      >
      conversations: TableDefinition<
        {
          id: string
          listing_id: string
          participant_one_id: string
          participant_two_id: string
          created_by: string
          created_at: string
        },
        {
          listing_id: string
          participant_one_id: string
          participant_two_id: string
          created_by: string
        }
      >
      messages: TableDefinition<
        {
          id: string
          conversation_id: string
          sender_id: string
          body: string
          created_at: string
          read_at: string | null
        },
        { conversation_id: string; sender_id: string; body: string }
      >
      conversation_blocks: TableDefinition<
        { conversation_id: string; blocker_id: string; blocked_id: string; created_at: string },
        { conversation_id: string; blocker_id: string; blocked_id: string }
      >
      conversation_reports: TableDefinition<
        {
          id: string
          conversation_id: string
          reported_by: string
          reason: string
          status: 'open' | 'reviewed'
          created_at: string
          reviewed_at: string | null
          reviewed_by: string | null
        },
        { conversation_id: string; reported_by: string; reason: string },
        Partial<{
          conversation_id: string
          reported_by: string
          reason: string
          status: 'open' | 'reviewed'
          reviewed_at: string | null
          reviewed_by: string | null
        }>
      >
      reviews: TableDefinition<
        {
          id: string
          booking_id: string
          listing_id: string
          reviewer_id: string
          reviewee_id: string
          rating: number
          body: string
          created_at: string
        },
        {
          booking_id: string
          listing_id: string
          reviewer_id: string
          reviewee_id: string
          rating: number
          body: string
        }
      >
      listing_reports: TableDefinition<
        {
          id: string
          listing_id: string
          reported_by: string
          reason: string
          status: 'open' | 'reviewed'
          created_at: string
          reviewed_at: string | null
          reviewed_by: string | null
        },
        { listing_id: string; reported_by: string; reason: string },
        Partial<{
          listing_id: string
          reported_by: string
          reason: string
          status: 'open' | 'reviewed'
          reviewed_at: string | null
          reviewed_by: string | null
        }>
      >
    }
    Views: {
      marketplace_listings: {
        Row: {
          id: string
          owner_id: string
          name: string
          category: ListingCategory
          description: string
          condition: string
          image_path: string
          hourly_price: number | null
          daily_price: number
          weekly_price: number | null
          security_deposit: number
          availability_start: string | null
          availability_end: string | null
          pickup_location: string
          rental_rules: string[]
          listing_status: 'active' | 'paused' | 'removed'
          created_at: string
          updated_at: string
          owner_full_name: string
          owner_avatar_path: string | null
          owner_verified: boolean
          average_rating: number | null
          review_count: number
        }
        Relationships: []
      }
      admin_user_profiles: {
        Row: {
          id: string
          full_name: string
          email: string
          university: string
          role: 'student' | 'admin'
          verification_status: 'pending' | 'verified' | 'rejected'
          account_status: 'active' | 'suspended'
          created_at: string
          updated_at: string
        }
        Relationships: []
      }
    }
    Functions: {
      is_campusloop_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_campusloop_student: { Args: Record<PropertyKey, never>; Returns: boolean }
      get_marketplace_stats: {
        Args: Record<PropertyKey, never>
        Returns: { active_listings: number; completed_rentals: number; total_reviews: number }[]
      }
      get_admin_dashboard_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          registered_students: number
          verified_students: number
          active_listings: number
          active_rentals: number
          completed_rentals: number
          gross_merchandise_value: number
          platform_commission_revenue: number
          lender_earnings: number
          outstanding_refundable_deposits: number
          average_rating: number | null
          total_reviews: number
        }[]
      }
      resolve_booking_dispute: {
        Args: { p_booking_id: string; p_decision: 'complete' | 'refund' }
        Returns: undefined
      }
    }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}
