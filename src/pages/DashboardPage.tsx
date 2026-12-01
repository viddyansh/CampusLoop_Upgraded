import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Bell,
  CalendarDays,
  Check,
  CircleDollarSign,
  Clock3,
  Heart,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Package,
  Plus,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Wallet,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatRupees, type Product } from '../data/products'
import { useBookingStore, type DemoTransaction } from '../store/bookings'
import ProductCard from '../components/ProductCard'
import { usePlatformSettings } from '../store/platformSettings'
import { useProductStore } from '../store/products'
import { getUnreadMessageCount, useMessageStore } from '../store/messages'
import { useStudentSession } from '../store/studentSession'
import { useWishlistStore } from '../store/wishlist'
import { bookingStatusLabels, formatBookingDate, getBookingPartyRole } from '../utils/booking'
import { createConversationContext } from '../utils/messaging'

const workspaceLinks = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/my-bookings', label: 'My Bookings', icon: ShoppingBag },
  { to: '/messages', label: 'Messages', icon: MessageCircle },
  { to: '/my-listings', label: 'My Listings', icon: Package },
  { to: '/wishlist', label: 'Wishlist', icon: Heart },
  { to: '/transactions', label: 'Transactions', icon: Wallet },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/profile', label: 'Profile Settings', icon: Settings },
]

function DashboardPanel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`dashboard-panel ${className}`}>{children}</section>
}

function DashboardPage() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const student = useStudentSession((state) => state.student)
  const logout = useStudentSession((state) => state.logout)
  const updateProfile = useStudentSession((state) => state.updateProfile)
  const products = useProductStore((state) => state.products)
  const fetchOwned = useProductStore((state) => state.fetchOwned)
  const removeProduct = useProductStore((state) => state.removeProduct)
  const bookings = useBookingStore((state) => state.bookings)
  const conversations = useMessageStore((state) => state.conversations)
  const openConversation = useMessageStore((state) => state.openConversation)
  const transactions = useBookingStore((state) => state.transactions)
  const notifications = useBookingStore((state) => state.notifications)
  const unreadNotifications = notifications.filter((notification) =>
    notification.recipientEmail.toLowerCase() === student?.email.toLowerCase() && !notification.readAt,
  ).length
  const unreadMessages = student ? getUnreadMessageCount(conversations, student.email) : 0
  const myBookings = useMemo(
    () => bookings
      .filter((booking) => getBookingPartyRole(booking, student?.email ?? '') !== null)
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt)),
    [bookings, student?.email],
  )
  const myTransactions = useMemo(
    () => transactions
      .filter((transaction) => transaction.studentEmail.toLowerCase() === student?.email.toLowerCase() || transaction.lenderEmail.toLowerCase() === student?.email.toLowerCase())
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt)),
    [student?.email, transactions],
  )
  const lenderSettlements = useMemo(
    () => myTransactions.filter((transaction) => transaction.type === 'settlement' && transaction.lenderEmail.toLowerCase() === student?.email.toLowerCase()),
    [myTransactions, student?.email],
  )
  const earningsChartData = useMemo(() => {
    const now = new Date()
    return Array.from({ length: 6 }, (_, index) => {
      const month = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1)
      const amount = lenderSettlements
        .filter((transaction) => {
          const date = new Date(transaction.createdAt)
          return date.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth()
        })
        .reduce((total, transaction) => total + transaction.amount, 0)
      return { month: month.toLocaleString('en-IN', { month: 'short' }), amount }
    })
  }, [lenderSettlements])
  const totalLenderEarnings = lenderSettlements.reduce((total, transaction) => total + transaction.amount, 0)
  const incomingBookings = myBookings.filter((booking) =>
    booking.lenderEmail.toLowerCase() === student?.email.toLowerCase(),
  )
  const outgoingBookings = myBookings.filter((booking) =>
    booking.studentEmail.toLowerCase() === student?.email.toLowerCase(),
  )
  const incomingRequests = incomingBookings.filter((booking) => booking.status === 'pending_approval')
  const lifecycleSchedule = myBookings.filter((booking) =>
    ['confirmed', 'ready_for_pickup', 'active_rental', 'return_requested'].includes(booking.status),
  )
  const wishlistIds = useWishlistStore((state) => state.productIds)
  const commissionPercent = usePlatformSettings((state) => state.commissionPercent)
  const commissionError = usePlatformSettings((state) => state.error)
  const [profileName, setProfileName] = useState(student?.fullName ?? '')
  const [profileUniversity, setProfileUniversity] = useState(student?.university ?? 'UPES Dehradun (Bidholi Campus)')
  const [notice, setNotice] = useState('')
  const [myListings, setMyListings] = useState<Product[]>([])
  const [listingsLoading, setListingsLoading] = useState(false)
  const [listingsError, setListingsError] = useState('')

  useEffect(() => {
    if (!student) return
    let active = true
    setMyListings([])
    setListingsLoading(true)
    setListingsError('')
    void fetchOwned(student.id, student.fullName, student.email, student.avatarUrl)
      .then((listings) => {
        if (active) setMyListings(listings)
      })
      .catch((failure: unknown) => {
        if (active) setListingsError(failure instanceof Error ? failure.message : 'Could not load your listings.')
      })
      .finally(() => {
        if (active) setListingsLoading(false)
      })
    return () => { active = false }
  }, [fetchOwned, student?.id, student?.fullName, student?.email, student?.avatarUrl])

  const wishlistProducts = useMemo(
    () => products.filter((product) => wishlistIds.includes(product.id)),
    [products, wishlistIds],
  )

  const showNotice = (message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 3500)
  }

  const startConversation = (booking?: (typeof bookings)[number], productId?: string) => {
    if (!student) return
    const product = products.find((item) => item.id === (booking?.productId ?? productId))
    const result = openConversation(createConversationContext(student, product, booking))
    if (result.ok) navigate(`/messages/${result.conversation.id}`)
    else showNotice(result.reason === 'self_message'
      ? 'You cannot message yourself about your own listing.'
      : 'Could not open this demonstration conversation.')
  }

  const handleLogout = () => {
    void logout().then(() => navigate('/', { replace: true })).catch((failure: unknown) => {
      showNotice(failure instanceof Error ? failure.message : 'Could not sign out.')
    })
  }

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    try {
      await updateProfile({ fullName: profileName.trim(), university: profileUniversity })
      showNotice('Profile saved to Supabase.')
    } catch (failure) {
      showNotice(failure instanceof Error ? failure.message : 'Could not save your profile.')
    }
  }

  const currentPage = pathname === '/my-bookings'
    ? 'bookings'
    : pathname === '/my-listings'
      ? 'listings'
      : pathname === '/wishlist'
        ? 'wishlist'
        : pathname === '/profile'
          ? 'profile'
          : 'overview'

  const sectionTitles: Record<string, { title: string; description: string }> = {
    overview: { title: 'Dashboard Overview', description: 'A snapshot of your CampusLoop account activity.' },
    bookings: { title: 'My Bookings', description: 'Your current rental requests and booking activity.' },
    listings: { title: 'My Listings', description: 'Listings published by your account.' },
    wishlist: { title: 'Wishlist', description: 'Items saved from the CampusLoop marketplace.' },
    profile: { title: 'Profile Settings', description: 'Manage your student profile.' },
  }
  const pageInfo = sectionTitles[currentPage]

  return (
    <main className="student-workspace">
      <aside className="workspace-sidebar">
        <div className="workspace-campus"><ShieldCheck size={17} /><span>UPES Dehradun</span><small>Campus</small></div>
        <nav className="workspace-nav" aria-label="Student dashboard">
          {workspaceLinks.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end}>
              <Icon size={18} /><span>{label}</span>
              {label === 'Wishlist' && wishlistIds.length > 0 && <small>{wishlistIds.length}</small>}
              {label === 'Notifications' && unreadNotifications > 0 && <small>{unreadNotifications}</small>}
              {label === 'Messages' && unreadMessages > 0 && <small>{unreadMessages}</small>}
            </NavLink>
          ))}
        </nav>
        <Link className="workspace-new-listing" to="/list-item"><Plus size={16} /> List an Item</Link>
        <div className="workspace-user">
          <span className="workspace-avatar">{student?.fullName.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase() || 'ST'}</span>
          <div><strong>{student?.fullName}</strong><small><BadgeCheck size={12} /> {student?.verified ? 'Verified student' : 'Verification pending'}</small></div>
          <button type="button" onClick={handleLogout} aria-label="Log out"><LogOut size={17} /></button>
        </div>
      </aside>

      <div className="workspace-content">
        <header className="workspace-topbar">
          <Link to="/explore"><ArrowLeft size={16} /> Back to Marketplace</Link>
          <div><span className="workspace-campus-pill"><ShieldCheck size={14} /> UPES student</span><Link className="workspace-notification-link" to="/notifications" aria-label={`Notifications${unreadNotifications ? `, ${unreadNotifications} unread` : ''}`}><Bell size={18} />{unreadNotifications > 0 && <small>{unreadNotifications}</small>}</Link></div>
        </header>

        <div className="workspace-main">
          <section className="workspace-greeting">
            <div>
              <div className="workspace-greeting-title"><h1>{currentPage === 'overview' ? `Welcome back, ${student?.fullName.split(' ')[0]}!` : pageInfo.title}</h1>{currentPage === 'overview' && <span><BadgeCheck size={14} /> {student?.verified ? 'UPES Dehradun verified' : 'Verification pending'}</span>}</div>
              <p>{currentPage === 'overview' ? `${student?.university} · Student dashboard` : pageInfo.description}</p>
            </div>
            <Link className="button button-dark" to="/list-item"><Plus size={16} /> List an Item</Link>
          </section>

          {currentPage === 'overview' && (
            <>
              <div className="sample-data-banner"><ShieldCheck size={16} /><span>Booking, notification, messaging and transaction history are currently local simulations; no sample records are preloaded.</span></div>
              <section className="dashboard-kpis" aria-label="Current student activity">
                <MetricCard label="Simulated active rentals" value={`${myBookings.filter((booking) => ['ready_for_pickup', 'active_rental', 'return_requested'].includes(booking.status)).length} In Progress`} description="Current in-memory booking records" icon={<Clock3 size={18} />} />
                <MetricCard label="Your listings" value={`${myListings.length} Items`} description={listingsLoading ? 'Loading your Supabase listings' : 'Listings stored in Supabase'} icon={<Package size={18} />} />
                <MetricCard label="Simulated lender earnings" value={formatRupees(totalLenderEarnings)} description="From completed simulated settlements" icon={<CircleDollarSign size={18} />} />
              </section>
              <section className="dashboard-kpis dashboard-lifecycle-kpis" aria-label="Simulated rental lifecycle activity">
                <MetricCard label="Incoming requests" value={`${incomingRequests.length}`} description="In-memory simulated bookings" icon={<ShoppingBag size={18} />} />
                <MetricCard label="Completed rentals" value={`${myBookings.filter((booking) => booking.status === 'completed').length}`} description="In-memory simulated bookings" icon={<Check size={18} />} />
                <MetricCard label="Unread notifications" value={`${unreadNotifications}`} description="In-memory simulated notifications" icon={<Bell size={18} />} />
                <MetricCard label="Earnings records" value={`${lenderSettlements.length}`} description="In-memory simulated settlements" icon={<Wallet size={18} />} />
              </section>

              <DashboardPanel className="earnings-panel">
                <div className="dashboard-panel-heading">
                  <div><h2>Rental Earnings Overview <span>(Last 6 Months)</span></h2><p>Completed simulated lender settlements recorded in this session.</p></div>
                  <span className="sample-pill">Simulated data</span>
                </div>
                <div className="earnings-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={earningsChartData} margin={{ top: 16, right: 12, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="demoEarningsFill" x1="0" x2="0" y1="0" y2="1">
                          <stop offset="0%" stopColor="#073b3a" stopOpacity={0.28} />
                          <stop offset="100%" stopColor="#073b3a" stopOpacity={0.015} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="#707978" strokeDasharray="3 5" opacity={0.2} vertical={false} />
                      <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#59615e', fontSize: 12 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: '#59615e', fontSize: 11 }} tickFormatter={(value) => `₹${Number(value) / 1000}k`} width={48} />
                      <Tooltip formatter={(value) => [formatRupees(Number(value)), 'Simulated lender payout']} />
                      <Area type="monotone" dataKey="amount" stroke="#073b3a" strokeWidth={3} fill="url(#demoEarningsFill)" activeDot={{ r: 5, fill: '#ceee8e', stroke: '#073b3a', strokeWidth: 2 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                <div className="chart-legend"><span><i /> Simulated lender earnings</span><span>Refundable deposits excluded</span></div>
              </DashboardPanel>

              <div className="dashboard-mid-grid">
                <DashboardPanel>
                  <div className="dashboard-panel-heading"><div><h2>Rental lifecycle</h2><p>Your live local booking requests and status updates.</p></div><Link className="panel-bottom-link" to="/my-bookings">Manage all <ArrowRight size={14} /></Link></div>
                  {myBookings.length ? <div className="lifecycle-booking-list">{myBookings.slice(0, 4).map((booking) => {
                    const role = getBookingPartyRole(booking, student?.email ?? '')
                    return <article key={booking.id}><div><strong>{booking.productName}</strong><span>{role === 'lender' ? 'Incoming request' : 'Your rental'} · {bookingStatusLabels[booking.status]}</span><small>{booking.durationLabel} · {formatBookingDate(booking.startAt, booking.plan)}</small></div><button className="button button-light" type="button" onClick={() => startConversation(booking)}><MessageCircle size={14} /> Message</button><Link className="button button-light" to={`/rental/${booking.id}`}>Open</Link></article>
                  })}</div> : <div className="lifecycle-empty">No rental requests or bookings yet.</div>}
                </DashboardPanel>
                <DashboardPanel>
                  <div className="dashboard-panel-heading"><div><h2>Upcoming Pickups &amp; Returns</h2><p>Schedule from simulated booking records in this session.</p></div><span className="sample-pill">{lifecycleSchedule.length} demo</span></div>
                  <div className="upcoming-list">
                    {lifecycleSchedule.map((booking) => {
                      const isReturn = ['active_rental', 'return_requested'].includes(booking.status)
                      return <article className="upcoming-item" key={booking.id}>
                        <span className="upcoming-item-icon"><CalendarDays size={18} /></span>
                        <div className="upcoming-item-info">
                          <div><strong>{booking.productName}</strong><span>{isReturn ? formatBookingDate(booking.endAt, booking.plan) : formatBookingDate(booking.startAt, booking.plan)}</span></div>
                          <p>{booking.pickupLocation} · {isReturn ? 'Return' : 'Pickup'}</p>
                          <small>{bookingStatusLabels[booking.status]} · {getBookingPartyRole(booking, student?.email ?? '') === 'lender' ? `Renter: ${booking.studentName}` : `Lender: ${booking.lenderName}`}</small>
                          <div className="upcoming-actions"><button type="button" onClick={() => startConversation(booking)}><MessageCircle size={13} /> Message</button><Link to={`/rental/${booking.id}`}><ArrowRight size={13} /> Manage rental</Link></div>
                        </div>
                      </article>
                    })}
                    {!lifecycleSchedule.length && <p className="lifecycle-empty">No pickup or return records in the current simulated session.</p>}
                  </div>
                </DashboardPanel>

                <DashboardPanel>
                  <div className="dashboard-panel-heading"><div><h2>Your Listings Status</h2><p>Current records retrieved from Supabase.</p></div><span className="sample-pill">{myListings.length} items</span></div>
                  {listingsError && <p className="form-error" role="alert">{listingsError}</p>}
                  {listingsLoading && <p role="status">Loading your listings…</p>}
                  <div className="compact-listings">
                    {myListings.slice(0, 4).map((product, index) => <div className="compact-listing" key={product.id}>
                      <div><strong>{index + 1}. {product.name}</strong><span>{product.status} · {product.rate}/day</span></div><span className="listing-live">{product.moderationStatus === 'approved' ? 'Live' : 'Review'}</span>
                    </div>)}
                  </div>
                  <Link className="panel-bottom-link" to="/my-listings">Manage listings <ArrowRight size={14} /></Link>
                </DashboardPanel>
              </div>

              <DashboardPanel className="transaction-panel">
                <div className="dashboard-panel-heading">
                <div><h2>Recent Transactions &amp; Payout Ledger</h2><p>In-memory simulated transactions; no sample records are preloaded.</p></div>
                  <Link className="button button-light" to="/transactions"><Wallet size={16} /> Transaction history</Link>
                </div>
                <TransactionTable transactions={myTransactions} studentEmail={student?.email ?? ''} />
                <p className="ledger-note"><ShieldCheck size={15} /> Refundable security deposits are not included in platform revenue or lender earnings.</p>
              </DashboardPanel>
            </>
          )}

          {currentPage === 'listings' && (
            <section className="workspace-section">
              <div className="workspace-section-heading"><div><span className="sample-pill">Your Supabase listings</span><p>Listings owned by your account, including items pending moderation.</p></div><Link className="button button-dark" to="/list-item"><Plus size={16} /> List an Item</Link></div>
              {listingsError && <p className="form-error" role="alert">{listingsError}</p>}
              {listingsLoading && <p role="status">Loading your listings…</p>}
              {myListings.length ? <div className="workspace-product-grid">{myListings.map((product) => (
                <div className="workspace-product-wrap" key={product.id}>
                  <ProductCard product={product} variant="market" />
                  {product.createdBy === student?.email && <div className="workspace-product-actions">
                    <Link className="button button-light" to={`/list-item?edit=${encodeURIComponent(product.id)}`}>Edit listing</Link>
                    <button className="remove-listing-button" type="button" onClick={() => {
                      if (!student) return
                      void removeProduct(product.id, student.id)
                        .then(() => {
                          setMyListings((items) => items.filter((item) => item.id !== product.id))
                          showNotice(`${product.name} was removed.`)
                        })
                        .catch((failure: unknown) => showNotice(failure instanceof Error ? failure.message : 'Could not remove listing.'))
                    }}>Remove listing</button>
                  </div>}
                </div>
              ))}</div> : !listingsLoading && !listingsError && <EmptyState icon={<Package size={28} />} title="No listings yet" text="Add a listing and it will appear here and in Explore." action={<Link className="button button-dark" to="/list-item">List an Item <ArrowRight size={16} /></Link>} />}
            </section>
          )}

          {currentPage === 'bookings' && (
            <section className="workspace-section">
              <div className="sample-data-banner"><ShieldCheck size={16} /><span>Booking and transaction workflows are simulated locally in this session. They are not yet connected to Supabase.</span></div>
              <div className="dashboard-panel-heading"><div><h2>Your rental requests &amp; bookings</h2><p>Incoming lender requests and outgoing renter bookings for {student?.email}.</p></div><span className="sample-pill">{incomingBookings.length} incoming · {outgoingBookings.length} outgoing</span></div>
              {myBookings.length > 0 ? <div className="workspace-bookings">
                {myBookings.map((booking) => {
                  const product = products.find((item) => item.id === booking.productId)
                  const role = getBookingPartyRole(booking, student?.email ?? '')
                  const pendingExpired = booking.status === 'pending_payment' &&
                    new Date(booking.reservationExpiresAt).getTime() <= Date.now()
                  return <article className="booking-summary-card" key={booking.id}>
                    <div className="booking-summary-image"><Package size={23} /><img src={product?.image ?? booking.productImage} alt={product?.name ?? booking.productName} onError={(event) => event.currentTarget.classList.add('is-broken')} /></div>
                    <div>
                      <span className="sample-pill">{role === 'lender' ? 'Incoming request' : 'Outgoing booking'} · {bookingStatusLabels[pendingExpired ? 'expired' : booking.status]}</span>
                      <h2>{product?.name ?? booking.productName}</h2>
                      <p>{booking.durationLabel} · {formatBookingDate(booking.startAt, booking.plan)} – {formatBookingDate(booking.endAt, booking.plan)}</p>
                      <p>Pickup: {booking.pickupLocation} · {role === 'lender' ? `Renter: ${booking.studentName}` : `Lender: ${booking.lenderName}`}</p>
                      <small>Payment: {booking.paymentStatus.replace(/_/g, ' ')} · refundable deposit {formatRupees(booking.deposit)} is separate.</small>
                    </div>
                    <div className="booking-summary-actions">
                      {booking.status === 'pending_payment' && !pendingExpired && role === 'renter' && <Link className="button button-dark" to={`/checkout/${booking.id}`}>Continue checkout</Link>}
                      {(booking.status === 'expired' || pendingExpired) && role === 'renter' && <Link className="button button-dark" to={`/booking/${booking.productId}`}>Book again</Link>}
                      {!['pending_payment', 'expired'].includes(booking.status) && <Link className="button button-dark" to={`/rental/${booking.id}`}>{role === 'lender' && booking.status === 'pending_approval' ? 'Review request' : 'Manage rental'}</Link>}
                      {product && <Link className="button button-light" to={`/product/${booking.productId}`}>View item</Link>}
                      <button className="button button-light" type="button" onClick={() => startConversation(booking)}><MessageCircle size={14} /> Message</button>
                    </div>
                  </article>
                })}
              </div> : <EmptyState icon={<ShoppingBag size={28} />} title="No bookings in this session" text="Simulated bookings will appear here after using checkout. Booking records do not currently persist to Supabase." action={<Link className="button button-dark" to="/explore">Explore rentals <ArrowRight size={16} /></Link>} />}
            </section>
          )}

          {currentPage === 'wishlist' && (
            <section className="workspace-section">
              {wishlistProducts.length ? <div className="workspace-product-grid">{wishlistProducts.map((product) => <ProductCard key={product.id} product={product} variant="market" />)}</div> : <EmptyState icon={<Heart size={28} />} title="Your wishlist is empty" text="Save a listing from Explore to see it here." action={<Link className="button button-dark" to="/explore">Explore rentals <ArrowRight size={16} /></Link>} />}
            </section>
          )}

          {currentPage === 'profile' && (
            <section className="workspace-section profile-settings-grid">
              <DashboardPanel>
                <div className="dashboard-panel-heading"><div><h2>Student profile</h2><p>Profile details are stored in Supabase.</p></div><span className="verified-profile-pill"><BadgeCheck size={14} /> {student?.verified ? 'Verified' : 'Pending verification'}</span></div>
                <form className="profile-form" onSubmit={saveProfile}>
                  <label className="form-field"><span>Full name</span><input required value={profileName} onChange={(event) => setProfileName(event.target.value)} /></label>
                  <label className="form-field"><span>University email</span><input type="email" readOnly value={student?.email ?? ''} /></label>
                  <label className="form-field"><span>University campus</span><select value={profileUniversity} onChange={(event) => setProfileUniversity(event.target.value)}><option>UPES Dehradun (Bidholi Campus)</option><option>UPES Dehradun (Kandoli Campus)</option></select></label>
                  <button className="button button-dark" type="submit">Save profile <Check size={16} /></button>
                </form>
                <p className="profile-privacy-note">Authentication is managed by Supabase Auth. Email verification status is checked from the active Supabase session.</p>
              </DashboardPanel>
              <DashboardPanel>
                <div className="dashboard-panel-heading"><div><h2>Platform commission</h2><p>Current platform rate from database settings.</p></div><CircleDollarSign size={22} /></div>
                {commissionError ? <p className="form-error" role="alert">{commissionError}</p> : <div className="commission-example"><span>Commission range</span><strong>3–5%</strong><span>Current rate</span><strong>{commissionPercent}%</strong><span>Example rental price</span><strong>₹500</strong><span>Platform commission</span><strong>{formatRupees(500 * commissionPercent / 100)}</strong><span>Lender earnings</span><strong>{formatRupees(500 - 500 * commissionPercent / 100)}</strong></div>}
                <p className="profile-privacy-note">Listing an item is free. Refundable security deposits are excluded from commission. Only an administrator can change this rate.</p>
                <button className="button button-light logout-button" type="button" onClick={handleLogout}><LogOut size={16} /> Log out</button>
              </DashboardPanel>
            </section>
          )}
        </div>
      </div>
      {notice && <div className="toast-message" role="status"><Check size={17} />{notice}</div>}
    </main>
  )
}

function MetricCard({ label, value, description, icon }: { label: string; value: string; description: string; icon: ReactNode }) {
  return (
    <article className="dashboard-metric">
      <div className="dashboard-metric-label"><span>{label}</span><i>{icon}</i></div>
      <strong>{value}</strong>
      <p>{description}</p>
    </article>
  )
}

function TransactionTable({ transactions, studentEmail }: { transactions: DemoTransaction[]; studentEmail: string }) {
  const recentTransactions = transactions.slice(0, 8)
  return (
    <div className="dashboard-table-wrap">
      <table className="dashboard-table">
        <thead><tr><th>Date &amp; ID</th><th>Item</th><th>Role</th><th>Rental charge</th><th>Transaction amount</th><th>Status</th></tr></thead>
        <tbody>{recentTransactions.length ? recentTransactions.map((transaction) => {
          const isLender = transaction.lenderEmail.toLowerCase() === studentEmail.toLowerCase()
          const kind = transaction.type === 'payment' ? 'Payment' : transaction.type === 'refund' ? `${transaction.refundType ?? ''} refund` : 'Lender settlement'
          return <tr key={transaction.id}>
            <td><strong>{new Date(transaction.createdAt).toLocaleDateString('en-IN')}</strong><small>{transaction.id}</small></td>
            <td><Link to={`/rental/${transaction.bookingId}`}>{transaction.productName}</Link></td>
            <td>{isLender ? 'Lender' : 'Renter'}</td>
            <td>{formatRupees(transaction.rentalCharge)}<small>Commission snapshot {formatRupees(transaction.commissionAmount)} · recognized only on settlement</small></td>
            <td><strong>{formatRupees(transaction.amount)}</strong><small>{kind}</small></td>
            <td><span className="transaction-status">Simulated · {transaction.status.replace(/_/g, ' ')}</span></td>
          </tr>
        }) : <tr><td colSpan={6}>No simulated transactions have been recorded in this session.</td></tr>}</tbody>
      </table>
    </div>
  )
}

function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action: ReactNode }) {
  return <div className="workspace-empty"><span>{icon}</span><h2>{title}</h2><p>{text}</p>{action}</div>
}

export default DashboardPage
