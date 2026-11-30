import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  MapPin,
  MessageCircle,
  Package,
  ShieldCheck,
} from 'lucide-react'
import { formatRupees } from '../data/products'
import { useBookingStore, type BookingActionResult } from '../store/bookings'
import { useMessageStore } from '../store/messages'
import { useProductStore } from '../store/products'
import { useStudentSession } from '../store/studentSession'
import {
  bookingStatusLabels,
  canCancelBooking,
  formatBookingDate,
  getBookingPartyRole,
} from '../utils/booking'
import { createConversationContext } from '../utils/messaging'

const paymentStatusLabels = {
  unpaid: 'Not paid',
  paid: 'Simulated payment received',
  held_dispute: 'Held for dispute review',
  refunded: 'Simulated refund issued',
  settled_and_refunded: 'Lender settlement + deposit refund recorded',
}

function RentalDetailPage() {
  const { bookingId } = useParams()
  const navigate = useNavigate()
  const student = useStudentSession((state) => state.student)
  const bookings = useBookingStore((state) => state.bookings)
  const transactions = useBookingStore((state) => state.transactions)
  const confirmPickup = useBookingStore((state) => state.confirmPickup)
  const issueReturnOtp = useBookingStore((state) => state.issueReturnOtp)
  const completeReturn = useBookingStore((state) => state.completeReturn)
  const raiseDispute = useBookingStore((state) => state.raiseDispute)
  const openConversation = useMessageStore((state) => state.openConversation)
  const products = useProductStore((state) => state.products)
  const booking = bookings.find((item) => item.id === bookingId)
  const [pickupCode, setPickupCode] = useState('')
  const [returnCode, setReturnCode] = useState('')
  const [condition, setCondition] = useState('')
  const [disputeReason, setDisputeReason] = useState('')
  const [feedback, setFeedback] = useState('')

  if (!student || !booking) return <Navigate to="/my-bookings" replace />
  const role = getBookingPartyRole(booking, student.email)
  if (!role) return <Navigate to="/my-bookings" replace />

  const product = products.find((item) => item.id === booking.productId)
  const bookingTransactions = transactions
    .filter((transaction) => transaction.bookingId === booking.id)
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt))
  const isRenter = role === 'renter'
  const canRaiseDispute = ['pending_approval', 'confirmed', 'ready_for_pickup', 'active_rental', 'return_requested'].includes(booking.status)
  const canCancel = canCancelBooking(booking, student.email)

  const showResult = (result: BookingActionResult, successMessage: string) => {
    setFeedback(result.ok ? successMessage : `Action not completed: ${result.reason.replace(/_/g, ' ')}.`)
  }

  const handleDispute = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const result = raiseDispute(booking.id, student.email, disputeReason)
    showResult(result, 'Dispute recorded. Simulated settlement is now on hold.')
    if (result.ok) setDisputeReason('')
  }

  const handleCondition = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const result = issueReturnOtp(booking.id, student.email, condition)
    showResult(result, 'Return condition saved and a simulated OTP was generated for the renter.')
    if (result.ok) setCondition('')
  }

  const handlePickup = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const result = confirmPickup(booking.id, student.email, pickupCode)
    showResult(result, result.ok ? 'Pickup confirmed; the rental is now active.' : 'Pickup OTP was not accepted.')
    if (result.ok) setPickupCode('')
  }

  const handleReturn = (event: FormEvent<HTMLFormEvent>) => {
    event.preventDefault()
    const result = completeReturn(booking.id, student.email, returnCode)
    showResult(result, result.ok ? 'Return confirmed. Settlement and deposit refund were recorded.' : 'Return OTP was not accepted.')
    if (result.ok) setReturnCode('')
  }

  const messageOtherParty = () => {
    const result = openConversation(createConversationContext(student, product, booking))
    if (result.ok) navigate(`/messages/${result.conversation.id}`)
    else setFeedback(result.reason === 'self_message'
      ? 'You cannot message yourself.'
      : 'Could not open this local demonstration conversation.')
  }

  return (
    <main className="rental-flow-page">
      <div className="rental-flow-container">
        <Link className="rental-back-link" to="/my-bookings"><ArrowLeft size={16} /> Back to my bookings</Link>
        <header className="rental-flow-heading">
          <div><span className="rental-flow-eyebrow"><BadgeCheck size={14} /> UPES Dehradun · Demo rental</span><h1>Rental details</h1><p>Manage the handover and return lifecycle for this simulated booking.</p></div>
          <span className={`rental-lifecycle-status status-${booking.status}`}>{bookingStatusLabels[booking.status]}</span>
        </header>

        <div className="rental-detail-layout">
          <div className="rental-detail-main">
            <section className="rental-flow-card rental-message-card">
              <div><strong>Coordinate this rental</strong><p>Message the {isRenter ? 'lender' : 'renter'} about this demonstration booking.</p></div>
              <button type="button" className="button button-light" onClick={messageOtherParty}><MessageCircle size={15} /> Message {isRenter ? booking.lenderName : booking.studentName}</button>
            </section>
            <section className="rental-flow-card rental-item-card">
              <div className="rental-item-image"><Package size={24} /><img src={product?.image ?? booking.productImage} alt={product?.name ?? booking.productName} onError={(event) => event.currentTarget.classList.add('is-broken')} /></div>
              <div><span className="sample-pill">Demonstration booking</span><h2>{product?.name ?? booking.productName}</h2><p>{product?.description ?? 'Saved listing information for this demonstration booking.'}</p><small><MapPin size={13} /> {booking.pickupLocation}</small></div>
            </section>

            <section className="rental-flow-card">
              <div className="rental-card-heading"><div><span>01</span><div><h2>Booking information</h2><p>Product, dates, participants, and payment state.</p></div></div></div>
              <div className="rental-detail-grid">
                <div><span>Rental dates</span><strong>{formatBookingDate(booking.startAt, booking.plan)} – {formatBookingDate(booking.endAt, booking.plan)}</strong></div>
                <div><span>Rental plan</span><strong>{booking.durationLabel} · {formatRupees(booking.rate)} / {booking.plan === 'hourly' ? 'hour' : booking.plan === 'weekly' ? 'week' : 'day'}</strong></div>
                <div><span>Renter</span><strong>{booking.studentName}<small>{booking.studentEmail}</small></strong></div>
                <div><span>Lender</span><strong>{booking.lenderName}<small>{booking.lenderEmail || 'Sample lender account'}</small></strong></div>
                <div><span>Pickup location</span><strong>{booking.pickupLocation}</strong></div>
                <div><span>Payment status</span><strong>{paymentStatusLabels[booking.paymentStatus]}</strong></div>
              </div>
              <div className="rental-price-rows rental-detail-prices">
                <div><span>Rental charge</span><strong>{formatRupees(booking.rentalCharge)}</strong></div>
                <div><span>Refundable deposit · not revenue</span><strong>{formatRupees(booking.deposit)}</strong></div>
                <div><span>Platform commission · deducted from rental</span><strong>{formatRupees(booking.commissionAmount)}</strong></div>
                <div><span>Lender earnings after commission</span><strong>{formatRupees(booking.lenderEarnings)}</strong></div>
                <div className="rental-total-row"><span>Simulated total payable</span><strong>{formatRupees(booking.totalPayable)}</strong></div>
              </div>
            </section>

            {booking.status === 'disputed' && (
              <div className="rental-dispute-banner" role="status"><AlertTriangle size={18} /><span><strong>Settlement on hold.</strong> {booking.disputeReason} A demo admin must resolve this dispute.</span></div>
            )}

            {booking.status === 'ready_for_pickup' && isRenter && booking.handoverOtp && (
              <section className="rental-flow-card rental-otp-card"><ShieldCheck size={20} /><div><strong>Simulated pickup OTP</strong><p>Show this code to the lender at handover. The lender enters it to activate the rental.</p><code>{booking.handoverOtp}</code></div></section>
            )}
            {booking.status === 'return_requested' && isRenter && booking.returnOtp && (
              <section className="rental-flow-card rental-otp-card"><ShieldCheck size={20} /><div><strong>Simulated return OTP</strong><p>Share this code with the lender after they confirm the item condition.</p><code>{booking.returnOtp}</code>{booking.returnCondition && <small>Condition recorded: {booking.returnCondition}</small>}</div></section>
            )}

            <section className="rental-flow-card rental-lifecycle-actions">
              <div className="rental-card-heading"><div><span>02</span><div><h2>Next steps</h2><p>Only the renter or lender can perform actions assigned to their role.</p></div></div></div>
              {booking.status === 'pending_payment' && isRenter && <Link className="button button-dark" to={`/checkout/${booking.id}`}>Continue simulated checkout <ArrowRight size={16} /></Link>}
              {booking.status === 'pending_approval' && !isRenter && <>
                <p>The renter’s simulated payment is recorded. Accept to confirm the booking or reject to issue a full simulated refund.</p>
                <div className="rental-action-row"><button type="button" className="button button-dark" onClick={() => showResult(useBookingStore.getState().acceptBooking(booking.id, student.email), 'Booking accepted.')}>Accept request</button><button type="button" className="button button-light" onClick={() => showResult(useBookingStore.getState().rejectBooking(booking.id, student.email), 'Booking rejected and the simulated payment refunded.')}>Reject &amp; refund</button></div>
              </>}
              {booking.status === 'pending_approval' && isRenter && <p>Your request is waiting for the lender’s response. The simulated payment is held until they accept or reject.</p>}
              {booking.status === 'confirmed' && !isRenter && <><p>Mark the item ready when pickup arrangements are confirmed. A one-time simulated OTP will be shown to the renter.</p><button type="button" className="button button-dark" onClick={() => showResult(useBookingStore.getState().markReadyForPickup(booking.id, student.email), 'Item marked ready; pickup OTP generated for the renter.')}>Mark ready for pickup</button></>}
              {booking.status === 'confirmed' && isRenter && <p>The lender confirmed this booking. Wait for the pickup-ready notification before handover.</p>}
              {booking.status === 'ready_for_pickup' && !isRenter && <form className="rental-action-form" onSubmit={handlePickup}><label className="form-field"><span>Enter the renter’s pickup OTP</span><input inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required value={pickupCode} onChange={(event) => setPickupCode(event.target.value)} /></label><button className="button button-dark" type="submit">Confirm handover</button></form>}
              {booking.status === 'active_rental' && isRenter && <><p>Rental is active. When returning the item, request a return here. Cancellation is no longer available.</p><button type="button" className="button button-dark" onClick={() => showResult(useBookingStore.getState().requestReturn(booking.id, student.email), 'Return requested; the lender was notified.')}>Request return</button></>}
              {booking.status === 'active_rental' && !isRenter && <p>The rental is active. The renter will request the return when ready.</p>}
              {booking.status === 'return_requested' && !isRenter && !booking.returnOtp && <form className="rental-action-form" onSubmit={handleCondition}><label className="form-field"><span>Condition on return</span><select required value={condition} onChange={(event) => setCondition(event.target.value)}><option value="">Select a condition</option><option>Good condition</option><option>Needs review</option></select></label><p>Confirming condition issues a simulated OTP to the renter; the rental remains unsettled until you verify it.</p><button className="button button-dark" type="submit">Confirm condition &amp; issue OTP</button></form>}
              {booking.status === 'return_requested' && !isRenter && booking.returnOtp && <form className="rental-action-form" onSubmit={handleReturn}><p>Condition recorded: <strong>{booking.returnCondition}</strong>. Enter the renter’s return OTP to complete the rental, release lender earnings, and refund the deposit.</p><label className="form-field"><span>Renter’s return OTP</span><input inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required value={returnCode} onChange={(event) => setReturnCode(event.target.value)} /></label><button className="button button-dark" type="submit">Confirm return &amp; settle</button></form>}
              {booking.status === 'return_requested' && isRenter && !booking.returnOtp && <p>The lender is checking the returned item’s condition. A simulated return OTP will appear here once they confirm.</p>}
              {booking.status === 'completed' && <p>Rental completed. Simulated lender earnings were settled and the refundable deposit was returned.</p>}
              {['cancelled', 'rejected', 'expired'].includes(booking.status) && <p>This booking is closed. Payment state: {paymentStatusLabels[booking.paymentStatus]}.</p>}
              {['cancelled', 'rejected', 'expired'].includes(booking.status) && isRenter && <Link className="button button-dark" to={`/booking/${booking.productId}`}>Start another booking</Link>}
              {canCancel && <button type="button" className="button button-light rental-cancel-button" onClick={() => showResult(useBookingStore.getState().cancelBooking(booking.id, student.email), 'Booking cancelled; any eligible simulated refund was recorded.')}>Cancel booking</button>}
              {canRaiseDispute && <form className="rental-action-form rental-dispute-form" onSubmit={handleDispute}><label className="form-field"><span>Raise a dispute</span><textarea required minLength={5} value={disputeReason} onChange={(event) => setDisputeReason(event.target.value)} placeholder="Describe the issue with this rental" /></label><button className="button button-light" type="submit">Raise dispute &amp; hold settlement</button></form>}
              {feedback && <p className="rental-action-feedback" role="status">{feedback}</p>}
              <p className="rental-form-hint">All actions, OTPs, refunds, and settlements are simulated and stored locally. This frontend demo is not real escrow or payment protection.</p>
            </section>

            <section className="rental-flow-card">
              <div className="rental-card-heading"><div><span>03</span><div><h2>Status timeline</h2><p>Persistent demonstration history for this booking.</p></div></div></div>
              <ol className="rental-timeline">
                {booking.timeline.map((event) => <li key={event.id}><span className="rental-timeline-dot" /><div><strong>{bookingStatusLabels[event.status as keyof typeof bookingStatusLabels] ?? event.status.replace(/_/g, ' ')}</strong><p>{event.message}</p><small>{new Date(event.createdAt).toLocaleString('en-IN')} · {event.actorRole}</small></div></li>)}
              </ol>
            </section>

            <section className="rental-flow-card">
              <div className="rental-card-heading"><div><span>04</span><div><h2>Transaction details</h2><p>Simulated payment and lifecycle settlement records.</p></div></div></div>
              {bookingTransactions.length ? <div className="rental-transaction-list">{bookingTransactions.map((transaction) => <div key={transaction.id}><div><strong>{transaction.type === 'payment' ? 'Simulated payment' : transaction.type === 'refund' ? `Simulated ${transaction.refundType ?? ''} refund` : 'Simulated lender settlement'}</strong><small>{transaction.id} · {new Date(transaction.createdAt).toLocaleString('en-IN')}</small></div><strong>{formatRupees(transaction.amount)}</strong></div>)}</div> : <p className="rental-form-hint">No simulated payment transaction has been recorded yet.</p>}
            </section>
          </div>

          <aside className="rental-flow-aside"><section className="rental-flow-card rental-summary-card"><h2>Lifecycle status</h2><p>{bookingStatusLabels[booking.status]}</p><div><span>Payment</span><strong>{paymentStatusLabels[booking.paymentStatus]}</strong></div><div><span>Renter</span><strong>{booking.studentName}</strong></div><div><span>Lender</span><strong>{booking.lenderName}</strong></div><div><span>Rental</span><strong>{booking.durationLabel} · {formatBookingDate(booking.startAt, booking.plan)}</strong></div><div><span>Pickup</span><strong>{booking.pickupLocation}</strong></div><div className="rental-summary-total"><span>Deposit · separate</span><strong>{formatRupees(booking.deposit)}</strong></div></section></aside>
        </div>
      </div>
    </main>
  )
}

export default RentalDetailPage
