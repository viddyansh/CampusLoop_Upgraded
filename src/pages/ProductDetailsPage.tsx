import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  Camera,
  Check,
  ChevronRight,
  Flag,
  Heart,
  Info,
  MapPin,
  MessageCircle,
  PackageCheck,
  ShieldCheck,
  Star,
} from 'lucide-react'
import DatabaseState from '../components/DatabaseState'
import { formatRupees, lenderEarnings, productCommission } from '../data/products'
import { usePlatformSettings } from '../store/platformSettings'
import { useProductStore } from '../store/products'
import { useMessageStore } from '../store/messages'
import { useStudentSession } from '../store/studentSession'
import { useWishlistStore } from '../store/wishlist'
import { createConversationContext } from '../utils/messaging'
import { supabase } from '../lib/supabase'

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
  const isLoading = useProductStore((state) => state.isLoading)
  const hasLoaded = useProductStore((state) => state.hasLoaded)
  const error = useProductStore((state) => state.error)
  const refresh = useProductStore((state) => state.refresh)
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
  const [pickupDate, setPickupDate] = useState(() => defaultPickupDate)
  const [returnDate, setReturnDate] = useState(() => defaultReturnDate)
  const [pickupSpot, setPickupSpot] = useState('')
  const [toast, setToast] = useState('')
  const [descriptionTab, setDescriptionTab] = useState<'story' | 'safety'>('story')
  const [reportOpen, setReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState('')
  const [reportSubmitting, setReportSubmitting] = useState(false)
  const [reportError, setReportError] = useState('')

  useEffect(() => {
    if (product && !pickupSpot) setPickupSpot(product.location)
  }, [product, pickupSpot])

  const rentalDays = useMemo(() => {
    if (!pickupDate || !returnDate) return 1
    const difference = (new Date(`${returnDate}T00:00:00`).getTime() - new Date(`${pickupDate}T00:00:00`).getTime()) / 86_400_000
    return Math.max(1, Math.ceil(difference))
  }, [pickupDate, returnDate])

  if (!product) {
    if (error) {
      return <main className="product-not-found"><DatabaseState error={error} onRetry={() => { void refresh().catch(() => undefined) }} /></main>
    }
    if (isLoading || !hasLoaded) {
      return <main className="product-not-found"><DatabaseState loading /></main>
    }
    return (
      <main className="product-not-found">
        <PackageCheck size={42} />
        <h1>Listing not found</h1>
        <p>This listing may have been removed or is no longer available.</p>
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
  const ownerInitials = product.owner.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()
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
        : 'Could not open this conversation.')
    }
  }

  const submitListingReport = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!student) {
      navigate('/login')
      return
    }
    if (product.ownerId === student.id) {
      setReportError('You cannot report your own listing.')
      return
    }
    if (!supabase) {
      setReportError('Supabase is not configured. Reporting is unavailable.')
      return
    }
    setReportSubmitting(true)
    setReportError('')
    try {
      const { error: submissionError } = await supabase.from('listing_reports').insert({
        listing_id: product.id,
        reported_by: student.id,
        reason: reportReason.trim(),
      })
      if (submissionError) throw submissionError
      setReportOpen(false)
      setReportReason('')
      showToast('Report submitted for administrator review.')
    } catch (failure) {
      setReportError(failure instanceof Error ? failure.message : 'Could not submit the listing report.')
    } finally {
      setReportSubmitting(false)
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
              else showToast('Copy this page URL to share this listing.')
            }}>Share</button>
            <button type="button" className={saved ? 'saved' : ''} onClick={() => {
              if (!student) {
                navigate('/login')
                return
              }
              void toggleWishlist(student.id, product.id).catch((failure: unknown) => showToast(failure instanceof Error ? failure.message : 'Could not update your wishlist.'))
            }}><Heart size={15} fill={saved ? 'currentColor' : 'none'} />{saved ? 'Saved' : 'Save'}</button>
            <button type="button" onClick={() => {
              if (!student) {
                navigate('/login')
                return
              }
              setReportOpen(true)
              setReportError('')
            }}><Flag size={14} /> Report</button>
          </div>
        </div>

        <div className="detail-layout">
          <div className="detail-main-column">
            <section className="detail-gallery">
              <div className="detail-main-photo">
                <GalleryPhoto src={product.image} alt={product.name} />
                <div className="detail-photo-labels"><span><BadgeCheck size={14} /> UPES Campus Listing</span><span><Star size={13} fill="currentColor" /> {product.rating === 'New' ? 'No reviews yet' : `${product.rating} / 5`}</span></div>
                <span className="photo-count">Listing photo</span>
              </div>
              <div className="detail-thumbnails">
                <div className="selected"><GalleryPhoto src={product.image} alt="" /></div>
              </div>
            </section>

            <section className="detail-summary detail-panel">
              <div className="detail-tags"><span><BadgeCheck size={13} /> {product.ownerVerified ? 'Verified student listing' : 'UPES student listing'}</span><span><MapPin size={13} /> {product.location}</span></div>
              <h1>{product.name}</h1>
              <p>{product.description}</p>
              <div className="detail-spec-strip">
                <div><small>Category</small><strong>{product.categoryLabel ?? product.category}</strong><small>Listing category</small></div>
                <div><small>Daily rate</small><strong>{product.rate}</strong><small>Set by lender</small></div>
                <div><small>Peer rating</small><strong>{product.rating === 'New' ? 'New' : `${product.rating} / 5`}</strong><small>{product.reviews} reviews</small></div>
                <div><small>Pickup area</small><strong>{product.location}</strong><small>UPES Dehradun</small></div>
              </div>
            </section>

            <section className="detail-panel specifications-panel">
              <div className="detail-section-heading"><h2>Item Specifications &amp; Inclusions</h2><span>Listing details</span></div>
              <div className="spec-grid">
                <article><h3><Check size={16} /> Listing condition</h3><p>{product.condition || 'Contact the lender to confirm the item condition.'}</p></article>
                <article><h3><PackageCheck size={16} /> Included with listing</h3><ul><li>{product.description}</li><li>Pickup coordinated at a UPES campus location</li></ul></article>
                <article><h3><Star size={16} /> Suggested for</h3><p>Short campus projects, student events, weekend activities, and other temporary needs.</p></article>
                <article><h3><Info size={16} /> Availability</h3><p>{product.availabilityStart ? `Available from ${product.availabilityStart}${product.availabilityEnd ? ` until ${product.availabilityEnd}` : ''}.` : product.status}</p></article>
                {product.rentalRules?.length ? <article><h3><ShieldCheck size={16} /> Rental expectations</h3><ul>{product.rentalRules.map((rule) => <li key={rule}>{rule}</li>)}</ul></article> : null}
              </div>
            </section>

            <section className="detail-panel detail-story-panel">
              <div className="story-tabs">
                <button type="button" className={descriptionTab === 'story' ? 'active' : ''} onClick={() => setDescriptionTab('story')}>Listing notes</button>
                <button type="button" className={descriptionTab === 'safety' ? 'active' : ''} onClick={() => setDescriptionTab('safety')}>Deposit &amp; commission</button>
              </div>
              {descriptionTab === 'story' ? (
                <p>Confirm condition, included accessories, availability, and handover details with the owner before arranging a rental.</p>
              ) : (
                <div className="deposit-policy-note"><ShieldCheck size={18} /><p>A refundable deposit of {product.deposit} is shown separately from the rental. It is not platform revenue. The platform commission is {commissionPercent}% of the rental subtotal and is deducted from lender earnings.</p></div>
              )}
            </section>

            <section className="detail-panel pickup-panel">
              <div className="detail-section-heading"><div><h2>Campus Pickup &amp; Exchange Spots</h2><p>Pickup location selected by the lender.</p></div><MapPin size={22} /></div>
              <div className="pickup-spots">
                <article><small>Pickup location</small><h3>{product.location}</h3><p>Confirm the handover time and meeting point with the lender.</p></article>
              </div>
            </section>

            <section className="detail-panel lender-panel">
              <div className="lender-heading"><span>Student lender</span><span>{product.ownerVerified && <><BadgeCheck size={14} /> Verified student</>}</span></div>
              <div className="lender-profile">
                {product.ownerAvatarUrl ? <img className="lender-avatar" src={product.ownerAvatarUrl} alt="" /> : <span className="lender-initials">{ownerInitials || 'UP'}</span>}
                <div><h3>{product.owner}</h3><p>UPES Dehradun student</p><small>{product.rating === 'New' ? 'No reviews yet' : `Peer rating ${product.rating} · ${product.reviews} reviews`}</small></div>
              </div>
              <p className="lender-disclaimer">Coordinate item condition and handover details with the lender before confirming a rental.</p>
            </section>
          </div>

          <aside className="booking-sidebar">
            <section className="booking-panel">
              <div className="booking-price-head"><div><strong>{product.rate}</strong><span>/ day</span></div><span className="demo-price-badge">Lender price</span></div>
              <form onSubmit={submitBooking}>
                <div className="rental-date-box">
                  <div className="rental-date-heading"><strong>Rental Duration</strong><span>{rentalDays} {rentalDays === 1 ? 'day' : 'days'}</span></div>
                  <label><span><CalendarDays size={14} /> Pickup date</span><input type="date" required value={pickupDate} onChange={(event) => setPickupDate(event.target.value)} min={minimumPickupDate} max={product.availabilityEnd} /></label>
                  <label><span><CalendarDays size={14} /> Return date</span><input type="date" required value={returnDate} onChange={(event) => setReturnDate(event.target.value)} min={pickupDate || minimumPickupDate} max={product.availabilityEnd} /></label>
                  <label className="pickup-select-label"><span><MapPin size={14} /> Campus pickup spot</span>
                    <select value={pickupSpot || product.location} onChange={(event) => setPickupSpot(event.target.value)}>
                      <option>{product.location}</option>
                    </select>
                  </label>
                </div>
                <div className="price-breakdown">
                  <div><span>Rental charge ({rentalDays} × {product.rate})</span><strong>{formatRupees(subtotal)}</strong></div>
                  <div><span>Refundable security deposit <small>Not platform revenue</small></span><strong>{formatRupees(deposit)}</strong></div>
                  <div className="price-total"><span>Total due</span><strong>{formatRupees(totalDue)}</strong></div>
                </div>
                <div className="commission-breakdown">
                  <strong>{commissionPercent}% platform commission</strong>
                  <span>{formatRupees(commission)} from rental charge · deducted from lender payout</span>
                  <span>Estimated lender earnings: {formatRupees(lenderNet)}</span>
                </div>
                <button className="button button-dark booking-submit" type="submit">
                  <>Rent Now <ChevronRight size={17} /></>
                </button>
                <p className="no-payment-note">Next, choose hourly, daily, or weekly pricing and confirm your dates. Payment remains simulated.</p>
              </form>
              <button className="contact-lender-button" type="button" onClick={contactLender}>
                <MessageCircle size={16} /> Message lender
              </button>
              <div className="booking-trust-row"><span><ShieldCheck size={15} /> Deposit kept separate</span><span><BadgeCheck size={15} /> {product.ownerVerified ? 'Verified student' : 'Student lender'}</span></div>
              <p className="booking-location"><MapPin size={14} /> Pickup: {pickupSpot}</p>
            </section>
          </aside>
        </div>
      </div>
      {reportOpen && (
        <div className="detail-report-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !reportSubmitting) setReportOpen(false)
        }}>
          <section className="detail-report-dialog" role="dialog" aria-modal="true" aria-labelledby="listing-report-title">
            <h2 id="listing-report-title">Report this listing</h2>
            <p>Reports are reviewed by CampusLoop administrators. Do not include private or financial information.</p>
            <form onSubmit={(event) => void submitListingReport(event)}>
              <label className="form-field"><span>Reason for report</span><textarea required minLength={5} maxLength={500} value={reportReason} onChange={(event) => setReportReason(event.target.value)} placeholder="Describe the issue (5–500 characters)" /></label>
              {reportError && <p className="form-error" role="alert">{reportError}</p>}
              <div><button className="button button-light" type="button" disabled={reportSubmitting} onClick={() => setReportOpen(false)}>Cancel</button><button className="button button-dark" type="submit" disabled={reportSubmitting}>{reportSubmitting ? 'Submitting…' : 'Submit report'}</button></div>
            </form>
          </section>
        </div>
      )}
      {toast && <div className="toast-message" role="status"><Check size={18} />{toast}</div>}
    </main>
  )
}
