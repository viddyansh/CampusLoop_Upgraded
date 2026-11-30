import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  Camera,
  Check,
  ChevronRight,
  Heart,
  Info,
  MapPin,
  MessageCircle,
  PackageCheck,
  ShieldCheck,
  Star,
} from 'lucide-react'
import { formatRupees, lenderEarnings, productCommission } from '../data/products'
import { usePlatformSettings } from '../store/platformSettings'
import { useProductStore } from '../store/products'
import { useMessageStore } from '../store/messages'
import { useStudentSession } from '../store/studentSession'
import { useWishlistStore } from '../store/wishlist'
import { createConversationContext } from '../utils/messaging'

const galleryPhotos = [
  'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1502920917128-1aa500764cbd?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=1200&q=80',
]

function toInputDate(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function dateOffset(days: number) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return toInputDate(date)
}

function dateAfter(value: string, days: number) {
  const date = new Date(`${value}T00:00:00`)
  date.setDate(date.getDate() + days)
  return toInputDate(date)
}

function depositValue(deposit: string) {
  return Number(deposit.replace(/[^\d]/g, ''))
}

function GalleryPhoto({ src, alt, className = '' }: { src: string; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false)
  return (
    <div className={`detail-photo ${className}${failed ? ' photo-failed' : ''}`}>
      {failed ? <span className="detail-photo-fallback"><Camera size={35} /></span> : <img src={src} alt={alt} onError={() => setFailed(true)} />}
    </div>
  )
}

export default function ProductDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const products = useProductStore((state) => state.products)
  const commissionPercent = usePlatformSettings((state) => state.commissionPercent)
  const product = products.find((item) => item.id === id)
  const student = useStudentSession((state) => state.student)
  const openConversation = useMessageStore((state) => state.openConversation)
  const productIds = useWishlistStore((state) => state.productIds)
  const toggleWishlist = useWishlistStore((state) => state.toggle)
  const [today] = useState(() => dateOffset(0))
  const [tomorrow] = useState(() => dateOffset(1))
  const minimumPickupDate = product?.availabilityStart && product.availabilityStart > today ? product.availabilityStart : today
  const defaultPickupDate = product?.availabilityStart && product.availabilityStart > tomorrow ? product.availabilityStart : tomorrow
  const suggestedReturnDate = dateAfter(defaultPickupDate, 3)
  const defaultReturnDate = product?.availabilityEnd && product.availabilityEnd < suggestedReturnDate
    ? product.availabilityEnd
    : suggestedReturnDate
  const [photo, setPhoto] = useState(0)
  const [pickupDate, setPickupDate] = useState(() => defaultPickupDate)
  const [returnDate, setReturnDate] = useState(() => defaultReturnDate)
  const [pickupSpot, setPickupSpot] = useState('UPES Central Library Plaza (Bidholi)')
  const [toast, setToast] = useState('')
  const [descriptionTab, setDescriptionTab] = useState<'story' | 'safety'>('story')

  const rentalDays = useMemo(() => {
    if (!pickupDate || !returnDate) return 1
    const difference = (new Date(`${returnDate}T00:00:00`).getTime() - new Date(`${pickupDate}T00:00:00`).getTime()) / 86_400_000
    return Math.max(1, Math.ceil(difference))
  }, [pickupDate, returnDate])

  if (!product) {
    return (
      <main className="product-not-found">
        <PackageCheck size={42} />
        <h1>Listing not found</h1>
        <p>This sample listing may have been removed.</p>
        <Link className="button button-dark" to="/explore"><ArrowLeft size={16} /> Back to marketplace</Link>
      </main>
    )
  }

  const subtotal = product.dailyPrice * rentalDays
  const commission = productCommission(subtotal, commissionPercent)
  const lenderNet = lenderEarnings(subtotal, commissionPercent)
  const deposit = depositValue(product.deposit)
  const totalDue = subtotal + deposit
  const saved = productIds.includes(product.id)
  const mainPhoto = photo === 0 ? product.image : galleryPhotos[photo - 1]

  const showToast = (message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 3500)
  }

  const submitBooking = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    navigate(`/booking/${product.id}`, {
      state: {
        startAt: `${pickupDate}T10:00`,
        endAt: `${returnDate}T10:00`,
        pickupLocation: pickupSpot,
      },
    })
  }

  const contactLender = () => {
    if (!student) {
      navigate(`/messages?productId=${encodeURIComponent(product.id)}`)
      return
    }
    const result = openConversation(createConversationContext(student, product))
    if (result.ok) {
      navigate(`/messages/${result.conversation.id}`)
    } else {
      showToast(result.reason === 'self_message'
        ? 'You cannot message yourself about your own listing.'
        : 'Could not open this demonstration conversation.')
    }
  }

  return (
    <main className="product-details-page">
      <div className="container">
        <div className="detail-breadcrumb">
          <div><Link to="/">Home</Link><ChevronRight size={14} /><Link to="/explore">Explore</Link><ChevronRight size={14} /><span>{product.name}</span></div>
          <div className="detail-actions">
            <button type="button" onClick={() => {
              if (navigator.share) void navigator.share({ title: product.name, url: window.location.href })
              else showToast('Copy this page URL to share this sample listing.')
            }}>Share</button>
            <button type="button" className={saved ? 'saved' : ''} onClick={() => toggleWishlist(product.id)}><Heart size={15} fill={saved ? 'currentColor' : 'none'} />{saved ? 'Saved' : 'Save'}</button>
          </div>
        </div>

        <div className="detail-layout">
          <div className="detail-main-column">
            <section className="detail-gallery">
              <div className="detail-main-photo">
                <GalleryPhoto src={mainPhoto} alt={`${product.name} sample listing`} />
                <div className="detail-photo-labels"><span><BadgeCheck size={14} /> Sample Campus Listing</span><span><Star size={13} fill="currentColor" /> Sample rating {product.rating}</span></div>
                <span className="photo-count">Sample photo {photo + 1} of 4</span>
              </div>
              <div className="detail-thumbnails">
                {[product.image, ...galleryPhotos].map((src, index) => (
                  <button type="button" key={src} className={photo === index ? 'selected' : ''} onClick={() => setPhoto(index)} aria-label={`Show sample listing photo ${index + 1}`}>
                    <GalleryPhoto src={src} alt="" />
                  </button>
                ))}
              </div>
            </section>

            <section className="detail-summary detail-panel">
              <div className="detail-tags"><span><BadgeCheck size={13} /> UPES demo listing</span><span><MapPin size={13} /> {product.location}</span></div>
              <h1>{product.name}</h1>
              <p>{product.description} This sample listing is part of the CampusLoop demonstration marketplace.</p>
              <div className="detail-spec-strip">
                <div><small>Category</small><strong>{product.categoryLabel ?? (product.category === 'tech' ? 'Campus essentials' : product.category)}</strong><small>Sample listing</small></div>
                <div><small>Daily rate</small><strong>{product.rate}</strong><small>Demo price</small></div>
                <div><small>Peer rating</small><strong>{product.rating} / 5</strong><small>Sample data</small></div>
                <div><small>Sample rentals</small><strong>{product.reviews}</strong><small>Demonstration count</small></div>
              </div>
            </section>

            <section className="detail-panel specifications-panel">
              <div className="detail-section-heading"><h2>Item Specifications &amp; Inclusions</h2><span>Sample details</span></div>
              <div className="spec-grid">
                <article><h3><Check size={16} /> Listing condition</h3><p>{product.condition ? `${product.condition} · demo listing condition; confirm directly with the lender.` : 'Condition information is illustrative and should be confirmed directly with the lender before any real-world rental.'}</p></article>
                <article><h3><PackageCheck size={16} /> Included with listing</h3><ul><li>{product.description}</li><li>Pickup coordinated at a UPES campus location</li><li>Sample listing details; item contents may vary</li></ul></article>
                <article><h3><Star size={16} /> Suggested for</h3><p>Short campus projects, student events, weekend activities, and other temporary needs.</p></article>
                <article><h3><Info size={16} /> Demo information</h3><p>{product.availabilityStart ? `Listed availability: ${product.availabilityStart}${product.availabilityEnd ? ` to ${product.availabilityEnd}` : ''}. ` : ''}Product reviews and lender details are sample content only.</p></article>
                {product.rentalRules?.length ? <article><h3><ShieldCheck size={16} /> Rental expectations</h3><ul>{product.rentalRules.map((rule) => <li key={rule}>{rule}</li>)}</ul></article> : null}
              </div>
            </section>

            <section className="detail-panel detail-story-panel">
              <div className="story-tabs">
                <button type="button" className={descriptionTab === 'story' ? 'active' : ''} onClick={() => setDescriptionTab('story')}>Listing notes</button>
                <button type="button" className={descriptionTab === 'safety' ? 'active' : ''} onClick={() => setDescriptionTab('safety')}>Deposit &amp; commission</button>
              </div>
              {descriptionTab === 'story' ? (
                <p>This demonstration listing represents gear shared between students at UPES Dehradun. Confirm condition, included accessories, availability, and handover details with the owner before arranging a rental.</p>
              ) : (
                <div className="deposit-policy-note"><ShieldCheck size={18} /><p>A refundable deposit of {product.deposit} is shown separately from the rental. It is not platform revenue. The demonstration platform commission is {commissionPercent}% of the rental subtotal and is deducted from lender earnings.</p></div>
              )}
            </section>

            <section className="detail-panel pickup-panel">
              <div className="detail-section-heading"><div><h2>Campus Pickup &amp; Exchange Spots</h2><p>Sample handover points at UPES Dehradun.</p></div><MapPin size={22} /></div>
              <div className="pickup-spots">
                <article><small>Primary location · Sample</small><h3>Central Library Plaza</h3><p>Bidholi campus meeting point shown for the demonstration. Confirm availability with the lender.</p></article>
                <article><small>Alternative location · Sample</small><h3>Food Court Hub 2</h3><p>Illustrative campus pickup location for this demo listing.</p></article>
              </div>
            </section>

            <section className="detail-panel lender-panel">
              <div className="lender-heading"><span>Sample student lender</span><span><BadgeCheck size={14} /> Demo profile</span></div>
              <div className="lender-profile">
                <span className="lender-initials">RM</span>
                <div><h3>Rohan Mehra</h3><p>UPES student profile · Sample details</p><small>Peer rating {product.rating} · {product.reviews} sample rentals</small></div>
              </div>
              <p className="lender-disclaimer">Profile and activity metrics are illustrative prototype data, not verified account information.</p>
            </section>
          </div>

          <aside className="booking-sidebar">
            <section className="booking-panel">
              <div className="booking-price-head"><div><strong>{product.rate}</strong><span>/ day</span></div><span className="demo-price-badge">Sample price</span></div>
              <p className="booking-sample-note">Sample listing price for demonstration only.</p>
              <form onSubmit={submitBooking}>
                <div className="rental-date-box">
                  <div className="rental-date-heading"><strong>Rental Duration</strong><span>{rentalDays} {rentalDays === 1 ? 'day' : 'days'}</span></div>
                  <label><span><CalendarDays size={14} /> Pickup date</span><input type="date" required value={pickupDate} onChange={(event) => setPickupDate(event.target.value)} min={minimumPickupDate} max={product.availabilityEnd} /></label>
                  <label><span><CalendarDays size={14} /> Return date</span><input type="date" required value={returnDate} onChange={(event) => setReturnDate(event.target.value)} min={pickupDate || minimumPickupDate} max={product.availabilityEnd} /></label>
                  <label className="pickup-select-label"><span><MapPin size={14} /> Campus pickup spot</span>
                    <select value={pickupSpot} onChange={(event) => setPickupSpot(event.target.value)}>
                      <option>UPES Central Library Plaza (Bidholi)</option>
                      <option>Food Court Hub 2</option>
                      <option>Kandoli Shuttle Bay</option>
                    </select>
                  </label>
                </div>
                <div className="price-breakdown">
                  <div><span>Rental charge ({rentalDays} × {product.rate})</span><strong>{formatRupees(subtotal)}</strong></div>
                  <div><span>Refundable security deposit <small>Not platform revenue</small></span><strong>{formatRupees(deposit)}</strong></div>
                  <div className="price-total"><span>Total due in this demo</span><strong>{formatRupees(totalDue)}</strong></div>
                </div>
                <div className="commission-breakdown">
                  <strong>Sample {commissionPercent}% platform commission</strong>
                  <span>{formatRupees(commission)} from rental charge · deducted from lender payout</span>
                  <span>Sample lender earnings: {formatRupees(lenderNet)}</span>
                </div>
                <button className="button button-dark booking-submit" type="submit">
                  <>Rent Now <ChevronRight size={17} /></>
                </button>
                <p className="no-payment-note">Next, choose hourly, daily, or weekly pricing and confirm your dates. Payment is simulated.</p>
              </form>
              <button className="contact-lender-button" type="button" onClick={contactLender}>
                <MessageCircle size={16} /> Message sample lender
              </button>
              <div className="booking-trust-row"><span><ShieldCheck size={15} /> Deposit kept separate</span><span><BadgeCheck size={15} /> Demo profile</span></div>
              <p className="booking-location"><MapPin size={14} /> Pickup: {pickupSpot}</p>
            </section>
          </aside>
        </div>
      </div>
      {toast && <div className="toast-message" role="status"><Check size={18} />{toast}</div>}
    </main>
  )
}
