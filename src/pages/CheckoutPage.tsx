import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  BadgeCheck,
  Banknote,
  CalendarDays,
  Check,
  CircleAlert,
  Clock3,
  CreditCard,
  MapPin,
  ShieldCheck,
  Smartphone,
} from 'lucide-react'
import { formatRupees } from '../data/products'
import { useBookingStore, type PaymentMethod } from '../store/bookings'
import { useProductStore } from '../store/products'
import { useStudentSession } from '../store/studentSession'
import { formatBookingDate } from '../utils/booking'

const paymentMethods: { value: PaymentMethod; title: string; detail: string; icon: typeof Smartphone }[] = [
  { value: 'upi', title: 'UPI', detail: 'Choose a UPI method for this simulation. No UPI ID or PIN is requested.', icon: Smartphone },
  { value: 'debit_card', title: 'Debit card', detail: 'Demonstration only. Do not enter card information.', icon: CreditCard },
  { value: 'credit_card', title: 'Credit card', detail: 'Demonstration only. Do not enter card information.', icon: Banknote },
]

function CheckoutPage() {
  const { bookingId } = useParams()
  const navigate = useNavigate()
  const student = useStudentSession((state) => state.student)
  const bookings = useBookingStore((state) => state.bookings)
  const completePayment = useBookingStore((state) => state.completePayment)
  const products = useProductStore((state) => state.products)
  const booking = bookings.find((item) => item.id === bookingId)
  const product = products.find((item) => item.id === booking?.productId)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi')
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (!student || !booking || booking.studentEmail.toLowerCase() !== student.email.toLowerCase()) {
    return <Navigate to="/my-bookings" replace />
  }
  if (booking.status !== 'pending_payment') {
    return <Navigate to={`/rental/${booking.id}`} replace />
  }

  const expired = booking.status === 'expired' || new Date(booking.reservationExpiresAt).getTime() <= Date.now()
  const productName = product?.name ?? booking.productName
  const productImage = product?.image ?? booking.productImage

  if (expired) {
    return (
      <main className="rental-flow-page">
        <section className="rental-flow-card checkout-expired-card">
          <Clock3 size={29} />
          <h1>Checkout reservation expired</h1>
          <p>For this demo, an unpaid reservation is held for 15 minutes. Choose dates again to continue.</p>
          <Link className="button button-dark" to={`/booking/${booking.productId}`}>Choose dates again</Link>
        </section>
      </main>
    )
  }

  const submitPayment = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!termsAccepted || isSubmitting || expired) return

    setIsSubmitting(true)
    setError('')
    const result = completePayment(booking.id, paymentMethod, student.email)
    setIsSubmitting(false)

    if (!result.ok) {
      setError(result.reason === 'reservation_expired'
        ? 'This checkout reservation expired. Return to the listing to select dates again.'
        : 'This reservation is no longer available. Please choose another rental window.')
      return
    }
    navigate(`/booking-success/${result.booking.id}`)
  }

  return (
    <main className="rental-flow-page">
      <div className="rental-flow-container">
        <Link className="rental-back-link" to={`/booking/${booking.productId}`}><ArrowLeft size={16} /> Back to booking details</Link>
        <header className="rental-flow-heading">
          <div><span className="rental-flow-eyebrow"><BadgeCheck size={14} /> UPES Dehradun · Simulated payment</span><h1>Review &amp; checkout</h1><p>Confirm the rental details, then run a local payment simulation. No payment is processed.</p></div>
          <span className="demo-checkout-pill"><ShieldCheck size={15} /> Demo checkout</span>
        </header>

        <div className="checkout-layout">
          <div className="checkout-main-column">
            <section className="rental-flow-card checkout-product-card">
              <div className="checkout-product-image"><Banknote size={24} /><img src={productImage} alt={productName} onError={(event) => event.currentTarget.classList.add('is-broken')} /></div>
              <div className="checkout-product-details"><span className="sample-pill">Marketplace listing</span><h2>{productName}</h2><p>{product?.description ?? 'Saved listing details for this demonstration booking.'}</p><small><BadgeCheck size={13} /> Lender: {product?.owner ?? booking.lenderName} · UPES Dehradun demo</small></div>
            </section>

            <section className="rental-flow-card checkout-trip-card">
              <div className="rental-card-heading"><div><span>01</span><div><h2>Rental details</h2><p>Review dates and campus pickup before confirming.</p></div></div></div>
              <div className="checkout-trip-grid">
                <div><CalendarDays size={17} /><span>Rental period</span><strong>{formatBookingDate(booking.startAt, booking.plan)} – {formatBookingDate(booking.endAt, booking.plan)}</strong></div>
                <div><BadgeCheck size={17} /><span>Plan &amp; duration</span><strong>{booking.durationLabel}</strong></div>
                <div><MapPin size={17} /><span>Campus pickup</span><strong>{booking.pickupLocation}</strong></div>
                <div><ShieldCheck size={17} /><span>Student account</span><strong>{student.fullName} · UPES demo verified</strong></div>
              </div>
            </section>

            <form className="checkout-form" onSubmit={submitPayment}>
              <section className="rental-flow-card">
                <div className="rental-card-heading"><div><span>02</span><div><h2>Payment method</h2><p>Select a demo option. No credentials or financial details are collected.</p></div></div></div>
                <div className="payment-method-list">
                  {paymentMethods.map(({ value, title, detail, icon: Icon }) => (
                    <label className={`payment-method-option${paymentMethod === value ? ' selected' : ''}`} key={value}>
                      <input type="radio" name="payment-method" value={value} checked={paymentMethod === value} onChange={() => setPaymentMethod(value)} />
                      <span className="payment-method-icon"><Icon size={19} /></span>
                      <span className="payment-method-copy"><strong>{title}</strong><small>{detail}</small></span>
                      <span className="payment-method-check"><Check size={13} /></span>
                    </label>
                  ))}
                </div>
                <div className="simulated-payment-notice"><CircleAlert size={16} /><span>Simulated payment only. Never enter card numbers, UPI PINs, passwords, or banking details here.</span></div>
              </section>

              <section className="checkout-terms-card">
                <label className="checkout-terms-label">
                  <input type="checkbox" checked={termsAccepted} onChange={(event) => setTermsAccepted(event.target.checked)} />
                  <span>I agree to the demonstration rental terms. I understand this creates a sample booking and simulated transaction only; CampusLoop is not processing a real payment or providing escrow.</span>
                </label>
              </section>

              {error && <p className="rental-form-error" role="alert">{error}</p>}
              <button className="button button-dark checkout-pay-button" type="submit" disabled={!termsAccepted || isSubmitting || expired}>
                {isSubmitting ? 'Simulating payment…' : <>Simulate Payment &amp; Confirm Booking · {formatRupees(booking.totalPayable)} <Check size={17} /></>}
              </button>
              <p className="checkout-demo-caption">The transaction ID is generated locally when you simulate success. It does not represent a bank or payment-provider transaction.</p>
            </form>
          </div>

          <aside className="checkout-summary-column">
            <section className="rental-flow-card checkout-summary-card">
              <div className="checkout-summary-heading"><h2>Order breakdown</h2><span>INR (₹)</span></div>
              <div className="checkout-price-rows">
                <div><span>Rental charge · {booking.durationLabel} × {formatRupees(booking.rate)} / {booking.plan === 'hourly' ? 'hour' : booking.plan === 'weekly' ? 'week' : 'day'}</span><strong>{formatRupees(booking.rentalCharge)}</strong></div>
                <div><span>Refundable security deposit <small>Separate from platform revenue</small></span><strong>{formatRupees(booking.deposit)}</strong></div>
                <div className="checkout-total-row"><span>Total payable in this simulation</span><strong>{formatRupees(booking.totalPayable)}</strong></div>
              </div>
              <div className="checkout-commission-note"><strong>Platform commission · {booking.commissionPercent}%</strong><span>{formatRupees(booking.commissionAmount)} is deducted once from rental charges, not added to your payable total.</span><span>Lender earnings: {formatRupees(booking.lenderEarnings)}</span></div>
              <p className="checkout-deposit-note"><ShieldCheck size={17} /> The {formatRupees(booking.deposit)} deposit is displayed separately and excluded from platform commission. Any real-world deposit terms would need to be agreed directly by the participants.</p>
            </section>
          </aside>
        </div>

      </div>
    </main>
  )
}

export default CheckoutPage
