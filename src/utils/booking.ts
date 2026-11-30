import type { RentalPlan } from '../data/products'
import type { RentalBooking } from '../store/bookings'

const DAY_IN_MS = 24 * 60 * 60 * 1000

export const bookingStatusLabels: Record<RentalBooking['status'], string> = {
  pending_payment: 'Awaiting payment',
  pending_approval: 'Pending approval',
  confirmed: 'Confirmed',
  ready_for_pickup: 'Ready for pickup',
  active_rental: 'Active rental',
  return_requested: 'Return requested',
  completed: 'Completed',
  cancelled: 'Cancelled',
  rejected: 'Rejected',
  disputed: 'Disputed',
  expired: 'Checkout expired',
}

export function getBookingPartyRole(booking: RentalBooking, email: string): 'renter' | 'lender' | null {
  const normalizedEmail = email.trim().toLowerCase()
  if (normalizedEmail && normalizedEmail === booking.studentEmail.toLowerCase()) return 'renter'
  if (normalizedEmail && booking.lenderEmail && normalizedEmail === booking.lenderEmail.toLowerCase()) return 'lender'
  return null
}

export function canCancelBooking(booking: RentalBooking, email: string): boolean {
  const role = getBookingPartyRole(booking, email)
  if (role === 'renter') return ['pending_payment', 'pending_approval', 'confirmed', 'ready_for_pickup'].includes(booking.status)
  if (role === 'lender') return ['pending_approval', 'confirmed', 'ready_for_pickup'].includes(booking.status)
  return false
}

export function getRentalDuration(startAt: string, endAt: string, plan: RentalPlan): number {
  const durationMs = new Date(endAt).getTime() - new Date(startAt).getTime()
  if (!Number.isFinite(durationMs) || durationMs <= 0) return 0

  if (plan === 'hourly') return Math.ceil(durationMs / (60 * 60 * 1000))
  const days = Math.ceil(durationMs / DAY_IN_MS)
  return plan === 'weekly' ? Math.ceil(days / 7) : days
}

export function getRentalDurationLabel(duration: number, plan: RentalPlan): string {
  const unit = plan === 'hourly' ? 'hour' : plan === 'weekly' ? 'week' : 'day'
  return `${duration} ${unit}${duration === 1 ? '' : 's'}`
}

export function getDepositAmount(deposit: string): number {
  return Number(deposit.replace(/[^\d]/g, ''))
}

export function toLocalDateString(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function toLocalDateTimeString(date: Date): string {
  return `${toLocalDateString(date)}T${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

export function formatBookingDate(value: string, plan: RentalPlan): string {
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return value

  return new Intl.DateTimeFormat('en-IN', plan === 'hourly'
    ? { dateStyle: 'medium', timeStyle: 'short' }
    : { dateStyle: 'medium' },
  ).format(date)
}

export function normalizeDateTime(value: unknown): string | undefined {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2})?$/.test(value)) return undefined
  return value.length === 10 ? `${value}T10:00` : value
}
