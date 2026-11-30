import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowRight, BadgeCheck, Check, CircleDollarSign, Copy, MapPin, ReceiptText, ShieldCheck } from 'lucide-react'
import { formatRupees } from '../data/products'
import { useBookingStore } from '../store/bookings'
import { useProductStore } from '../store/products'
import { useStudentSession } from '../store/studentSession'
import { formatBookingDate } from '../utils/booking'

const paymentLabels = {
  upi: 'UPI · simulated',
  debit_card: 'Debit card · simulated',
  credit_card: 'Credit card · simulated',
}

function BookingSuccessPage() {
  const { bookingId } = useParams()
  const student = useStudentSession((state) => state.student)
  const bookings = useBookingStore((state) => state.bookings)
  const transactions = useBookingStore((state) => state.transactions)
  const products = useProductStore((state) => state.products)
  const booking = bookings.find((item) => item.id === bookingId)
  const transaction = transactions.find((item) => item.bookingId === bookingId && item.type === 'payment')
  const product = products.find((item) => item.id === booking?.productId)

  if (!student || !booking || booking.studentEmail.toLowerCase() !== student.email.toLowerCase()) {
    return <Navigate to="/my-bookings" replace />
  }
  if (booking.status !== 'pending_approval' && booking.status !== 'pending_payment') {
    return <Navigate to={`/rental/${booking.id}`} replace />
  }
  if (['pending_payment', 'expired'].includes(booking.status) || !transaction) {
    return <Navigate to={`/checkout/${booking.id}`} replace />
  }

  return (
    <main className="rental-flow-page">
      <div className="rental-flow-container">
        <section className="booking-success-card">
          <div className="booking-success-icon"><Check size={30} /></div>
          <span className="rental-flow-eyebrow"><BadgeCheck size={14} /> UPES Dehradun · Demo booking</span>
          <h1>Request sent to the lender</h1>
          <p>Your simulated payment was successful. The rental request is awaiting lender approval; no real payment was processed.</p>
          <span className="simulated-status-pill"><ShieldCheck size={14} /> Simulated payment · {transaction.paymentMethod ? paymentLabels[transaction.paymentMethod] : 'payment method unavailable'}</span>

          <div className="booking-confirmation-details">
            <div className="booking-confirmation-item">
              <span className="booking-confirmation-image"><img src={product?.image ?? booking.productImage} alt={product?.name ?? booking.productName} onError={(event) => event.currentTarget.classList.add('is-broken')} /></span>
              <div><small>Rental item</small><strong>{product?.name ?? booking.productName}</strong><span>{booking.durationLabel} · {formatBookingDate(booking.startAt, booking.plan)} – {formatBookingDate(booking.endAt, booking.plan)}</span></div>
            </div>
            <div className="booking-confirmation-row"><span><MapPin size={15} /> Campus pickup</span><strong>{booking.pickupLocation}</strong></div>
            <div className="booking-confirmation-row"><span><ReceiptText size={15} /> Demo transaction ID</span><strong className="confirmation-code">{transaction.id}</strong></div>
            <div className="booking-confirmation-row"><span><CircleDollarSign size={15} /> Simulated amount paid</span><strong>{formatRupees(transaction.amount)}</strong></div>
            <div className="booking-confirmation-row"><span>Refundable deposit · excluded from revenue</span><strong>{formatRupees(booking.deposit)}</strong></div>
            <div className="booking-confirmation-row"><span>Platform commission · deducted from rental amount</span><strong>{formatRupees(booking.commissionAmount)}</strong></div>
          </div>

          <div className="booking-success-actions">
            <Link className="button button-dark" to="/my-bookings">View my bookings <ArrowRight size={16} /></Link>
            <Link className="button button-light" to={`/product/${booking.productId}`}>Back to listing</Link>
          </div>
          <p className="booking-success-footnote"><Copy size={14} /> This local demonstration record is saved in this browser and remains subject to demo data being cleared.</p>
        </section>
      </div>
    </main>
  )
}

export default BookingSuccessPage
