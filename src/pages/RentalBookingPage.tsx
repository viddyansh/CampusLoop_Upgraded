import { useMemo, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  Camera,
  Check,
  Clock3,
  MapPin,
  ShieldCheck,
} from 'lucide-react'
import { formatRupees, getRentalPrices, type RentalPlan } from '../data/products'
import { bookingOverlaps, isBookingBlocking, useBookingStore } from '../store/bookings'
import { usePlatformSettings } from '../store/platformSettings'
import { useProductStore } from '../store/products'
import { useStudentSession } from '../store/studentSession'
import {
  formatBookingDate,
  getDepositAmount,
  getRentalDuration,
  getRentalDurationLabel,
  normalizeDateTime,
  toLocalDateString,
  toLocalDateTimeString,
} from '../utils/booking'

type BookingRouteState = {
  startAt?: unknown
  endAt?: unknown
  pickupLocation?: unknown
}

const pickupLocations = [
  'UPES Central Library Plaza (Bidholi)',
  'Food Court Hub 2',
  'Kandoli Shuttle Bay',
]

function dateOffset(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return toLocalDateString(date)
}

function localDateTime(date: string, hour: number): string {
  return `${date}T${String(hour).padStart(2, '0')}:00`
}

function isWithinAvailability(product: { availabilityStart?: string; availabilityEnd?: string }, startAt: string, endAt: string): boolean {
  const startDate = startAt.slice(0, 10)
  const endDate = endAt.slice(0, 10)
  return (!product.availabilityStart || startDate >= product.availabilityStart) &&
    (!product.availabilityEnd || startDate <= product.availabilityEnd && endDate <= product.availabilityEnd)
}

function RentalBookingPage() {
  const { productId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const student = useStudentSession((state) => state.student)
  const products = useProductStore((state) => state.products)
  const bookings = useBookingStore((state) => state.bookings)
  const createBooking = useBookingStore((state) => state.createBooking)
  const commissionPercent = usePlatformSettings((state) => state.commissionPercent)
  const product = products.find((item) => item.id === productId)
  const routeState = typeof location.state === 'object' && location.state !== null
    ? location.state as BookingRouteState
    : {}
  const defaultStartDate = product?.availabilityStart && product.availabilityStart > dateOffset(1)
    ? product.availabilityStart
    : dateOffset(1)
  const defaultEndDate = product?.availabilityEnd && product.availabilityEnd < dateOffset(3)
    ? product.availabilityEnd
    : dateOffset(3)
  const initialStart = normalizeDateTime(routeState.startAt) ?? localDateTime(defaultStartDate, 10)
  const initialEnd = normalizeDateTime(routeState.endAt) ?? localDateTime(defaultEndDate, 10)
  const [plan, setPlan] = useState<RentalPlan>('daily')
  const [startAt, setStartAt] = useState(initialStart)
  const [endAt, setEndAt] = useState(initialEnd)
  const [pickupLocation, setPickupLocation] = useState(
    typeof routeState.pickupLocation === 'string' && routeState.pickupLocation.trim()
      ? routeState.pickupLocation
      : product?.location ?? pickupLocations[0],
  )
  const [requestKey, setRequestKey] = useState(() => crypto.randomUUID())
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  const prices: Partial<Record<RentalPlan, number>> = product ? getRentalPrices(product) : {}
  const availablePlans = (['hourly', 'daily', 'weekly'] as const)
    .filter((rentalPlan) => prices[rentalPlan] !== undefined)
  const rate = prices[plan] ?? 0
  const duration = useMemo(() => getRentalDuration(startAt, endAt, plan), [endAt, plan, startAt])
  const rentalCharge = Math.round(rate * duration)
  const deposit = product ? getDepositAmount(product.deposit) : 0
  const commissionAmount = Math.round(rentalCharge * commissionPercent / 100)
  const lenderEarnings = rentalCharge - commissionAmount
  const totalPayable = rentalCharge + deposit
  const studentEmail = student?.email.toLowerCase()
  const ownListing = Boolean(studentEmail && product?.createdBy?.toLowerCase() === studentEmail)
  const productAvailable = Boolean(product?.status.trim().toLowerCase().startsWith('available'))
  const availabilityValid = Boolean(
    product &&
    productAvailable &&
    isWithinAvailability(product, startAt, endAt) &&
    new Date(startAt).getTime() >= Date.now(),
  )
  const validInterval = duration > 0
  const overlappingBooking = Boolean(product && bookings.some((booking) =>
    booking.productId === product.id &&
    isBookingBlocking(booking) &&
    bookingOverlaps(booking, startAt, endAt),
  ))
  const resumableBooking = bookings.find((booking) =>
    booking.productId === product?.id &&
    booking.studentEmail.toLowerCase() === studentEmail &&
    booking.status === 'pending_payment' &&
    new Date(booking.reservationExpiresAt).getTime() > Date.now() &&
    booking.startAt === startAt &&
    booking.endAt === endAt &&
    booking.plan === plan,
  )
  const existingOwnReservation = bookings.find((booking) =>
    booking.productId === product?.id &&
    booking.studentEmail.toLowerCase() === studentEmail &&
    booking.status === 'pending_payment' &&
    new Date(booking.reservationExpiresAt).getTime() > Date.now() &&
    bookingOverlaps(booking, startAt, endAt),
  )
  const bookingToResume = resumableBooking ?? existingOwnReservation
  const datesAreDateOnly = plan !== 'hourly'
  const startDate = startAt.slice(0, 10)
  const endDate = endAt.slice(0, 10)
  const minStartDate = product?.availabilityStart && product.availabilityStart > dateOffset(0)
    ? product.availabilityStart
    : dateOffset(0)
  const maxDateTime = product?.availabilityEnd ? `${product.availabilityEnd}T23:59` : undefined

  if (!student) return <Navigate to="/login" replace state={{ from: location }} />
  if (!product) {
    return (
      <main className="rental-flow-page">
        <section className="rental-flow-card rental-flow-empty">
          <Camera size={35} />
          <h1>Listing unavailable</h1>
          <p>This listing may have been removed from the marketplace or is no longer available.</p>
          <Link className="button button-dark" to="/explore">Back to Explore</Link>
        </section>
      </main>
    )
  }

  const selectPlan = (nextPlan: RentalPlan) => {
    if (nextPlan === plan) return
    if (nextPlan === 'hourly') {
      const start = new Date(startAt)
      if (!Number.isFinite(start.getTime())) return
      setStartAt(toLocalDateTimeString(start))
      setEndAt(toLocalDateTimeString(new Date(start.getTime() + 2 * 60 * 60 * 1000)))
    } else {
      const startDateValue = startAt.slice(0, 10)
      const normalizedStart = localDateTime(startDateValue, 10)
      const end = new Date(`${startDateValue}T10:00`)
      end.setDate(end.getDate() + (nextPlan === 'weekly' ? 7 : 2))
      setStartAt(normalizedStart)
      setEndAt(toLocalDateTimeString(end))
    }
    setPlan(nextPlan)
    setError('')
  }

  const handleStartChange = (value: string) => {
    const nextStart = datesAreDateOnly ? localDateTime(value, 10) : value
    setStartAt(nextStart)
    if (new Date(endAt).getTime() <= new Date(nextStart).getTime()) {
      if (datesAreDateOnly) {
        const nextEnd = new Date(`${value}T10:00`)
        nextEnd.setDate(nextEnd.getDate() + 1)
        setEndAt(toLocalDateTimeString(nextEnd))
      } else {
        setEndAt(toLocalDateTimeString(new Date(new Date(nextStart).getTime() + 60 * 60 * 1000)))
      }
    }
    setError('')
  }

  const handleEndChange = (value: string) => {
    setEndAt(datesAreDateOnly ? localDateTime(value, 10) : value)
    setError('')
  }

  const handleContinue = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return
    setError('')

    if (ownListing) {
      setError('You cannot rent your own listing.')
      return
    }
    if (!availablePlans.length || !rate) {
      setError('This listing does not have a rental price for the selected plan.')
      return
    }
    if (!validInterval) {
      setError(plan === 'hourly' ? 'Choose an end time after the start time.' : 'Choose a return date after the pickup date.')
      return
    }
    if (!availabilityValid) {
      setError(productAvailable
        ? 'Those dates are outside this listing’s availability window or are in the past.'
        : 'This listing is not currently available for booking.')
      return
    }
    if (overlappingBooking && !resumableBooking) {
      setError('This item is already reserved for those dates. Choose a different rental window.')
      return
    }
    if (resumableBooking) {
      navigate(`/checkout/${resumableBooking.id}`)
      return
    }

    setIsSubmitting(true)
    const rentalDurationLabel = getRentalDurationLabel(duration, plan)
    const result = createBooking({
      requestKey,
      productId: product.id,
      productName: product.name,
      productImage: product.image,
      studentEmail: student.email,
      studentName: student.fullName,
      lenderEmail: product.createdBy ?? '',
      lenderName: product.owner,
      plan,
      duration,
      durationLabel: rentalDurationLabel,
      startAt,
      endAt,
      pickupLocation,
      rate,
      rentalCharge,
      deposit,
      totalPayable,
      commissionPercent,
      commissionAmount,
      lenderEarnings,
    })
    setIsSubmitting(false)

    if (!result.ok) {
      if (result.reason === 'reservation_expired') setRequestKey(crypto.randomUUID())
      setError(result.reason === 'reservation_expired'
        ? 'This checkout reservation expired. Please submit again to start a new one.'
        : 'This item was just reserved for those dates. Choose another rental window.')
      return
    }
    navigate(`/checkout/${result.booking.id}`)
  }

  return (
    <main className="rental-flow-page">
      <div className="rental-flow-container">
        <Link className="rental-back-link" to={`/product/${product.id}`}><ArrowLeft size={16} /> Back to listing</Link>
        <header className="rental-flow-heading">
          <div><span className="rental-flow-eyebrow"><BadgeCheck size={14} /> UPES Dehradun · Demo booking</span><h1>Choose your rental</h1><p>Select a plan and dates. This demonstration reserves the item locally for checkout.</p></div>
          <span className="demo-checkout-pill"><ShieldCheck size={15} /> Simulated checkout</span>
        </header>

        <div className="rental-flow-layout">
          <form className="rental-flow-main" onSubmit={handleContinue}>
            <section className="rental-flow-card rental-item-card">
              <div className="rental-item-image"><Camera size={24} /><img src={product.image} alt={product.name} onError={(event) => event.currentTarget.classList.add('is-broken')} /></div>
              <div><span className="sample-pill">Marketplace listing</span><h2>{product.name}</h2><p>{product.description}</p><small><MapPin size={13} /> {product.location}</small></div>
            </section>

            <section className="rental-flow-card">
              <div className="rental-card-heading"><div><span>01</span><div><h2>Rental plan</h2><p>Only plans priced by this listing are available.</p></div></div></div>
              <div className="rental-plan-options">
                {availablePlans.map((rentalPlan) => (
                  <button className={`rental-plan-option${plan === rentalPlan ? ' selected' : ''}`} key={rentalPlan} type="button" onClick={() => selectPlan(rentalPlan)}>
                    <span>{rentalPlan === 'hourly' ? <Clock3 size={17} /> : <CalendarDays size={17} />}{rentalPlan[0].toUpperCase() + rentalPlan.slice(1)}</span>
                    <strong>{formatRupees(prices[rentalPlan] ?? 0)} <small>/ {rentalPlan === 'hourly' ? 'hour' : rentalPlan === 'weekly' ? 'week' : 'day'}</small></strong>
                  </button>
                ))}
              </div>
              {!availablePlans.length && <p className="rental-form-error" role="status">This listing has no rental price configured.</p>}
            </section>

            <section className="rental-flow-card">
              <div className="rental-card-heading"><div><span>02</span><div><h2>Dates &amp; pickup</h2><p>Choose the rental window and a UPES campus handover point.</p></div></div></div>
              <div className="rental-input-grid">
                <label className="form-field"><span>{plan === 'hourly' ? 'Start date and time' : 'Pickup date'}</span><input required type={datesAreDateOnly ? 'date' : 'datetime-local'} value={datesAreDateOnly ? startDate : startAt} min={datesAreDateOnly ? minStartDate : `${minStartDate}T00:00`} max={datesAreDateOnly ? product.availabilityEnd : maxDateTime} onChange={(event) => handleStartChange(event.target.value)} /></label>
                <label className="form-field"><span>{plan === 'hourly' ? 'End date and time' : 'Return date'}</span><input required type={datesAreDateOnly ? 'date' : 'datetime-local'} value={datesAreDateOnly ? endDate : endAt} min={datesAreDateOnly ? toLocalDateString(new Date(new Date(`${startDate}T00:00`).getTime() + 24 * 60 * 60 * 1000)) : startAt} max={datesAreDateOnly ? product.availabilityEnd : maxDateTime} onChange={(event) => handleEndChange(event.target.value)} /></label>
                <label className="form-field rental-pickup-field"><span>Campus pickup location</span><select value={pickupLocation} onChange={(event) => setPickupLocation(event.target.value)}>{Array.from(new Set([product.location, ...pickupLocations])).map((spot) => <option key={spot} value={spot}>{spot}</option>)}</select></label>
              </div>
              <div className="rental-duration-note"><Clock3 size={15} /> Duration: <strong>{validInterval ? getRentalDurationLabel(duration, plan) : 'Select a valid return time'}</strong></div>
              {plan === 'hourly' && validInterval && <p className="rental-form-hint">Hourly rentals are charged in whole hours, rounded up.</p>}
              {!validInterval && <p className="rental-form-hint">The return time must be after the pickup time. Daily and weekly rentals must cover at least one full day.</p>}
              {!availabilityValid && <p className="rental-form-error" role="status">{productAvailable ? 'Choose a future rental period within this listing’s availability window.' : 'This listing is not currently available for booking.'}</p>}
              {overlappingBooking && !resumableBooking && <p className="rental-form-error" role="status">This item is reserved during part of the selected rental window. Choose other dates.</p>}
              {product.availabilityStart || product.availabilityEnd ? <p className="rental-availability-note">Listing availability: {product.availabilityStart ?? 'No start date'}{product.availabilityEnd ? ` through ${product.availabilityEnd}` : ''}.</p> : null}
            </section>

            <section className="rental-flow-card rental-price-card">
              <div className="rental-card-heading"><div><span>03</span><div><h2>Price preview</h2><p>Refundable deposits are separate and do not count as platform revenue.</p></div></div></div>
              <div className="rental-price-rows">
                <div><span>Rental charge · {duration || 0} × {formatRupees(rate)} / {plan === 'hourly' ? 'hour' : plan === 'weekly' ? 'week' : 'day'}</span><strong>{formatRupees(rentalCharge)}</strong></div>
                <div><span>Refundable security deposit <small>Not platform revenue</small></span><strong>{formatRupees(deposit)}</strong></div>
                <div className="rental-total-row"><span>Total payable in this simulation</span><strong>{formatRupees(totalPayable)}</strong></div>
              </div>
              <div className="rental-commission-note"><strong>{commissionPercent}% demonstration commission: {formatRupees(commissionAmount)}</strong><span>Deducted once from rental charges. Lender earnings: {formatRupees(lenderEarnings)}. No commission is added to your total.</span></div>
            </section>

            {error && <p className="rental-form-error" role="alert">{error}</p>}
            <button className="button button-dark rental-continue-button" type="submit" disabled={isSubmitting || !validInterval || !rate || !availablePlans.length || !availabilityValid || overlappingBooking && !resumableBooking || ownListing}>
              {isSubmitting ? 'Preparing checkout…' : <>Continue to demo checkout <Check size={17} /></>}
            </button>
            {bookingToResume && <button className="rental-resume-button" type="button" onClick={() => navigate(`/checkout/${bookingToResume.id}`)}>Resume your existing checkout</button>}
            {ownListing && <p className="rental-form-error" role="alert">You cannot rent your own listing.</p>}
          </form>

          <aside className="rental-flow-aside">
            <div className="rental-flow-card rental-summary-card">
              <h2>Booking summary</h2>
              <p>{product.name}</p>
              <div><span>Rental period</span><strong>{formatBookingDate(startAt, plan)} – {formatBookingDate(endAt, plan)}</strong></div>
              <div><span>Plan &amp; duration</span><strong>{getRentalDurationLabel(duration || 0, plan)}</strong></div>
              <div><span>Pickup</span><strong>{pickupLocation}</strong></div>
              <div className="rental-summary-total"><span>Total payable</span><strong>{formatRupees(totalPayable)}</strong></div>
              <p className="rental-demo-reminder">All listings, prices, reservations and future payments are demonstrations. No real payment or escrow service is connected.</p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  )
}

export default RentalBookingPage
