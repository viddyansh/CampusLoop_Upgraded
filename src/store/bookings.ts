import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { RentalPlan } from '../data/products'
import { DEMO_ADMIN_EMAIL } from './adminSession'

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

export type PaymentStatus =
  | 'unpaid'
  | 'paid'
  | 'held_dispute'
  | 'refunded'
  | 'settled_and_refunded'

export type PaymentMethod = 'upi' | 'debit_card' | 'credit_card'
export type TransactionType = 'payment' | 'refund' | 'settlement'
export type DemoNotificationType =
  | 'booking_requested'
  | 'booking_accepted'
  | 'booking_rejected'
  | 'pickup_reminder'
  | 'return_reminder'
  | 'rental_completed'
  | 'deposit_refunded'
  | 'booking_cancelled'
  | 'payment_refunded'
  | 'return_otp'
  | 'dispute_raised'
  | 'dispute_resolved'

export type BookingTimelineEntry = {
  id: string
  status: string
  actorEmail: string
  actorRole: 'renter' | 'lender' | 'admin' | 'system'
  message: string
  createdAt: string
}

export type RentalBooking = {
  id: string
  requestKey: string
  productId: string
  productName: string
  productImage: string
  studentEmail: string
  studentName: string
  lenderEmail: string
  lenderName: string
  plan: RentalPlan
  duration: number
  durationLabel: string
  startAt: string
  endAt: string
  pickupLocation: string
  rate: number
  rentalCharge: number
  deposit: number
  totalPayable: number
  commissionPercent: number
  commissionAmount: number
  lenderEarnings: number
  status: BookingStatus
  paymentStatus: PaymentStatus
  createdAt: string
  reservationExpiresAt: string
  transactionId?: string
  paymentMethod?: PaymentMethod
  handoverOtp?: string
  returnOtp?: string
  returnCondition?: string
  disputeReason?: string
  disputeRaisedBy?: string
  disputeCreatedAt?: string
  disputeResolvedAt?: string
  timeline: BookingTimelineEntry[]
}

export type DemoTransaction = {
  id: string
  bookingId: string
  productId: string
  productName: string
  studentEmail: string
  lenderEmail: string
  type: TransactionType
  amount: number
  amountPaid: number
  rentalCharge: number
  deposit: number
  depositRefunded: number
  commissionAmount: number
  lenderEarnings: number
  paymentMethod?: PaymentMethod
  refundType?: 'full' | 'deposit'
  status: 'simulated_success' | 'simulated_refund' | 'simulated_settlement'
  createdAt: string
}

export type DemoNotification = {
  id: string
  bookingId: string
  recipientEmail: string
  type: DemoNotificationType
  message: string
  createdAt: string
  readAt?: string
}

export type NewBooking = Omit<
  RentalBooking,
  | 'id'
  | 'status'
  | 'paymentStatus'
  | 'createdAt'
  | 'reservationExpiresAt'
  | 'transactionId'
  | 'paymentMethod'
  | 'handoverOtp'
  | 'returnOtp'
  | 'returnCondition'
  | 'disputeReason'
  | 'disputeRaisedBy'
  | 'disputeCreatedAt'
  | 'disputeResolvedAt'
  | 'timeline'
>

export type BookingActionResult =
  | { ok: true; booking: RentalBooking }
  | { ok: false; reason: string }

export type PaymentResult =
  | { ok: true; booking: RentalBooking; transaction: DemoTransaction }
  | { ok: false; reason: string }

const RESERVATION_DURATION_MS = 15 * 60 * 1000

function createId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`
}

function createOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000))
}

function addTimeline(
  booking: RentalBooking,
  status: string,
  actorEmail: string,
  actorRole: BookingTimelineEntry['actorRole'],
  message: string,
  createdAt = new Date().toISOString(),
): BookingTimelineEntry[] {
  return [...booking.timeline, {
    id: createId('EVT'),
    status,
    actorEmail,
    actorRole,
    message,
    createdAt,
  }]
}

function makeNotification(
  booking: RentalBooking,
  recipientEmail: string,
  type: DemoNotificationType,
  message: string,
  createdAt: string,
): DemoNotification {
  return {
    id: createId('NTF'),
    bookingId: booking.id,
    recipientEmail,
    type,
    message,
    createdAt,
  }
}

function roleFor(booking: RentalBooking, actorEmail: string): 'renter' | 'lender' | null {
  const email = actorEmail.trim().toLowerCase()
  if (email && email === booking.studentEmail.toLowerCase()) return 'renter'
  if (email && booking.lenderEmail && email === booking.lenderEmail.toLowerCase()) return 'lender'
  return null
}

function transactionFor(
  booking: RentalBooking,
  type: TransactionType,
  now: number,
  amount: number,
  extra: { refundType?: DemoTransaction['refundType']; depositRefunded?: number } = {},
): DemoTransaction {
  const status = type === 'payment'
    ? 'simulated_success'
    : type === 'refund'
      ? 'simulated_refund'
      : 'simulated_settlement'

  return {
    id: createId(type === 'payment' ? 'CL-DEMO' : type === 'refund' ? 'CL-REFUND-DEMO' : 'CL-SETTLE-DEMO'),
    bookingId: booking.id,
    productId: booking.productId,
    productName: booking.productName,
    studentEmail: booking.studentEmail,
    lenderEmail: booking.lenderEmail,
    type,
    amount,
    amountPaid: amount,
    rentalCharge: booking.rentalCharge,
    deposit: booking.deposit,
    depositRefunded: extra.depositRefunded ?? 0,
    commissionAmount: booking.commissionAmount,
    lenderEarnings: booking.lenderEarnings,
    paymentMethod: type === 'payment' ? booking.paymentMethod : undefined,
    refundType: extra.refundType,
    status,
    createdAt: new Date(now).toISOString(),
  }
}

function createFullRefund(booking: RentalBooking, transactions: DemoTransaction[], now: number): DemoTransaction | undefined {
  if (booking.paymentStatus === 'unpaid' || transactions.some((transaction) => transaction.bookingId === booking.id && transaction.type === 'refund')) return undefined
  return transactionFor(booking, 'refund', now, booking.totalPayable, {
    refundType: 'full',
    depositRefunded: booking.deposit,
  })
}

function createCompletionTransactions(
  booking: RentalBooking,
  transactions: DemoTransaction[],
  now: number,
): DemoTransaction[] {
  const created: DemoTransaction[] = []
  if (!transactions.some((transaction) => transaction.bookingId === booking.id && transaction.type === 'settlement')) {
    created.push(transactionFor(booking, 'settlement', now, booking.lenderEarnings))
  }
  if (!transactions.some((transaction) => transaction.bookingId === booking.id && transaction.type === 'refund')) {
    created.push(transactionFor(booking, 'refund', now, booking.deposit, {
      refundType: 'deposit',
      depositRefunded: booking.deposit,
    }))
  }
  return created
}

export function bookingOverlaps(booking: RentalBooking, startAt: string, endAt: string): boolean {
  const existingStart = new Date(booking.startAt).getTime()
  const existingEnd = new Date(booking.endAt).getTime()
  const requestedStart = new Date(startAt).getTime()
  const requestedEnd = new Date(endAt).getTime()

  if (![existingStart, existingEnd, requestedStart, requestedEnd].every(Number.isFinite)) return false
  return requestedStart < existingEnd && requestedEnd > existingStart
}

export function isBookingBlocking(booking: RentalBooking, now = Date.now()): boolean {
  if (booking.status === 'pending_payment') {
    return new Date(booking.reservationExpiresAt).getTime() > now
  }
  return [
    'pending_approval',
    'confirmed',
    'ready_for_pickup',
    'active_rental',
    'return_requested',
    'disputed',
  ].includes(booking.status)
}

function expireReservations(bookings: RentalBooking[], now: number): RentalBooking[] {
  return bookings.map((booking) => {
    if (booking.status !== 'pending_payment' || new Date(booking.reservationExpiresAt).getTime() > now) return booking
    return {
      ...booking,
      status: 'expired',
      timeline: addTimeline(booking, 'expired', 'system', 'system', 'Unpaid checkout reservation expired.', new Date(now).toISOString()),
    }
  })
}

type BookingStore = {
  bookings: RentalBooking[]
  transactions: DemoTransaction[]
  notifications: DemoNotification[]
  createBooking: (input: NewBooking) => BookingActionResult
  completePayment: (bookingId: string, paymentMethod: PaymentMethod, actorEmail: string) => PaymentResult
  acceptBooking: (bookingId: string, actorEmail: string) => BookingActionResult
  rejectBooking: (bookingId: string, actorEmail: string) => BookingActionResult
  cancelBooking: (bookingId: string, actorEmail: string) => BookingActionResult
  markReadyForPickup: (bookingId: string, actorEmail: string) => BookingActionResult
  confirmPickup: (bookingId: string, actorEmail: string, otp: string) => BookingActionResult
  requestReturn: (bookingId: string, actorEmail: string) => BookingActionResult
  issueReturnOtp: (bookingId: string, actorEmail: string, condition: string) => BookingActionResult
  completeReturn: (bookingId: string, actorEmail: string, otp: string) => BookingActionResult
  raiseDispute: (bookingId: string, actorEmail: string, reason: string) => BookingActionResult
  resolveDispute: (bookingId: string, actorEmail: string, decision: 'complete' | 'refund') => BookingActionResult
  markNotificationRead: (notificationId: string, actorEmail: string) => void
  markAllNotificationsRead: (actorEmail: string) => void
}

export const useBookingStore = create<BookingStore>()(
  persist(
    (set) => ({
      bookings: [],
      transactions: [],
      notifications: [],
      createBooking: (input) => {
        let result: BookingActionResult = { ok: false, reason: 'overlap' }
        const now = Date.now()

        set((state) => {
          const bookings = expireReservations(state.bookings, now)
          const existingRequest = bookings.find((booking) => booking.requestKey === input.requestKey)

          if (existingRequest) {
            result = existingRequest.status === 'expired'
              ? { ok: false, reason: 'reservation_expired' }
              : { ok: true, booking: existingRequest }
            return { bookings }
          }

          const overlappingBooking = bookings.some((booking) =>
            booking.productId === input.productId &&
            isBookingBlocking(booking, now) &&
            bookingOverlaps(booking, input.startAt, input.endAt),
          )
          if (overlappingBooking) {
            result = { ok: false, reason: 'overlap' }
            return { bookings }
          }

          const createdAt = new Date(now).toISOString()
          const booking: RentalBooking = {
            ...input,
            id: createId('CLB'),
            status: 'pending_payment',
            paymentStatus: 'unpaid',
            createdAt,
            reservationExpiresAt: new Date(now + RESERVATION_DURATION_MS).toISOString(),
            timeline: [{
              id: createId('EVT'),
              status: 'pending_payment',
              actorEmail: input.studentEmail,
              actorRole: 'renter',
              message: 'Rental request created; awaiting simulated checkout.',
              createdAt,
            }],
          }
          result = { ok: true, booking }
          return { bookings: [...bookings, booking] }
        })

        return result
      },
      completePayment: (bookingId, paymentMethod, actorEmail) => {
        let result: PaymentResult = { ok: false, reason: 'not_found' }
        const now = Date.now()

        set((state) => {
          const existingBooking = state.bookings.find((booking) => booking.id === bookingId)
          if (!existingBooking) {
            result = { ok: false, reason: 'not_found' }
            return state
          }
          if (roleFor(existingBooking, actorEmail) !== 'renter') {
            result = { ok: false, reason: 'unauthorized' }
            return state
          }

          const existingPayment = state.transactions.find((transaction) =>
            transaction.bookingId === bookingId && transaction.type === 'payment',
          )
          if (existingPayment) {
            result = { ok: true, booking: existingBooking, transaction: existingPayment }
            return state
          }

          const bookings = expireReservations(state.bookings, now)
          const booking = bookings.find((item) => item.id === bookingId)
          if (!booking) {
            result = { ok: false, reason: 'not_found' }
            return { bookings }
          }
          if (booking.status === 'expired') {
            result = { ok: false, reason: 'reservation_expired' }
            return { bookings }
          }
          if (booking.status !== 'pending_payment') {
            result = { ok: false, reason: 'booking_unavailable' }
            return { bookings }
          }

          const transaction: DemoTransaction = {
            ...transactionFor(booking, 'payment', now, booking.totalPayable),
            paymentMethod,
          }
          const updatedBooking: RentalBooking = {
            ...booking,
            status: 'pending_approval',
            paymentStatus: 'paid',
            paymentMethod,
            transactionId: transaction.id,
            timeline: addTimeline(booking, 'pending_approval', actorEmail, 'renter', 'Simulated payment recorded; awaiting lender approval.', new Date(now).toISOString()),
          }
          const notifications = booking.lenderEmail
            ? [makeNotification(updatedBooking, booking.lenderEmail, 'booking_requested', `${booking.studentName} requested ${booking.productName}. Review the rental request.`, new Date(now).toISOString())]
            : []
          result = { ok: true, booking: updatedBooking, transaction }
          return {
            bookings: bookings.map((item) => item.id === booking.id ? updatedBooking : item),
            transactions: [...state.transactions, transaction],
            notifications: [...state.notifications, ...notifications],
          }
        })

        return result
      },
      acceptBooking: (bookingId, actorEmail) => {
        let result: BookingActionResult = { ok: false, reason: 'not_found' }
        const now = Date.now()
        set((state) => {
          const booking = state.bookings.find((item) => item.id === bookingId)
          if (!booking) {
            result = { ok: false, reason: 'not_found' }
            return state
          }
          if (roleFor(booking, actorEmail) !== 'lender') {
            result = { ok: false, reason: 'unauthorized' }
            return state
          }
          if (booking.status !== 'pending_approval') {
            result = { ok: false, reason: 'invalid_transition' }
            return state
          }
          const updated: RentalBooking = {
            ...booking,
            status: 'confirmed',
            timeline: addTimeline(booking, 'confirmed', actorEmail, 'lender', 'Lender accepted the rental request.', new Date(now).toISOString()),
          }
          result = { ok: true, booking: updated }
          return {
            bookings: state.bookings.map((item) => item.id === bookingId ? updated : item),
            notifications: [...state.notifications, makeNotification(updated, booking.studentEmail, 'booking_accepted', `${booking.lenderName} accepted your ${booking.productName} rental.`, new Date(now).toISOString())],
          }
        })
        return result
      },
      rejectBooking: (bookingId, actorEmail) => {
        let result: BookingActionResult = { ok: false, reason: 'not_found' }
        const now = Date.now()
        set((state) => {
          const booking = state.bookings.find((item) => item.id === bookingId)
          if (!booking) {
            result = { ok: false, reason: 'not_found' }
            return state
          }
          if (roleFor(booking, actorEmail) !== 'lender') {
            result = { ok: false, reason: 'unauthorized' }
            return state
          }
          if (booking.status !== 'pending_approval') {
            result = { ok: false, reason: 'invalid_transition' }
            return state
          }
          const refund = createFullRefund(booking, state.transactions, now)
          const updated: RentalBooking = {
            ...booking,
            status: 'rejected',
            paymentStatus: refund ? 'refunded' : booking.paymentStatus,
            timeline: addTimeline(booking, 'rejected', actorEmail, 'lender', 'Lender rejected the rental request.', new Date(now).toISOString()),
          }
          const notices = [
            makeNotification(updated, booking.studentEmail, 'booking_rejected', `${booking.lenderName} rejected your ${booking.productName} request.`, new Date(now).toISOString()),
            ...(refund ? [makeNotification(updated, booking.studentEmail, 'payment_refunded', `A simulated refund of ₹${booking.totalPayable.toLocaleString('en-IN')} was recorded for ${booking.productName}.`, new Date(now).toISOString())] : []),
          ]
          result = { ok: true, booking: updated }
          return {
            bookings: state.bookings.map((item) => item.id === bookingId ? updated : item),
            transactions: refund ? [...state.transactions, refund] : state.transactions,
            notifications: [...state.notifications, ...notices],
          }
        })
        return result
      },
      cancelBooking: (bookingId, actorEmail) => {
        let result: BookingActionResult = { ok: false, reason: 'not_found' }
        const now = Date.now()
        set((state) => {
          const booking = state.bookings.find((item) => item.id === bookingId)
          if (!booking) {
            result = { ok: false, reason: 'not_found' }
            return state
          }
          const actorRole = roleFor(booking, actorEmail)
          if (!actorRole) {
            result = { ok: false, reason: 'unauthorized' }
            return state
          }
          const eligible = actorRole === 'renter'
            ? ['pending_payment', 'pending_approval', 'confirmed', 'ready_for_pickup'].includes(booking.status)
            : ['pending_approval', 'confirmed', 'ready_for_pickup'].includes(booking.status)
          if (!eligible) {
            result = { ok: false, reason: 'invalid_transition' }
            return state
          }
          const refund = createFullRefund(booking, state.transactions, now)
          const updated: RentalBooking = {
            ...booking,
            status: 'cancelled',
            paymentStatus: refund ? 'refunded' : booking.paymentStatus,
            timeline: addTimeline(booking, 'cancelled', actorEmail, actorRole, 'Booking cancelled before handover.', new Date(now).toISOString()),
          }
          const otherParty = actorRole === 'renter' ? booking.lenderEmail : booking.studentEmail
          const notices = otherParty
            ? [makeNotification(updated, otherParty, 'booking_cancelled', `${actorRole === 'renter' ? booking.studentName : booking.lenderName} cancelled ${booking.productName}.`, new Date(now).toISOString())]
            : []
          if (refund) notices.push(makeNotification(updated, booking.studentEmail, 'payment_refunded', `A simulated full refund was recorded for ${booking.productName}.`, new Date(now).toISOString()))
          result = { ok: true, booking: updated }
          return {
            bookings: state.bookings.map((item) => item.id === bookingId ? updated : item),
            transactions: refund ? [...state.transactions, refund] : state.transactions,
            notifications: [...state.notifications, ...notices],
          }
        })
        return result
      },
      markReadyForPickup: (bookingId, actorEmail) => {
        let result: BookingActionResult = { ok: false, reason: 'not_found' }
        const now = Date.now()
        set((state) => {
          const booking = state.bookings.find((item) => item.id === bookingId)
          if (!booking) {
            result = { ok: false, reason: 'not_found' }
            return state
          }
          if (roleFor(booking, actorEmail) !== 'lender') {
            result = { ok: false, reason: 'unauthorized' }
            return state
          }
          if (booking.status !== 'confirmed') {
            result = { ok: false, reason: 'invalid_transition' }
            return state
          }
          const updated: RentalBooking = {
            ...booking,
            status: 'ready_for_pickup',
            handoverOtp: createOtp(),
            timeline: addTimeline(booking, 'ready_for_pickup', actorEmail, 'lender', 'Lender marked the item ready for campus pickup.', new Date(now).toISOString()),
          }
          result = { ok: true, booking: updated }
          return {
            bookings: state.bookings.map((item) => item.id === bookingId ? updated : item),
            notifications: [...state.notifications, makeNotification(updated, booking.studentEmail, 'pickup_reminder', `${booking.productName} is ready for pickup at ${booking.pickupLocation}. View your rental for the simulated pickup OTP.`, new Date(now).toISOString())],
          }
        })
        return result
      },
      confirmPickup: (bookingId, actorEmail, otp) => {
        let result: BookingActionResult = { ok: false, reason: 'not_found' }
        const now = Date.now()
        set((state) => {
          const booking = state.bookings.find((item) => item.id === bookingId)
          if (!booking) {
            result = { ok: false, reason: 'not_found' }
            return state
          }
          if (roleFor(booking, actorEmail) !== 'lender') {
            result = { ok: false, reason: 'unauthorized' }
            return state
          }
          if (booking.status !== 'ready_for_pickup') {
            result = { ok: false, reason: 'invalid_transition' }
            return state
          }
          if (!booking.handoverOtp || otp.trim() !== booking.handoverOtp) {
            result = { ok: false, reason: 'invalid_otp' }
            return state
          }
          const updated: RentalBooking = {
            ...booking,
            status: 'active_rental',
            handoverOtp: undefined,
            timeline: addTimeline(booking, 'active_rental', actorEmail, 'lender', 'Pickup OTP verified; rental started.', new Date(now).toISOString()),
          }
          result = { ok: true, booking: updated }
          return {
            bookings: state.bookings.map((item) => item.id === bookingId ? updated : item),
          }
        })
        return result
      },
      requestReturn: (bookingId, actorEmail) => {
        let result: BookingActionResult = { ok: false, reason: 'not_found' }
        const now = Date.now()
        set((state) => {
          const booking = state.bookings.find((item) => item.id === bookingId)
          if (!booking) {
            result = { ok: false, reason: 'not_found' }
            return state
          }
          if (roleFor(booking, actorEmail) !== 'renter') {
            result = { ok: false, reason: 'unauthorized' }
            return state
          }
          if (booking.status !== 'active_rental') {
            result = { ok: false, reason: 'invalid_transition' }
            return state
          }
          const updated: RentalBooking = {
            ...booking,
            status: 'return_requested',
            timeline: addTimeline(booking, 'return_requested', actorEmail, 'renter', 'Renter requested to return the item.', new Date(now).toISOString()),
          }
          result = { ok: true, booking: updated }
          return {
            bookings: state.bookings.map((item) => item.id === bookingId ? updated : item),
            notifications: booking.lenderEmail
              ? [...state.notifications, makeNotification(updated, booking.lenderEmail, 'return_reminder', `${booking.studentName} requested to return ${booking.productName}. Review its condition and issue the return OTP.`, new Date(now).toISOString())]
              : state.notifications,
          }
        })
        return result
      },
      issueReturnOtp: (bookingId, actorEmail, condition) => {
        let result: BookingActionResult = { ok: false, reason: 'not_found' }
        const now = Date.now()
        set((state) => {
          const booking = state.bookings.find((item) => item.id === bookingId)
          if (!booking) {
            result = { ok: false, reason: 'not_found' }
            return state
          }
          if (roleFor(booking, actorEmail) !== 'lender') {
            result = { ok: false, reason: 'unauthorized' }
            return state
          }
          if (booking.status !== 'return_requested') {
            result = { ok: false, reason: 'invalid_transition' }
            return state
          }
          if (booking.returnOtp) {
            result = { ok: false, reason: 'return_otp_already_issued' }
            return state
          }
          if (!condition.trim()) {
            result = { ok: false, reason: 'condition_required' }
            return state
          }
          const updated: RentalBooking = {
            ...booking,
            returnCondition: condition.trim(),
            returnOtp: createOtp(),
            timeline: addTimeline(booking, 'return_condition_confirmed', actorEmail, 'lender', `Lender recorded return condition: ${condition.trim()}. Return OTP issued.`, new Date(now).toISOString()),
          }
          result = { ok: true, booking: updated }
          return {
            bookings: state.bookings.map((item) => item.id === bookingId ? updated : item),
            notifications: [...state.notifications, makeNotification(updated, booking.studentEmail, 'return_otp', `Return condition was recorded for ${booking.productName}. View your rental for the simulated return OTP.`, new Date(now).toISOString())],
          }
        })
        return result
      },
      completeReturn: (bookingId, actorEmail, otp) => {
        let result: BookingActionResult = { ok: false, reason: 'not_found' }
        const now = Date.now()
        set((state) => {
          const booking = state.bookings.find((item) => item.id === bookingId)
          if (!booking) {
            result = { ok: false, reason: 'not_found' }
            return state
          }
          if (roleFor(booking, actorEmail) !== 'lender') {
            result = { ok: false, reason: 'unauthorized' }
            return state
          }
          if (booking.status !== 'return_requested' || !booking.returnOtp) {
            result = { ok: false, reason: 'invalid_transition' }
            return state
          }
          if (otp.trim() !== booking.returnOtp) {
            result = { ok: false, reason: 'invalid_otp' }
            return state
          }
          const updated: RentalBooking = {
            ...booking,
            status: 'completed',
            paymentStatus: 'settled_and_refunded',
            returnOtp: undefined,
            timeline: addTimeline(booking, 'completed', actorEmail, 'lender', 'Return OTP verified; rental completed and simulated settlement processed.', new Date(now).toISOString()),
          }
          const createdTransactions = createCompletionTransactions(updated, state.transactions, now)
          result = { ok: true, booking: updated }
          return {
            bookings: state.bookings.map((item) => item.id === bookingId ? updated : item),
            transactions: [...state.transactions, ...createdTransactions],
            notifications: [
              ...state.notifications,
              makeNotification(updated, booking.studentEmail, 'rental_completed', `${booking.productName} rental is complete.`, new Date(now).toISOString()),
              ...(booking.lenderEmail ? [makeNotification(updated, booking.lenderEmail, 'rental_completed', `${booking.productName} rental is complete.`, new Date(now).toISOString())] : []),
              makeNotification(updated, booking.studentEmail, 'deposit_refunded', `The simulated refundable deposit for ${booking.productName} was returned.`, new Date(now).toISOString()),
            ],
          }
        })
        return result
      },
      raiseDispute: (bookingId, actorEmail, reason) => {
        let result: BookingActionResult = { ok: false, reason: 'not_found' }
        const now = Date.now()
        set((state) => {
          const booking = state.bookings.find((item) => item.id === bookingId)
          if (!booking) {
            result = { ok: false, reason: 'not_found' }
            return state
          }
          const actorRole = roleFor(booking, actorEmail)
          if (!actorRole) {
            result = { ok: false, reason: 'unauthorized' }
            return state
          }
          if (!['pending_approval', 'confirmed', 'ready_for_pickup', 'active_rental', 'return_requested'].includes(booking.status)) {
            result = { ok: false, reason: 'invalid_transition' }
            return state
          }
          if (!reason.trim()) {
            result = { ok: false, reason: 'reason_required' }
            return state
          }
          const updated: RentalBooking = {
            ...booking,
            status: 'disputed',
            paymentStatus: booking.paymentStatus === 'paid' ? 'held_dispute' : booking.paymentStatus,
            disputeReason: reason.trim(),
            disputeRaisedBy: actorEmail,
            disputeCreatedAt: new Date(now).toISOString(),
            timeline: addTimeline(booking, 'disputed', actorEmail, actorRole, `Dispute raised: ${reason.trim()}. Simulated settlement is on hold.`, new Date(now).toISOString()),
          }
          const otherParty = actorRole === 'renter' ? booking.lenderEmail : booking.studentEmail
          result = { ok: true, booking: updated }
          return {
            bookings: state.bookings.map((item) => item.id === bookingId ? updated : item),
            notifications: [
              ...state.notifications,
              ...(otherParty ? [makeNotification(updated, otherParty, 'dispute_raised', `A dispute was raised for ${booking.productName}. Simulated settlement is on hold.`, new Date(now).toISOString())] : []),
              makeNotification(updated, DEMO_ADMIN_EMAIL, 'dispute_raised', `A dispute needs review for ${booking.productName}.`, new Date(now).toISOString()),
            ],
          }
        })
        return result
      },
      resolveDispute: (bookingId, actorEmail, decision) => {
        let result: BookingActionResult = { ok: false, reason: 'not_found' }
        const now = Date.now()
        set((state) => {
          const booking = state.bookings.find((item) => item.id === bookingId)
          if (!booking) {
            result = { ok: false, reason: 'not_found' }
            return state
          }
          if (actorEmail.trim().toLowerCase() !== DEMO_ADMIN_EMAIL) {
            result = { ok: false, reason: 'unauthorized' }
            return state
          }
          if (booking.status !== 'disputed') {
            result = { ok: false, reason: 'invalid_transition' }
            return state
          }
          const completed = decision === 'complete'
          const updated: RentalBooking = {
            ...booking,
            status: completed ? 'completed' : 'cancelled',
            paymentStatus: completed ? 'settled_and_refunded' : booking.paymentStatus === 'unpaid' ? 'unpaid' : 'refunded',
            disputeResolvedAt: new Date(now).toISOString(),
            timeline: addTimeline(
              booking,
              completed ? 'completed' : 'cancelled',
              actorEmail,
              'admin',
              completed ? 'Demo admin resolved the dispute in favor of completion; settlement and deposit return recorded.' : 'Demo admin resolved the dispute with a simulated full refund.',
              new Date(now).toISOString(),
            ),
          }
          const createdTransactions = completed
            ? createCompletionTransactions(updated, state.transactions, now)
            : [createFullRefund(booking, state.transactions, now)].filter((transaction): transaction is DemoTransaction => transaction !== undefined)
          const notifications = [
            makeNotification(updated, booking.studentEmail, 'dispute_resolved', `The dispute for ${booking.productName} was resolved by the demo admin.`, new Date(now).toISOString()),
            ...(booking.lenderEmail ? [makeNotification(updated, booking.lenderEmail, 'dispute_resolved', `The dispute for ${booking.productName} was resolved by the demo admin.`, new Date(now).toISOString())] : []),
            ...(!completed && createdTransactions.length ? [makeNotification(updated, booking.studentEmail, 'payment_refunded', `A simulated full refund was recorded for ${booking.productName}.`, new Date(now).toISOString())] : []),
            ...(completed ? [makeNotification(updated, booking.studentEmail, 'rental_completed', `${booking.productName} rental is complete.`, new Date(now).toISOString()), makeNotification(updated, booking.studentEmail, 'deposit_refunded', `The simulated refundable deposit for ${booking.productName} was returned.`, new Date(now).toISOString())] : []),
          ]
          result = { ok: true, booking: updated }
          return {
            bookings: state.bookings.map((item) => item.id === bookingId ? updated : item),
            transactions: [...state.transactions, ...createdTransactions],
            notifications: [...state.notifications, ...notifications],
          }
        })
        return result
      },
      markNotificationRead: (notificationId, actorEmail) =>
        set((state) => ({
          notifications: state.notifications.map((notification) =>
            notification.id === notificationId &&
            notification.recipientEmail.toLowerCase() === actorEmail.toLowerCase() &&
            !notification.readAt
              ? { ...notification, readAt: new Date().toISOString() }
              : notification,
          ),
        })),
      markAllNotificationsRead: (actorEmail) =>
        set((state) => ({
          notifications: state.notifications.map((notification) =>
            notification.recipientEmail.toLowerCase() === actorEmail.toLowerCase() && !notification.readAt
              ? { ...notification, readAt: new Date().toISOString() }
              : notification,
          ),
        })),
    }),
    {
      name: 'campusloop-demo-bookings',
      merge: (persistedState, currentState) => {
        if (typeof persistedState !== 'object' || persistedState === null) return currentState
        const saved = persistedState as Partial<BookingStore>
        const transactions = Array.isArray(saved.transactions) ? saved.transactions : []
        const bookings = Array.isArray(saved.bookings) ? saved.bookings.map((booking) => ({
          ...booking,
          lenderEmail: booking.lenderEmail ?? '',
          paymentStatus: booking.paymentStatus ?? (booking.status === 'pending_payment' || booking.status === 'expired' ? 'unpaid' : 'paid'),
          timeline: Array.isArray(booking.timeline) ? booking.timeline : [],
        })) : []
        return {
          ...currentState,
          ...saved,
          bookings,
          transactions: transactions.map((transaction) => ({
            ...transaction,
            productId: transaction.productId ?? bookings.find((booking) => booking.id === transaction.bookingId)?.productId ?? '',
            productName: transaction.productName ?? bookings.find((booking) => booking.id === transaction.bookingId)?.productName ?? 'Rental item',
            lenderEmail: transaction.lenderEmail ?? bookings.find((booking) => booking.id === transaction.bookingId)?.lenderEmail ?? '',
            type: transaction.type ?? 'payment',
            amount: transaction.amount ?? transaction.amountPaid,
            depositRefunded: transaction.depositRefunded ?? 0,
          })),
          notifications: Array.isArray(saved.notifications) ? saved.notifications : [],
        }
      },
    },
  ),
)
