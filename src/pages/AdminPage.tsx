import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, Navigate, NavLink, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Bell,
  Building2,
  Check,
  CheckCircle2,
  CircleDollarSign,
  Download,
  FileText,
  Flag,
  Gavel,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Package,
  Pause,
  Play,
  Receipt,
  Recycle,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
  Users,
  X,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatRupees } from '../data/products'
import { useAdminData } from '../store/adminData'
import { usePlatformSettings } from '../store/platformSettings'
import { useStudentSession } from '../store/studentSession'
import type { Database } from '../types/database.types'
import { UPES_STUDENT_EMAIL_DOMAIN } from '../utils/studentEmail'
import { bookingStatusLabels } from '../utils/booking'

type AdminSection =
  | 'overview'
  | 'verifications'
  | 'users'
  | 'listings'
  | 'bookings'
  | 'reports'
  | 'messages'
  | 'disputes'
  | 'transactions'
  | 'analytics'
  | 'settings'

type Listing = Database['public']['Tables']['listings']['Row']

const navigation: { key: AdminSection; label: string; path: string; icon: typeof LayoutDashboard }[] = [
  { key: 'overview', label: 'Overview', path: '/admin', icon: LayoutDashboard },
  { key: 'verifications', label: 'Student Verification', path: '/admin/verifications', icon: BadgeCheck },
  { key: 'users', label: 'User Management', path: '/admin/users', icon: Users },
  { key: 'listings', label: 'Product Listings', path: '/admin/listings', icon: Package },
  { key: 'bookings', label: 'Booking Management', path: '/admin/bookings', icon: ShoppingBag },
  { key: 'reports', label: 'Reported Listings', path: '/admin/reports', icon: Flag },
  { key: 'messages', label: 'Reported Conversations', path: '/admin/messages', icon: MessageCircle },
  { key: 'disputes', label: 'Dispute Management', path: '/admin/disputes', icon: Gavel },
  { key: 'transactions', label: 'Transaction History', path: '/admin/transactions', icon: Receipt },
  { key: 'analytics', label: 'Revenue Analytics', path: '/admin/analytics', icon: BarChart3 },
  { key: 'settings', label: 'Admin Settings', path: '/admin/settings', icon: Settings },
]

const categoryLabels: Record<Listing['category'], string> = {
  tech: 'Electronics & Study Gear',
  music: 'Musical Instruments',
  apparel: 'Apparel',
  outdoor: 'Sports & Outdoors',
}

function matchesSearch(search: string, ...values: string[]) {
  const query = search.trim().toLowerCase()
  return !query || values.some((value) => value.toLowerCase().includes(query))
}

function AdminPanel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`admin-panel ${className}`}>{children}</section>
}

function StatusBadge({ children }: { children: string }) {
  const tone = ['Verified', 'Completed', 'Reviewed', 'Resolved', 'Active'].includes(children)
    ? 'success'
    : ['Suspended', 'Rejected', 'Needs review', 'Open', 'Pending'].includes(children)
      ? 'warning'
      : 'neutral'
  return <span className={`admin-status admin-status-${tone}`}>{children}</span>
}

function AdminSearchTools({
  query,
  onQueryChange,
  status,
  onStatusChange,
  statuses,
}: {
  query: string
  onQueryChange: (value: string) => void
  status: string
  onStatusChange: (value: string) => void
  statuses: string[]
}) {
  return (
    <div className="admin-search-tools">
      <label className="admin-search-box"><Search size={16} /><input value={query} onChange={(event) => onQueryChange(event.target.value)} placeholder="Search database records" /></label>
      <label className="admin-filter-box"><span><span className="sr-only">Filter by status</span><select value={status} onChange={(event) => onStatusChange(event.target.value)}>{statuses.map((value) => <option key={value}>{value}</option>)}</select></span></label>
    </div>
  )
}

function AdminEmptyState() {
  return <div className="admin-empty-state">No database records match these filters.</div>
}

function AdminPanelHeading({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="admin-panel-heading"><div><h2>{title}</h2><p>{description}</p></div>{action && <div className="admin-panel-heading-action">{action}</div>}</div>
}

function AdminMetric({ icon, label, value, sub }: { icon: ReactNode; label: string; value: string; sub: string }) {
  return <article className="admin-kpi-card"><div className="admin-kpi-label"><span>{label}</span><i>{icon}</i></div><strong>{value}</strong><small>{sub}</small><span className="admin-kpi-sample">Supabase records</span></article>
}

export default function AdminPage() {
  const { section: routeSection } = useParams<{ section?: string }>()
  const navigate = useNavigate()
  const student = useStudentSession((state) => state.student)
  const logout = useStudentSession((state) => state.logout)
  const commissionPercent = usePlatformSettings((state) => state.commissionPercent)
  const setCommissionPercent = usePlatformSettings((state) => state.setCommissionPercent)
  const stats = useAdminData((state) => state.stats)
  const users = useAdminData((state) => state.users)
  const listings = useAdminData((state) => state.listings)
  const bookings = useAdminData((state) => state.bookings)
  const transactions = useAdminData((state) => state.transactions)
  const listingReports = useAdminData((state) => state.listingReports)
  const conversationReports = useAdminData((state) => state.conversationReports)
  const conversations = useAdminData((state) => state.conversations)
  const isLoading = useAdminData((state) => state.isLoading)
  const error = useAdminData((state) => state.error)
  const refresh = useAdminData((state) => state.refresh)
  const setVerification = useAdminData((state) => state.setVerification)
  const setAccountStatus = useAdminData((state) => state.setAccountStatus)
  const setListingStatus = useAdminData((state) => state.setListingStatus)
  const approveListing = useAdminData((state) => state.approveListing)
  const reviewListingReport = useAdminData((state) => state.reviewListingReport)
  const reviewConversationReport = useAdminData((state) => state.reviewConversationReport)
  const resolveDispute = useAdminData((state) => state.resolveDispute)
  const [menuOpen, setMenuOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [statusState, setStatusState] = useState({ section: 'overview', value: 'All' })
  const [notice, setNotice] = useState('')

  useEffect(() => {
    void refresh().catch(() => undefined)
  }, [refresh])

  const sectionEntry = navigation.find((item) => item.key === routeSection)
  const currentSection: AdminSection = routeSection ? (sectionEntry?.key ?? 'overview') : 'overview'
  const currentTitle = navigation.find((item) => item.key === currentSection)?.label ?? 'Overview'
  const statusFilter = statusState.section === currentSection ? statusState.value : 'All'
  const setStatusFilter = (value: string) => setStatusState({ section: currentSection, value })
  const userById = useMemo(() => new Map(users.map((user) => [user.id, user])), [users])
  const listingById = useMemo(() => new Map(listings.map((listing) => [listing.id, listing])), [listings])
  const conversationById = useMemo(() => new Map(conversations.map((conversation) => [conversation.id, conversation])), [conversations])
  const completedTransactions = useMemo(
    () => transactions.filter((transaction) => transaction.transaction_type === 'settlement' && ['settled', 'simulated_settlement'].includes(transaction.status)),
    [transactions],
  )
  const categoryPerformance = useMemo(() => {
    const counts = new Map<string, number>()
    listings.filter((listing) => listing.listing_status === 'active' && listing.moderation_status === 'approved')
      .forEach((listing) => {
        const category = categoryLabels[listing.category]
        counts.set(category, (counts.get(category) ?? 0) + 1)
      })
    return [...counts.entries()].map(([category, active]) => ({ category, active }))
  }, [listings])
  const monthlyRevenue = useMemo(() => {
    const now = new Date()
    return Array.from({ length: 6 }, (_, index) => {
      const month = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1)
      const monthTransactions = completedTransactions.filter((transaction) => {
        const date = new Date(transaction.created_at)
        return date.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth()
      })
      return {
        month: month.toLocaleString('en-IN', { month: 'short' }),
        rentalGross: monthTransactions.reduce((sum, transaction) => sum + transaction.rental_charge, 0),
        commission: monthTransactions.reduce((sum, transaction) => sum + transaction.commission_amount, 0),
      }
    })
  }, [completedTransactions])
  const pendingUsers = users.filter((user) => user.role === 'student' && user.verification_status === 'pending')
  const disputedBookings = bookings.filter((booking) => booking.status === 'disputed')
  const visibleUsers = users.filter((user) => user.role === 'student' && matchesSearch(query, user.full_name, user.email, user.university) &&
    (statusFilter === 'All' || user.verification_status === statusFilter.toLowerCase() || user.account_status === statusFilter.toLowerCase()))
  const visibleListings = listings.filter((listing) => {
    const owner = userById.get(listing.owner_id)
    const status = listing.moderation_status === 'pending' ? 'Pending review' : listing.listing_status
    return matchesSearch(query, listing.name, listing.category, owner?.full_name ?? '', owner?.email ?? '', listing.pickup_location) &&
      (statusFilter === 'All' || status.toLowerCase() === statusFilter.toLowerCase())
  })
  const visibleBookings = bookings.filter((booking) => {
    const renter = userById.get(booking.renter_id)
    const owner = userById.get(booking.owner_id)
    const label = bookingStatusLabels[booking.status]
    return matchesSearch(query, booking.id, booking.listing_name_snapshot, renter?.email ?? '', owner?.email ?? '') &&
      (statusFilter === 'All' || label === statusFilter)
  })
  const visibleListingReports = listingReports.filter((report) => {
    const listing = listingById.get(report.listing_id)
    const reporter = userById.get(report.reported_by)
    return matchesSearch(query, report.id, listing?.name ?? '', report.reason, reporter?.email ?? '') &&
      (statusFilter === 'All' || report.status === statusFilter.toLowerCase())
  })
  const visibleConversationReports = conversationReports.filter((report) => {
    const conversation = conversationById.get(report.conversation_id)
    const listing = conversation ? listingById.get(conversation.listing_id) : undefined
    const reporter = userById.get(report.reported_by)
    return matchesSearch(query, report.id, report.conversation_id, listing?.name ?? '', report.reason, reporter?.email ?? '') &&
      (statusFilter === 'All' || report.status === statusFilter.toLowerCase())
  })
  const visibleTransactions = transactions.filter((transaction) => {
    const booking = bookings.find((item) => item.id === transaction.booking_id)
    return matchesSearch(query, transaction.id, transaction.booking_id, booking?.listing_name_snapshot ?? '', transaction.transaction_type, transaction.status) &&
      (statusFilter === 'All' || transaction.transaction_type === statusFilter)
  })
  const sectionStatuses = currentSection === 'verifications'
    ? ['All', 'pending', 'verified', 'rejected']
    : currentSection === 'users'
      ? ['All', 'active', 'suspended', 'pending', 'verified', 'rejected']
      : currentSection === 'listings'
        ? ['All', 'active', 'paused', 'removed', 'Pending review']
        : currentSection === 'bookings'
          ? ['All', ...Object.values(bookingStatusLabels)]
          : currentSection === 'reports' || currentSection === 'messages'
            ? ['All', 'open', 'reviewed']
            : currentSection === 'transactions'
              ? ['All', 'payment', 'refund', 'settlement']
              : currentSection === 'disputes'
                ? ['All', 'disputed']
                : ['All']

  const showNotice = (message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 3500)
  }

  const runAction = async (action: () => Promise<void>, successMessage: string) => {
    try {
      await action()
      showNotice(successMessage)
    } catch (failure) {
      showNotice(failure instanceof Error ? failure.message : 'The database action failed.')
    }
  }

  const handleLogout = () => {
    void logout().then(() => navigate('/admin/login', { replace: true })).catch((failure: unknown) => {
      showNotice(failure instanceof Error ? failure.message : 'Could not sign out.')
    })
  }

  const exportAuditLog = () => {
    const rows = [
      ['Transaction', 'Booking', 'Type', 'Amount INR', 'Rental charge INR', 'Deposit INR', 'Commission INR', 'Status'],
      ...transactions.map((transaction) => [
        transaction.id,
        transaction.booking_id,
        transaction.transaction_type,
        String(transaction.amount),
        String(transaction.rental_charge),
        String(transaction.security_deposit),
        String(transaction.commission_amount),
        transaction.status,
      ]),
    ]
    const csv = rows.map((row) => row.map((field) => `"${field.replace(/"/g, '""')}"`).join(',')).join('\r\n')
    const downloadUrl = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = downloadUrl
    anchor.download = 'campusloop-transaction-audit.csv'
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000)
  }

  if (!student || student.role !== 'admin' || student.accountStatus !== 'active') {
    return <Navigate to="/admin/login" replace />
  }
  if (routeSection && !sectionEntry) return <Navigate to="/admin" replace />

  return (
    <div className="admin-shell">
      <aside className={`admin-sidebar${menuOpen ? ' is-open' : ''}`}>
        <div className="admin-sidebar-top">
          <Link className="admin-brand" to="/admin" onClick={() => setMenuOpen(false)}><span><Recycle size={23} /></span><strong>CampusLoop</strong><small>ADMIN</small></Link>
          <div className="admin-campus-switch"><Building2 size={16} /><span>UPES Dehradun</span><span className="admin-demo-chip">Live DB</span></div>
          <nav className="admin-sidebar-nav" aria-label="Admin portal">
            {navigation.map(({ key, path, label, icon: Icon }) => (
              <NavLink key={key} to={path} end={key === 'overview'} onClick={() => setMenuOpen(false)} className={({ isActive }) => `admin-sidebar-link${isActive ? ' active' : ''}`}>
                <Icon size={18} /><span>{label}</span>
                {key === 'verifications' && pendingUsers.length > 0 && <small>{pendingUsers.length}</small>}
                {key === 'disputes' && disputedBookings.length > 0 && <small>{disputedBookings.length}</small>}
                {key === 'messages' && conversationReports.filter((report) => report.status === 'open').length > 0 && <small>{conversationReports.filter((report) => report.status === 'open').length}</small>}
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="admin-sidebar-bottom">
          <Link to="/admin/listings" className="admin-create-listing" onClick={() => setMenuOpen(false)}><Package size={16} /> Manage product listings</Link>
          <div className="admin-account-card">
            <span className="admin-avatar">{student.fullName.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span>
            <span><strong>{student.fullName}</strong><small>Authorized administrator</small></span>
            <button type="button" aria-label="Log out of admin portal" onClick={handleLogout}><LogOut size={16} /></button>
          </div>
        </div>
      </aside>

      {menuOpen && <button className="admin-sidebar-scrim" type="button" aria-label="Close admin navigation" onClick={() => setMenuOpen(false)} />}
      <div className="admin-workspace">
        <header className="admin-topbar">
          <button className="admin-mobile-menu" type="button" aria-label="Open admin navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X size={20} /> : <Bell size={20} />}</button>
          <Link className="admin-back-market" to="/"><ArrowRight className="admin-back-arrow" size={16} /> Back to Marketplace</Link>
          <div className="admin-topbar-actions">
            <span className="admin-role-pill"><ShieldCheck size={15} /> UPES admin</span>
            <button className="admin-notification-button" type="button" aria-label="Refresh database records" onClick={() => void runAction(refresh, 'Database records refreshed.')}><Bell size={17} /></button>
            <button className="admin-logout-top" type="button" onClick={handleLogout}><LogOut size={15} /><span>Log out</span></button>
          </div>
        </header>

        <main className="admin-content">
          <div className="admin-content-inner">
            <header className="admin-page-heading">
              <div>
                <span className="admin-eyebrow"><span /> ADMIN CONSOLE · UPES DEHRADUN</span>
                <h1>{currentSection === 'overview' ? 'CampusLoop Administration' : currentTitle}</h1>
                <p>{currentSection === 'overview' ? 'Live operational records from the CampusLoop Supabase project.' : `Review and manage database-backed ${currentTitle.toLowerCase()}.`}</p>
              </div>
              <div className="admin-page-actions">
                <span className="admin-sample-label"><ShieldCheck size={14} /> Supabase records</span>
                <button className="admin-button admin-button-light" type="button" onClick={exportAuditLog}><Download size={15} /> Export audit log</button>
              </div>
            </header>

            {isLoading && <div className="database-loading" role="status">Loading administrator records…</div>}
            {error && <div className="database-error" role="alert"><p>{error}</p><button className="button button-dark" type="button" onClick={() => void runAction(refresh, 'Database records loaded.')}>Retry</button></div>}

            {!isLoading && !error && stats && currentSection === 'overview' && (
              <>
                <div className="admin-demo-banner"><span className="admin-info-icon"><FileText size={16} /></span> Figures below are calculated from Supabase records. Payments remain simulated; refundable deposits are not revenue.</div>
                <section className="admin-kpi-grid" aria-label="Database-backed admin statistics">
                  <AdminMetric icon={<Users size={18} />} label="Registered students" value={String(stats.registered_students)} sub="Student profiles" />
                  <AdminMetric icon={<BadgeCheck size={18} />} label="Verified students" value={String(stats.verified_students)} sub="Verified profiles" />
                  <AdminMetric icon={<Package size={18} />} label="Active product listings" value={String(stats.active_listings)} sub="Approved and available" />
                  <AdminMetric icon={<CheckCircle2 size={18} />} label="Active rentals" value={String(stats.active_rentals)} sub="Current booking lifecycle" />
                  <AdminMetric icon={<ShoppingBag size={18} />} label="Completed rentals" value={String(stats.completed_rentals)} sub="Completed booking records" />
                  <AdminMetric icon={<CircleDollarSign size={18} />} label="Completed rental GMV" value={formatRupees(Number(stats.gross_merchandise_value))} sub="Rental charges only" />
                  <AdminMetric icon={<CircleDollarSign size={18} />} label="Platform commission revenue" value={formatRupees(Number(stats.platform_commission_revenue))} sub="Recorded on settlement" />
                  <AdminMetric icon={<CircleDollarSign size={18} />} label="Outstanding refundable deposits" value={formatRupees(Number(stats.outstanding_refundable_deposits))} sub="Tracked separately · not revenue" />
                  <AdminMetric icon={<BadgeCheck size={18} />} label="Average product rating" value={stats.average_rating === null ? '—' : Number(stats.average_rating).toFixed(2)} sub="Database reviews" />
                  <AdminMetric icon={<MessageCircle size={18} />} label="Total product reviews" value={String(stats.total_reviews)} sub="Database reviews" />
                </section>
                <div className="admin-overview-grid">
                  <AdminPanel className="admin-queue-panel">
                    <AdminPanelHeading title="Pending student verification" description="Review student profiles awaiting administrator verification." action={<Link to="/admin/verifications">View all <ArrowRight size={14} /></Link>} />
                    <div className="admin-queue-list">
                      {pendingUsers.slice(0, 3).map((user) => (
                        <article className="admin-queue-item" key={user.id}>
                          <span className="admin-person-avatar">{user.full_name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</span>
                          <div className="admin-queue-person"><strong>{user.full_name}</strong><span>{user.email}</span><small>{user.university}</small></div>
                          <button className="admin-button admin-button-dark" type="button" onClick={() => void runAction(() => setVerification(user.id, 'verified'), `${user.full_name} verified.`)}>Verify</button>
                        </article>
                      ))}
                      {!pendingUsers.length && <AdminEmptyState />}
                    </div>
                  </AdminPanel>
                  <AdminPanel className="admin-category-panel">
                    <AdminPanelHeading title="Category performance" description="Active approved listing counts by category." action={<span className="admin-inline-sample">Database</span>} />
                    <div className="admin-chart admin-category-chart">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={categoryPerformance} margin={{ top: 6, right: 4, left: -20, bottom: 20 }}>
                          <CartesianGrid stroke="#707978" strokeDasharray="3 5" opacity={0.18} vertical={false} />
                          <XAxis dataKey="category" axisLine={false} tickLine={false} tick={{ fill: '#59615e', fontSize: 10 }} interval={0} angle={-18} textAnchor="end" height={42} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fill: '#59615e', fontSize: 10 }} allowDecimals={false} />
                          <Tooltip />
                          <Bar dataKey="active" name="Active listings" fill="#073b3a" radius={[5, 5, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </AdminPanel>
                </div>
                <AdminPanel>
                  <AdminPanelHeading title="Revenue overview" description="Completed rental GMV and commission from recorded settlements. Deposits are excluded." action={<Link to="/admin/analytics">View analytics <ArrowRight size={14} /></Link>} />
                  <div className="admin-chart admin-revenue-chart">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={monthlyRevenue} margin={{ top: 14, right: 12, left: 0, bottom: 0 }}>
                        <defs><linearGradient id="adminGmvFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#4d6716" stopOpacity={0.2} /><stop offset="100%" stopColor="#4d6716" stopOpacity={0.015} /></linearGradient></defs>
                        <CartesianGrid stroke="#707978" strokeDasharray="3 5" opacity={0.18} vertical={false} />
                        <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#59615e', fontSize: 12 }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fill: '#59615e', fontSize: 11 }} tickFormatter={(value) => `₹${Math.round(Number(value) / 1000)}k`} width={48} />
                        <Tooltip formatter={(value, name) => [formatRupees(Number(value)), name === 'commission' ? 'Platform commission revenue' : 'Completed rental GMV']} />
                        <Area type="monotone" dataKey="rentalGross" name="Rental GMV" stroke="#4d6716" strokeWidth={2} fill="url(#adminGmvFill)" />
                        <Area type="monotone" dataKey="commission" name="Commission" stroke="#073b3a" strokeWidth={2.5} fill="transparent" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </AdminPanel>
              </>
            )}

            {!isLoading && !error && currentSection === 'verifications' && (
              <AdminPanel>
                <AdminPanelHeading title="Student verification" description={`Student accounts use the @${UPES_STUDENT_EMAIL_DOMAIN} domain; identity review is an administrator action.`} />
                <AdminSearchTools query={query} onQueryChange={setQuery} status={statusFilter} onStatusChange={setStatusFilter} statuses={sectionStatuses} />
                <div className="admin-table-scroll"><table className="admin-table">
                  <thead><tr><th>Student</th><th>Email</th><th>University</th><th>Joined</th><th>Status / action</th></tr></thead>
                  <tbody>{visibleUsers.filter((user) => user.verification_status !== 'verified' || statusFilter !== 'pending').map((user) => (
                    <tr key={user.id}><td><strong>{user.full_name}</strong><small>{user.id}</small></td><td>{user.email}</td><td>{user.university}</td><td>{new Date(user.created_at).toLocaleDateString('en-IN')}</td><td className="admin-table-actions"><StatusBadge>{user.verification_status}</StatusBadge>{user.verification_status !== 'verified' && <><button type="button" className="admin-button admin-button-dark" onClick={() => void runAction(() => setVerification(user.id, 'verified'), `${user.full_name} verified.`)}>Verify</button><button type="button" className="admin-button admin-button-light" onClick={() => void runAction(() => setVerification(user.id, 'rejected'), `${user.full_name} verification rejected.`)}>Reject</button></>}</td></tr>
                  ))}</tbody>
                </table>{visibleUsers.filter((user) => user.verification_status !== 'verified' || statusFilter !== 'pending').length === 0 && <AdminEmptyState />}</div>
              </AdminPanel>
            )}

            {!isLoading && !error && currentSection === 'users' && (
              <AdminPanel>
                <AdminPanelHeading title="User management" description="Manage student account status using administrator-authorized database updates." />
                <AdminSearchTools query={query} onQueryChange={setQuery} status={statusFilter} onStatusChange={setStatusFilter} statuses={sectionStatuses} />
                <div className="admin-table-scroll"><table className="admin-table">
                  <thead><tr><th>Student</th><th>Email</th><th>University</th><th>Joined</th><th>Verification</th><th>Account action</th></tr></thead>
                  <tbody>{visibleUsers.map((user) => <tr key={user.id}><td><strong>{user.full_name}</strong><small>{user.id}</small></td><td>{user.email}</td><td>{user.university}</td><td>{new Date(user.created_at).toLocaleDateString('en-IN')}</td><td><StatusBadge>{user.verification_status}</StatusBadge></td><td className="admin-table-actions"><StatusBadge>{user.account_status}</StatusBadge><button type="button" className="admin-button admin-button-light" onClick={() => void runAction(() => setAccountStatus(user.id, user.account_status === 'suspended' ? 'active' : 'suspended'), `${user.full_name}'s account status updated.`)}>{user.account_status === 'suspended' ? 'Reactivate' : 'Suspend'}</button></td></tr>)}</tbody>
                </table>{visibleUsers.length === 0 && <AdminEmptyState />}</div>
              </AdminPanel>
            )}

            {!isLoading && !error && currentSection === 'listings' && (
              <AdminPanel>
                <AdminPanelHeading title="Product listing management" description="Review public listings, moderation status, prices and availability. Listing is free." />
                <AdminSearchTools query={query} onQueryChange={setQuery} status={statusFilter} onStatusChange={setStatusFilter} statuses={sectionStatuses} />
                <div className="admin-table-scroll"><table className="admin-table">
                  <thead><tr><th>Listing</th><th>Owner</th><th>Category</th><th>Daily price</th><th>Deposit</th><th>Status / action</th></tr></thead>
                  <tbody>{visibleListings.map((listing) => {
                    const owner = userById.get(listing.owner_id)
                    const paused = listing.listing_status === 'paused'
                    const badge = listing.moderation_status === 'pending' ? 'Pending' : listing.listing_status
                    return                     <tr key={listing.id}><td><strong>{listing.name}</strong><small>{listing.id}</small></td><td>{owner?.full_name ?? 'Student'}<small>{owner?.email ?? ''} · {listing.pickup_location}</small></td><td>{categoryLabels[listing.category]}</td><td>{formatRupees(listing.daily_price)} / day</td><td>{formatRupees(listing.security_deposit)}<small>Refundable · not revenue</small></td><td className="admin-table-actions"><StatusBadge>{badge}</StatusBadge>{listing.moderation_status === 'pending' && <button type="button" className="admin-button admin-button-dark" onClick={() => void runAction(() => approveListing(listing.id), 'Listing approved and activated.')}>Approve</button>}{listing.moderation_status === 'approved' && listing.listing_status !== 'removed' && <button type="button" className="admin-button admin-button-light" onClick={() => void runAction(() => setListingStatus(listing.id, paused ? 'active' : 'paused'), paused ? 'Listing resumed.' : 'Listing paused.')}>{paused ? <><Play size={13} /> Resume</> : <><Pause size={13} /> Pause</>}</button>}<Link className="admin-button admin-button-light" to={`/product/${listing.id}`}>View</Link></td></tr>
                  })}</tbody>
                </table>{visibleListings.length === 0 && <AdminEmptyState />}</div>
              </AdminPanel>
            )}

            {!isLoading && !error && currentSection === 'bookings' && (
              <AdminPanel>
                <AdminPanelHeading title="Booking management" description="Database booking records. Security deposits remain separate from rental charges." />
                <AdminSearchTools query={query} onQueryChange={setQuery} status={statusFilter} onStatusChange={setStatusFilter} statuses={sectionStatuses} />
                <div className="admin-table-scroll"><table className="admin-table">
                  <thead><tr><th>Booking / item</th><th>Renter ↔ lender</th><th>Rental charge</th><th>Refundable deposit</th><th>Rental dates</th><th>Status / payment</th></tr></thead>
                  <tbody>{visibleBookings.map((booking) => <tr key={booking.id}><td><strong>{booking.listing_name_snapshot}</strong><small>{booking.id}</small></td><td>{userById.get(booking.renter_id)?.full_name ?? 'Student'}<small>Renter · {userById.get(booking.owner_id)?.full_name ?? 'Student'} lender</small></td><td>{formatRupees(booking.rental_charge)}<small>Commission snapshot {booking.commission_percent}%</small></td><td>{formatRupees(booking.security_deposit)}<small>Refundable · not revenue</small></td><td>{new Date(booking.start_at).toLocaleString('en-IN')} – {new Date(booking.end_at).toLocaleString('en-IN')}</td><td><StatusBadge>{bookingStatusLabels[booking.status]}</StatusBadge><small>{booking.payment_status.replace(/_/g, ' ')}</small></td></tr>)}</tbody>
                </table>{visibleBookings.length === 0 && <AdminEmptyState />}</div>
              </AdminPanel>
            )}

            {!isLoading && !error && currentSection === 'reports' && (
              <AdminPanel>
                <AdminPanelHeading title="Reported listings" description="Review reports submitted by authenticated students." />
                <AdminSearchTools query={query} onQueryChange={setQuery} status={statusFilter} onStatusChange={setStatusFilter} statuses={sectionStatuses} />
                <div className="admin-table-scroll"><table className="admin-table">
                  <thead><tr><th>Report / listing</th><th>Reported by</th><th>Reason</th><th>Received</th><th>Status / action</th></tr></thead>
                  <tbody>{visibleListingReports.map((report) => <tr key={report.id}><td><strong>{listingById.get(report.listing_id)?.name ?? 'Listing unavailable'}</strong><small>{report.id}</small></td><td>{userById.get(report.reported_by)?.email ?? 'Student'}</td><td>{report.reason}</td><td>{new Date(report.created_at).toLocaleString('en-IN')}</td><td className="admin-table-actions"><StatusBadge>{report.status}</StatusBadge>{report.status === 'open' && <button type="button" className="admin-button admin-button-dark" onClick={() => void runAction(() => reviewListingReport(report.id), 'Listing report marked reviewed.')}>Mark reviewed</button>}</td></tr>)}</tbody>
                </table>{visibleListingReports.length === 0 && <AdminEmptyState />}</div>
              </AdminPanel>
            )}

            {!isLoading && !error && currentSection === 'messages' && (
              <AdminPanel>
                <AdminPanelHeading title="Reported conversations" description="Review report metadata. Message bodies are not shown in this moderation list." />
                <AdminSearchTools query={query} onQueryChange={setQuery} status={statusFilter} onStatusChange={setStatusFilter} statuses={sectionStatuses} />
                <div className="admin-table-scroll"><table className="admin-table">
                  <thead><tr><th>Report / conversation</th><th>Listing</th><th>Reported by</th><th>Reason</th><th>Received</th><th>Status / action</th></tr></thead>
                  <tbody>{visibleConversationReports.map((report) => {
                    const conversation = conversationById.get(report.conversation_id)
                    return <tr key={report.id}><td><strong>{report.id}</strong><small>{report.conversation_id}</small></td><td>{conversation ? listingById.get(conversation.listing_id)?.name ?? conversation.listing_id : 'Conversation unavailable'}</td><td>{userById.get(report.reported_by)?.email ?? 'Student'}</td><td>{report.reason}</td><td>{new Date(report.created_at).toLocaleString('en-IN')}</td><td className="admin-table-actions"><StatusBadge>{report.status}</StatusBadge>{report.status === 'open' && <button type="button" className="admin-button admin-button-dark" onClick={() => void runAction(() => reviewConversationReport(report.id), 'Conversation report marked reviewed.')}>Mark reviewed</button>}</td></tr>
                  })}</tbody>
                </table>{visibleConversationReports.length === 0 && <AdminEmptyState />}</div>
              </AdminPanel>
            )}

            {!isLoading && !error && currentSection === 'disputes' && (
              <AdminPanel>
                <AdminPanelHeading title="Dispute management" description="Resolution uses an administrator-only database function and writes simulated financial records atomically." />
                <AdminSearchTools query={query} onQueryChange={setQuery} status={statusFilter} onStatusChange={setStatusFilter} statuses={sectionStatuses} />
                <div className="admin-table-scroll"><table className="admin-table">
                  <thead><tr><th>Case / listing</th><th>Renter ↔ lender</th><th>Reason</th><th>Deposit</th><th>Resolution</th></tr></thead>
                  <tbody>{disputedBookings.filter((booking) => matchesSearch(query, booking.id, booking.listing_name_snapshot, booking.dispute_reason ?? '')).map((booking) => <tr key={booking.id}><td><strong>{booking.listing_name_snapshot}</strong><small>{booking.id}</small></td><td>{userById.get(booking.renter_id)?.full_name ?? 'Student'}<small>Renter · {userById.get(booking.owner_id)?.full_name ?? 'Student'} lender</small></td><td>{booking.dispute_reason ?? 'No reason provided'}</td><td>{formatRupees(booking.security_deposit)}<small>Refundable · excluded from revenue</small></td><td className="admin-table-actions"><button type="button" className="admin-button admin-button-dark" onClick={() => void runAction(() => resolveDispute(booking.id, 'complete'), 'Dispute completed; simulated settlement and deposit refund recorded.')}>Complete &amp; refund deposit</button><button type="button" className="admin-button admin-button-danger" onClick={() => void runAction(() => resolveDispute(booking.id, 'refund'), 'Dispute resolved with a simulated full refund.')}>Full refund</button></td></tr>)}</tbody>
                </table>{disputedBookings.length === 0 && <AdminEmptyState />}</div>
              </AdminPanel>
            )}

            {!isLoading && !error && currentSection === 'transactions' && (
              <AdminPanel>
                <AdminPanelHeading title="Transaction history" description="Simulated payments, refunds and settlements stored in Supabase." action={<button type="button" className="admin-inline-action" onClick={exportAuditLog}><Download size={14} /> Export CSV</button>} />
                <AdminSearchTools query={query} onQueryChange={setQuery} status={statusFilter} onStatusChange={setStatusFilter} statuses={sectionStatuses} />
                <div className="admin-table-scroll"><table className="admin-table">
                  <thead><tr><th>Transaction / booking</th><th>Item</th><th>Amount</th><th>Rental charge</th><th>Commission</th><th>Refundable deposit</th><th>Type / status</th></tr></thead>
                  <tbody>{visibleTransactions.map((transaction) => {
                    const booking = bookings.find((item) => item.id === transaction.booking_id)
                    return <tr key={transaction.id}><td><strong>{transaction.id}</strong><small>{transaction.booking_id} · {new Date(transaction.created_at).toLocaleString('en-IN')}</small></td><td>{booking?.listing_name_snapshot ?? transaction.booking_id}</td><td>{formatRupees(transaction.amount)}</td><td>{formatRupees(transaction.rental_charge)}</td><td>{formatRupees(transaction.commission_amount)}<small>Revenue recorded on settlement</small></td><td>{formatRupees(transaction.security_deposit)}<small>Returned: {formatRupees(transaction.deposit_refunded)} · not revenue</small></td><td><StatusBadge>{transaction.transaction_type} · {transaction.status.replace(/_/g, ' ')}</StatusBadge></td></tr>
                  })}</tbody>
                </table>{visibleTransactions.length === 0 && <AdminEmptyState />}</div>
              </AdminPanel>
            )}

            {!isLoading && !error && currentSection === 'analytics' && stats && (
              <div className="admin-analytics-grid">
                <AdminPanel className="admin-analytics-wide">
                  <AdminPanelHeading title="Revenue analytics" description="Completed rental GMV and platform commission from settled database records." action={<span className="admin-inline-sample">INR</span>} />
                  <div className="admin-chart admin-analytics-chart">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={monthlyRevenue} margin={{ top: 14, right: 12, left: 0, bottom: 0 }}>
                        <defs><linearGradient id="adminAnalyticsFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#4d6716" stopOpacity={0.2} /><stop offset="100%" stopColor="#4d6716" stopOpacity={0.015} /></linearGradient></defs>
                        <CartesianGrid stroke="#707978" strokeDasharray="3 5" opacity={0.18} vertical={false} />
                        <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#59615e', fontSize: 12 }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fill: '#59615e', fontSize: 11 }} tickFormatter={(value) => `₹${Math.round(Number(value) / 1000)}k`} width={48} />
                        <Tooltip formatter={(value, name) => [formatRupees(Number(value)), name === 'commission' ? 'Platform commission' : 'Completed rental GMV']} />
                        <Area type="monotone" dataKey="rentalGross" name="Rental GMV" stroke="#4d6716" strokeWidth={2} fill="url(#adminAnalyticsFill)" />
                        <Area type="monotone" dataKey="commission" name="Commission" stroke="#073b3a" strokeWidth={2.5} fill="transparent" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </AdminPanel>
                <AdminPanel>
                  <AdminPanelHeading title="Category performance" description="Approved active listings by category." action={<BarChart3 size={18} />} />
                  <div className="admin-category-rows">{categoryPerformance.map((category) => <div key={category.category}><span>{category.category}</span><strong>{category.active}</strong><i><b style={{ width: `${category.active / Math.max(1, ...categoryPerformance.map((item) => item.active)) * 100}%` }} /></i></div>)}</div>
                </AdminPanel>
                <AdminPanel>
                  <AdminPanelHeading title="Financial summary" description="Refundable security deposits are not platform revenue." action={<TrendingUp size={18} />} />
                  <div className="admin-revenue-summary"><span>Completed rental GMV <strong>{formatRupees(Number(stats.gross_merchandise_value))}</strong></span><span>Commission revenue <strong>{formatRupees(Number(stats.platform_commission_revenue))}</strong></span><span>Lender earnings <strong>{formatRupees(Number(stats.lender_earnings))}</strong></span><span>Outstanding deposits <strong>{formatRupees(Number(stats.outstanding_refundable_deposits))}</strong></span><span>Average rating <strong>{stats.average_rating === null ? '—' : Number(stats.average_rating).toFixed(2)}</strong></span><span>Total reviews <strong>{stats.total_reviews}</strong></span></div>
                </AdminPanel>
              </div>
            )}

            {!isLoading && !error && currentSection === 'settings' && (
              <div className="admin-settings-grid">
                <AdminPanel>
                  <AdminPanelHeading title="Commission settings" description="Commission rate is stored in the platform_settings table." action={<Settings size={18} />} />
                  <label className="admin-setting-field"><span>Platform commission rate</span><select value={commissionPercent} onChange={(event) => void runAction(() => setCommissionPercent(Number(event.target.value)), `Commission set to ${event.target.value}%.`)}><option value={3}>3%</option><option value={4}>4%</option><option value={5}>5% · default</option></select></label>
                  <div className="admin-commission-example"><div><span>Example rental price</span><strong>₹500</strong></div><div><span>Platform commission ({commissionPercent}%)</span><strong>{formatRupees(500 * commissionPercent / 100)}</strong></div><div><span>Lender earnings</span><strong>{formatRupees(500 - 500 * commissionPercent / 100)}</strong></div></div>
                  <p className="admin-panel-footnote"><CircleDollarSign size={14} /> Listings are free. Refundable deposits are not commissionable revenue.</p>
                </AdminPanel>
                <AdminPanel>
                  <AdminPanelHeading title="Platform configuration" description="Current marketplace configuration." action={<ShieldCheck size={18} />} />
                  <div className="admin-setting-list">
                    <div><span><strong>Campus</strong><small>Demonstration campus</small></span><b>UPES Dehradun</b></div>
                    <div><span><strong>Student email domain</strong><small>Case-insensitive validation</small></span><b>@{UPES_STUDENT_EMAIL_DOMAIN}</b></div>
                    <div><span><strong>Currency</strong><small>All financial values</small></span><b>Indian rupees (₹)</b></div>
                    <div><span><strong>Listing charge</strong><small>No fee to publish</small></span><b>Free</b></div>
                  </div>
                </AdminPanel>
                <AdminPanel className="admin-access-note">
                  <ShieldCheck size={20} />
                  <div><strong>Administrator authorization</strong><p>Admin access is validated by Supabase Auth and database roles. Frontend route protection is not a substitute for server-side security.</p></div>
                </AdminPanel>
              </div>
            )}

            {!isLoading && !error && currentSection === 'overview' && !stats && <AdminEmptyState />}
            <div className="admin-content-footer"><span><ShieldCheck size={14} /> Administrator portal · UPES Dehradun</span><span>All figures from Supabase records · Simulated payment ledger</span></div>
          </div>
        </main>
      </div>
      {notice && <div className="toast-message admin-toast" role="status"><Check size={17} />{notice}</div>}
    </div>
  )
}
