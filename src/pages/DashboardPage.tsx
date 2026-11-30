import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowDownRight,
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
  Leaf,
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
import { formatRupees, lenderEarnings } from '../data/products'
import { useBookingStore, type DemoTransaction } from '../store/bookings'
import ProductCard from '../components/ProductCard'
import { usePlatformSettings } from '../store/platformSettings'
import { useProductStore } from '../store/products'
import { getUnreadMessageCount, useMessageStore } from '../store/messages'
import { useStudentSession } from '../store/studentSession'
import { useWishlistStore } from '../store/wishlist'
import { bookingStatusLabels, formatBookingDate, getBookingPartyRole } from '../utils/booking'
import { createConversationContext } from '../utils/messaging'

const sampleListingIds = ['canon-eos-1500d', 'decathlon-cycle', 'casio-fx991ex', 'raymond-blazer']

const monthlyEarnings = [
  { month: 'May', amount: 400 },
  { month: 'Jun', amount: 600 },
  { month: 'Jul', amount: 900 },
  { month: 'Aug', amount: 1450 },
  { month: 'Sep', amount: 2800 },
  { month: 'Oct', amount: 3300 },
]

const sampleTransactions = [
  { id: 'TXN-DEMO-8921', date: '24 Oct 2025', item: 'Canon EOS 1500D', renter: 'Priyansh V.', days: 3, gross: 1497, status: 'Sample · settled' },
  { id: 'TXN-DEMO-8760', date: '22 Oct 2025', item: 'Decathlon Rockrider', renter: 'Aryan T.', days: 7, gross: 1250, status: 'Sample · pending return' },
  { id: 'TXN-DEMO-8612', date: '18 Oct 2025', item: 'Formal Blazer Navy', renter: 'Tanvi K.', days: 2, gross: 398, status: 'Sample · settled' },
  { id: 'TXN-DEMO-8419', date: '14 Oct 2025', item: 'Casio FX-991EX', renter: 'Mehak S.', days: 5, gross: 245, status: 'Sample · settled' },
]

const sampleBookings = [
  { productId: 'canon-eos-1500d', renter: 'Priyansh V.', date: 'Due today · 5:00 PM', duration: '3-day sample rental', location: 'Central Library Plaza' },
  { productId: 'decathlon-cycle', renter: 'Aryan T.', date: 'Tomorrow · 10:00 AM', duration: '7-day sample rental', location: 'Hostel Block B Gate' },
]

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
    if (!lenderSettlements.length) return monthlyEarnings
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
  const hasRecordedEarnings = lenderSettlements.length > 0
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
  const setCommissionPercent = usePlatformSettings((state) => state.setCommissionPercent)
  const [profileName, setProfileName] = useState(student?.fullName ?? '')
  const [profileUniversity, setProfileUniversity] = useState(student?.university ?? 'UPES Dehradun (Bidholi Campus)')
  const [notice, setNotice] = useState('')

  const userListings = useMemo(
    () => products.filter((product) => product.createdBy === student?.email),
    [products, student?.email],
  )
  const sampleListings = useMemo(
    () => products.filter((product) => sampleListingIds.includes(product.id)),
    [products],
  )
  const myListings = useMemo(() => [...userListings, ...sampleListings], [sampleListings, userListings])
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
    logout()
    navigate('/', { replace: true })
  }

  const saveProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    updateProfile({ fullName: profileName.trim(), university: profileUniversity })
    showNotice('Demo profile settings saved on this device.')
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
    overview: { title: 'Dashboard Overview', description: 'A snapshot of your CampusLoop demo activity.' },
    bookings: { title: 'My Bookings', description: 'Your simulated rental confirmations and sample UPES handovers.' },
    listings: { title: 'My Listings', description: 'Sample catalogue items and listings you have published.' },
    wishlist: { title: 'Wishlist', description: 'Items saved from the CampusLoop demonstration marketplace.' },
    profile: { title: 'Profile Settings', description: 'Manage your local demonstration profile and platform settings.' },
  }
  const pageInfo = sectionTitles[currentPage]

  return (
    <main className="student-workspace">
      <aside className="workspace-sidebar">
        <div className="workspace-campus"><ShieldCheck size={17} /><span>UPES Dehradun</span><small>Demo campus</small></div>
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
          <div><strong>{student?.fullName}</strong><small><BadgeCheck size={12} /> Demo verified</small></div>
          <button type="button" onClick={handleLogout} aria-label="Log out"><LogOut size={17} /></button>
        </div>
      </aside>

      <div className="workspace-content">
        <header className="workspace-topbar">
          <Link to="/explore"><ArrowLeft size={16} /> Back to Marketplace</Link>
          <div><span className="workspace-campus-pill"><ShieldCheck size={14} /> UPES student demo</span><Link className="workspace-notification-link" to="/notifications" aria-label={`Notifications${unreadNotifications ? `, ${unreadNotifications} unread` : ''}`}><Bell size={18} />{unreadNotifications > 0 && <small>{unreadNotifications}</small>}</Link></div>
        </header>

        <div className="workspace-main">
          <section className="workspace-greeting">
            <div>
              <div className="workspace-greeting-title"><h1>{currentPage === 'overview' ? `Welcome back, ${student?.fullName.split(' ')[0]}!` : pageInfo.title}</h1>{currentPage === 'overview' && <span><BadgeCheck size={14} /> UPES Dehradun verified demo</span>}</div>
              <p>{currentPage === 'overview' ? `${student?.university} · Student dashboard · Sample data` : pageInfo.description}</p>
            </div>
            <Link className="button button-dark" to="/list-item"><Plus size={16} /> List an Item</Link>
          </section>

          {currentPage === 'overview' && (
            <>
              <div className="sample-data-banner"><ShieldCheck size={16} /><span>Demonstration dashboard · figures, bookings, earnings, and transactions below are sample data.</span></div>
              <section className="dashboard-kpis" aria-label="Sample dashboard statistics">
                <MetricCard label="Demo active rentals" value={`${myBookings.filter((booking) => ['ready_for_pickup', 'active_rental', 'return_requested'].includes(booking.status)).length} In Progress`} description="Your incoming and outgoing rentals" icon={<Clock3 size={18} />} />
                <MetricCard label="Sample total listings" value={`${myListings.length} Items`} description="Includes demo catalogue listings" icon={<Package size={18} />} />
                <MetricCard label="Demo total earnings" value={hasRecordedEarnings ? formatRupees(totalLenderEarnings) : '₹8,450'} description={hasRecordedEarnings ? 'Recorded simulated lender settlements' : 'Illustrative sample lender payouts'} icon={<CircleDollarSign size={18} />} highlight={hasRecordedEarnings ? undefined : '24% vs last month'} />
                <MetricCard label="Sample money saved" value="₹14,200" description="Illustrative avoided retail costs" icon={<Leaf size={18} />} />
              </section>
              <section className="dashboard-kpis dashboard-lifecycle-kpis" aria-label="Rental lifecycle activity">
                <MetricCard label="Incoming requests" value={`${incomingRequests.length}`} description="Bookings waiting for your response" icon={<ShoppingBag size={18} />} />
                <MetricCard label="Completed rentals" value={`${myBookings.filter((booking) => booking.status === 'completed').length}`} description="Completed local demo bookings" icon={<Check size={18} />} />
                <MetricCard label="Unread notifications" value={`${unreadNotifications}`} description="Booking and return updates" icon={<Bell size={18} />} />
                <MetricCard label="Earnings records" value={`${lenderSettlements.length}`} description="Simulated lender settlements" icon={<Wallet size={18} />} />
              </section>

              <DashboardPanel className="earnings-panel">
                <div className="dashboard-panel-heading">
                  <div><h2>Rental Earnings Overview <span>(Last 6 Months)</span></h2><p>{hasRecordedEarnings ? 'Completed simulated lender settlements from your local booking ledger.' : 'Illustrative sample earnings across a student rental year.'}</p></div>
                  <span className="sample-pill">{hasRecordedEarnings ? 'Local ledger' : 'Sample ledger'}</span>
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
                      <Tooltip formatter={(value) => [formatRupees(Number(value)), hasRecordedEarnings ? 'Simulated lender payout' : 'Sample payout']} />
                      <Area type="monotone" dataKey="amount" stroke="#073b3a" strokeWidth={3} fill="url(#demoEarningsFill)" activeDot={{ r: 5, fill: '#ceee8e', stroke: '#073b3a', strokeWidth: 2 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                <div className="chart-legend"><span><i /> {hasRecordedEarnings ? 'Recorded demo lender earnings' : 'Sample lender earnings'}</span><span>Refundable deposits excluded</span></div>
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
                  <div className="dashboard-panel-heading"><div><h2>Upcoming Pickups &amp; Returns</h2><p>Schedule from your shared local booking records.</p></div><span className="sample-pill">{lifecycleSchedule.length} demo</span></div>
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
                    {!lifecycleSchedule.length && <p className="lifecycle-empty">No confirmed pickups or active returns in your demo bookings.</p>}
                    {sampleBookings.map((booking) => {
                      const product = products.find((item) => item.id === booking.productId)
                      if (!product) return null
                      return <article className="upcoming-item" key={booking.productId}>
                        <span className="upcoming-item-icon"><CalendarDays size={18} /></span>
                        <div className="upcoming-item-info">
                          <div><strong>{product.name}</strong><span>{booking.date}</span></div>
                          <p>{booking.location} · {booking.renter}</p>
                          <small>{booking.duration} · deposit shown separately</small>
                          <div className="upcoming-actions">
                            <Link to={`/product/${product.id}`}><ArrowRight size={13} /> View sample item</Link>
                            <button type="button" onClick={() => startConversation(undefined, product.id)}><MessageCircle size={13} /> Message</button>
                          </div>
                        </div>
                      </article>
                    })}
                  </div>
                </DashboardPanel>

                <DashboardPanel>
                  <div className="dashboard-panel-heading"><div><h2>Active Listings Status</h2><p>Catalogue overview · sample data.</p></div><span className="sample-pill">{myListings.length} items</span></div>
                  <div className="compact-listings">
                    {myListings.slice(0, 4).map((product, index) => <div className="compact-listing" key={product.id}>
                      <div><strong>{index + 1}. {product.name}</strong><span>{product.status} · {product.rate}/day</span></div><span className="listing-live">Sample</span>
                    </div>)}
                  </div>
                  <Link className="panel-bottom-link" to="/my-listings">Manage listings <ArrowRight size={14} /></Link>
                </DashboardPanel>
              </div>

              <DashboardPanel className="transaction-panel">
                <div className="dashboard-panel-heading">
                  <div><h2>Recent Transactions &amp; Payout Ledger</h2><p>{myTransactions.length ? 'Shared booking-store transactions; all entries are simulated.' : 'Illustrative sample transaction data; no real payments are processed.'}</p></div>
                  <Link className="button button-light" to="/transactions"><Wallet size={16} /> Transaction history</Link>
                </div>
                <TransactionTable commissionPercent={commissionPercent} transactions={myTransactions} studentEmail={student?.email ?? ''} />
                <p className="ledger-note"><ShieldCheck size={15} /> Refundable security deposits are not included in platform revenue or lender earnings.</p>
              </DashboardPanel>
            </>
          )}

          {currentPage === 'listings' && (
            <section className="workspace-section">
              <div className="workspace-section-heading"><div><span className="sample-pill">Sample + your items</span><p>Your published listings are shared with the Explore marketplace.</p></div><Link className="button button-dark" to="/list-item"><Plus size={16} /> List an Item</Link></div>
              {myListings.length ? <div className="workspace-product-grid">{myListings.map((product) => (
                <div className="workspace-product-wrap" key={product.id}>
                  <ProductCard product={product} variant="market" />
                  {product.createdBy === student?.email && <button className="remove-listing-button" type="button" onClick={() => {
                    removeProduct(product.id)
                    showNotice(`${product.name} was removed from your demo listings.`)
                  }}>Remove listing</button>}
                </div>
              ))}</div> : <EmptyState icon={<Package size={28} />} title="No listings yet" text="Add a listing and it will appear here and in Explore." action={<Link className="button button-dark" to="/list-item">List an Item <ArrowRight size={16} /></Link>} />}
            </section>
          )}

          {currentPage === 'bookings' && (
            <section className="workspace-section">
              <div className="sample-data-banner"><ShieldCheck size={16} /><span>Bookings and transaction IDs are local demonstrations. No real rentals or payments are processed.</span></div>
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
              </div> : <EmptyState icon={<ShoppingBag size={28} />} title="No demo bookings yet" text="Choose dates on a listing and continue through the simulated checkout to see it here." action={<Link className="button button-dark" to="/explore">Explore rentals <ArrowRight size={16} /></Link>} />}
              <div className="dashboard-panel-heading sample-bookings-heading"><div><h2>Sample handover schedule</h2><p>Illustrative schedule entries, not active bookings.</p></div><span className="sample-pill">Sample data</span></div>
              <div className="workspace-bookings">
                {sampleBookings.map((booking) => {
                  const product = products.find((item) => item.id === booking.productId)
                  if (!product) return null
                  return <article className="booking-summary-card" key={booking.productId}>
                    <div className="booking-summary-image"><Package size={23} /><img src={product.image} alt={product.name} onError={(event) => event.currentTarget.classList.add('is-broken')} /></div>
                    <div><span className="sample-pill">Sample booking</span><h2>{product.name}</h2><p>{booking.duration} · {booking.date}</p><p>Handover: {booking.location}</p><small>Sample campus peer · {booking.renter}</small></div>
                    <div className="booking-summary-actions"><button className="button button-light" type="button" onClick={() => startConversation(undefined, product.id)}><MessageCircle size={14} /> Message</button><Link className="button button-light" to={`/product/${product.id}`}>View item <ArrowRight size={14} /></Link></div>
                  </article>
                })}
              </div>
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
                <div className="dashboard-panel-heading"><div><h2>Student profile</h2><p>Saved locally for this demonstration session.</p></div><span className="verified-profile-pill"><BadgeCheck size={14} /> Demo verified</span></div>
                <form className="profile-form" onSubmit={saveProfile}>
                  <label className="form-field"><span>Full name</span><input required value={profileName} onChange={(event) => setProfileName(event.target.value)} /></label>
                  <label className="form-field"><span>University email</span><input type="email" readOnly value={student?.email ?? ''} /></label>
                  <label className="form-field"><span>University campus</span><select value={profileUniversity} onChange={(event) => setProfileUniversity(event.target.value)}><option>UPES Dehradun (Bidholi Campus)</option><option>UPES Dehradun (Kandoli Campus)</option></select></label>
                  <button className="button button-dark" type="submit">Save demo profile <Check size={16} /></button>
                </form>
                <p className="profile-privacy-note">Passwords and student ID values are not stored. No real student identity is verified.</p>
              </DashboardPanel>
              <DashboardPanel>
                <div className="dashboard-panel-heading"><div><h2>Platform commission</h2><p>Adjust the demonstration commission used in previews and earnings calculations.</p></div><CircleDollarSign size={22} /></div>
                <label className="form-field commission-setting"><span>Demo commission percentage</span><select value={commissionPercent} onChange={(event) => setCommissionPercent(Number(event.target.value))}><option value={3}>3%</option><option value={4}>4%</option><option value={5}>5% · default</option></select></label>
                <div className="commission-example"><span>Example rental price</span><strong>₹500</strong><span>Platform commission ({commissionPercent}%)</span><strong>{formatRupees(500 * commissionPercent / 100)}</strong><span>Lender earnings</span><strong>{formatRupees(lenderEarnings(500, commissionPercent))}</strong></div>
                <p className="profile-privacy-note">Listing an item is free. Refundable security deposits are excluded from commission.</p>
                <button className="button button-light logout-button" type="button" onClick={handleLogout}><LogOut size={16} /> Log out of demo session</button>
              </DashboardPanel>
            </section>
          )}
        </div>
      </div>
      {notice && <div className="toast-message" role="status"><Check size={17} />{notice}</div>}
    </main>
  )
}

function MetricCard({ label, value, description, icon, highlight }: { label: string; value: string; description: string; icon: ReactNode; highlight?: string }) {
  return (
    <article className="dashboard-metric">
      <div className="dashboard-metric-label"><span>{label}</span><i>{icon}</i></div>
      <strong>{value}</strong>
      <p>{description}</p>
      {highlight && <small><ArrowDownRight size={13} /> {highlight} · sample</small>}
    </article>
  )
}

function TransactionTable({ commissionPercent, transactions, studentEmail }: { commissionPercent: number; transactions: DemoTransaction[]; studentEmail: string }) {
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
        }) : sampleTransactions.map((transaction) => <tr key={transaction.id}>
          <td><strong>{transaction.date}</strong><small>{transaction.id}</small></td>
          <td>{transaction.item}</td><td>Sample lender</td><td>{formatRupees(transaction.gross)}<small>Sample · commission {commissionPercent}%</small></td>
          <td><strong>{formatRupees(lenderEarnings(transaction.gross, commissionPercent))}</strong><small>Illustrative net payout</small></td>
          <td><span className="transaction-status">{transaction.status}</span></td>
        </tr>)}</tbody>
      </table>
    </div>
  )
}

function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action: ReactNode }) {
  return <div className="workspace-empty"><span>{icon}</span><h2>{title}</h2><p>{text}</p>{action}</div>
}

export default DashboardPage
