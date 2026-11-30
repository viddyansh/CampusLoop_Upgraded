import { useMemo, useState, type ReactNode } from 'react'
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
  MapPin,
  Menu,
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
import { useBookingStore } from '../store/bookings'
import { useAdminSession } from '../store/adminSession'
import { useMessageStore } from '../store/messages'
import { usePlatformSettings } from '../store/platformSettings'
import { useProductStore } from '../store/products'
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

type VerificationRequest = {
  id: string
  name: string
  email: string
  program: string
  campus: string
  status: 'Pending' | 'Verified' | 'Declined'
}

type ManagedUser = {
  id: string
  name: string
  email: string
  campus: string
  joined: string
  status: 'Verified' | 'Pending' | 'Suspended'
}

type ManagedBooking = {
  id: string
  bookingId: string
  product: string
  renter: string
  lender: string
  rentalAmount: number
  deposit: number
  date: string
  status: string
  actionRequired: boolean
}

type ReportedListing = {
  id: string
  product: string
  reporter: string
  reason: string
  reported: string
  status: 'Open' | 'Reviewed'
}

type Dispute = {
  id: string
  bookingId: string
  product: string
  renter: string
  lender: string
  amount: number
  reason: string
  status: string
}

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

const initialVerifications: VerificationRequest[] = [
  { id: 'VER-DEMO-2041', name: 'Aarav Sharma', email: 'aarav.sharma@stu.upes.ac.in', program: "B.Tech CSE '25", campus: 'Bidholi', status: 'Pending' },
  { id: 'VER-DEMO-2040', name: 'Sneha Kapoor', email: 'sneha.kapoor@stu.upes.ac.in', program: "B.Des UX '26", campus: 'Kandoli', status: 'Pending' },
  { id: 'VER-DEMO-2039', name: 'Rohan Mehra', email: 'rohan.mehra@stu.upes.ac.in', program: "M.Tech Petroleum '24", campus: 'Bidholi', status: 'Pending' },
  { id: 'VER-DEMO-2038', name: 'Ira Malhotra', email: 'ira.malhotra@stu.upes.ac.in', program: "BBA '25", campus: 'Kandoli', status: 'Pending' },
  { id: 'VER-DEMO-2037', name: 'Kabir Chauhan', email: 'kabir.chauhan@stu.upes.ac.in', program: "B.Tech CSE '26", campus: 'Bidholi', status: 'Pending' },
]

const initialUsers: ManagedUser[] = [
  { id: 'STU-DEMO-500084', name: 'Aarav Sharma', email: 'aarav.sharma@stu.upes.ac.in', campus: 'Bidholi', joined: '24 Oct 2025', status: 'Pending' },
  { id: 'STU-DEMO-500092', name: 'Sneha Kapoor', email: 'sneha.kapoor@stu.upes.ac.in', campus: 'Kandoli', joined: '22 Oct 2025', status: 'Pending' },
  { id: 'STU-DEMO-500078', name: 'Rohan Mehra', email: 'rohan.mehra@stu.upes.ac.in', campus: 'Bidholi', joined: '18 Oct 2025', status: 'Verified' },
  { id: 'STU-DEMO-500113', name: 'Meera Nair', email: 'meera.nair@stu.upes.ac.in', campus: 'Bidholi', joined: '16 Oct 2025', status: 'Verified' },
  { id: 'STU-DEMO-500127', name: 'Kabir Chauhan', email: 'kabir.chauhan@stu.upes.ac.in', campus: 'Kandoli', joined: '12 Oct 2025', status: 'Suspended' },
]

const initialReports: ReportedListing[] = [
  { id: 'RPT-DEMO-0134', product: 'Yamaha F310 Acoustic Guitar', reporter: 'Kartik Iyer', reason: 'Item condition differs from listing', reported: 'Today · 11:42 AM', status: 'Open' },
  { id: 'RPT-DEMO-0133', product: 'Hostel Study Desk & Lamp', reporter: 'Meera Nair', reason: 'Availability information needs review', reported: 'Yesterday · 4:18 PM', status: 'Open' },
  { id: 'RPT-DEMO-0132', product: 'Sony PS5 DualSense', reporter: 'Aarav Sharma', reason: 'Listing details are unclear', reported: '24 Oct · 9:05 AM', status: 'Reviewed' },
]

const categoryPerformance = [
  { category: 'Electronics', active: 289 },
  { category: 'Cameras', active: 238 },
  { category: 'Study gear', active: 153 },
  { category: 'Music', active: 102 },
  { category: 'Formal wear', active: 68 },
]

const handoverSpots = [
  { name: 'Central Library Plaza · Bidholi', share: 54 },
  { name: 'Food Court Quadrangle · Kandoli', share: 32 },
  { name: 'Main Hostel Gates 1 & 3', share: 14 },
]

function matchesSearch(search: string, ...values: string[]) {
  const query = search.trim().toLowerCase()
  return !query || values.some((value) => value.toLowerCase().includes(query))
}

function AdminPanel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`admin-panel ${className}`}>{children}</section>
}

function StatusBadge({ children }: { children: string }) {
  const tone = children === 'Verified' || children === 'Completed' || children === 'Reviewed' || children === 'Resolved' || children === 'Active'
    ? 'success'
    : children === 'Suspended' || children === 'Declined' || children === 'Needs review' || children === 'Open'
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
      <label className="admin-search-box"><Search size={16} /><input value={query} onChange={(event) => onQueryChange(event.target.value)} placeholder="Search demonstration records" /></label>
      <label className="admin-filter-box"><span><span className="sr-only">Filter by status</span><select value={status} onChange={(event) => onStatusChange(event.target.value)}>{statuses.map((value) => <option key={value}>{value}</option>)}</select></span></label>
    </div>
  )
}

function AdminEmptyState() {
  return <div className="admin-empty-state">No demonstration records match these filters.</div>
}

export default function AdminPage() {
  const { section: routeSection } = useParams<{ section?: string }>()
  const navigate = useNavigate()
  const admin = useAdminSession((state) => state.admin)
  const logout = useAdminSession((state) => state.logout)
  const commissionPercent = usePlatformSettings((state) => state.commissionPercent)
  const setCommissionPercent = usePlatformSettings((state) => state.setCommissionPercent)
  const products = useProductStore((state) => state.products)
  const demoBookings = useBookingStore((state) => state.bookings)
  const demoTransactions = useBookingStore((state) => state.transactions)
  const resolveDispute = useBookingStore((state) => state.resolveDispute)
  const conversations = useMessageStore((state) => state.conversations)
  const reviewReportedConversation = useMessageStore((state) => state.reviewReportedConversation)
  const [menuOpen, setMenuOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [statusState, setStatusState] = useState({ section: 'overview', value: 'All' })
  const [notice, setNotice] = useState('')
  const [verificationQueue, setVerificationQueue] = useState(initialVerifications)
  const [users, setUsers] = useState(initialUsers)
  const [reports, setReports] = useState(initialReports)
  const [pausedListings, setPausedListings] = useState<string[]>([])
  const [activeBookingFilter, setActiveBookingFilter] = useState<'All Orders' | 'Action Required'>('All Orders')

  const sectionEntry = navigation.find((item) => item.key === routeSection)
  const currentSection: AdminSection = routeSection ? (sectionEntry?.key ?? 'overview') : 'overview'
  const currentTitle = navigation.find((item) => item.key === currentSection)?.label ?? 'Overview'
  const statusFilter = statusState.section === currentSection ? statusState.value : 'All'
  const setStatusFilter = (value: string) => setStatusState({ section: currentSection, value })
  const bookings = useMemo<ManagedBooking[]>(() => demoBookings.map((booking) => ({
    id: booking.id,
    bookingId: booking.id,
    product: booking.productName,
    renter: booking.studentName,
    lender: booking.lenderName,
    rentalAmount: booking.rentalCharge,
    deposit: booking.deposit,
    date: `${new Date(booking.startAt).toLocaleString('en-IN')} – ${new Date(booking.endAt).toLocaleString('en-IN')}`,
    status: bookingStatusLabels[booking.status],
    actionRequired: ['pending_approval', 'return_requested', 'disputed'].includes(booking.status),
  })), [demoBookings])
  const disputes = useMemo<Dispute[]>(() => demoBookings
    .filter((booking) => booking.status === 'disputed')
    .map((booking) => ({
      id: booking.id,
      bookingId: booking.id,
      product: booking.productName,
      renter: booking.studentName,
      lender: booking.lenderName,
      amount: booking.deposit,
      reason: booking.disputeReason ?? 'Dispute submitted for review.',
      status: 'Disputed',
    })), [demoBookings])
  const settledTransactions = useMemo(() => demoTransactions.filter((transaction) => transaction.type === 'settlement'), [demoTransactions])
  const completedGmv = settledTransactions.reduce((total, transaction) => total + transaction.rentalCharge, 0)
  const commissionRevenue = settledTransactions.reduce((total, transaction) => total + transaction.commissionAmount, 0)
  const outstandingDeposits = Math.max(0,
    demoTransactions.filter((transaction) => transaction.type === 'payment').reduce((total, transaction) => total + transaction.deposit, 0) -
    demoTransactions.filter((transaction) => transaction.type === 'refund').reduce((total, transaction) => total + transaction.depositRefunded, 0),
  )
  const monthlyRevenue = useMemo(() => {
    const now = new Date()
    return Array.from({ length: 6 }, (_, index) => {
      const month = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1)
      const matchingSettlements = settledTransactions.filter((transaction) => {
        const date = new Date(transaction.createdAt)
        return date.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth()
      })
      return {
        month: month.toLocaleString('en-IN', { month: 'short' }),
        rentalGross: matchingSettlements.reduce((total, transaction) => total + transaction.rentalCharge, 0),
        commission: matchingSettlements.reduce((total, transaction) => total + transaction.commissionAmount, 0),
      }
    })
  }, [settledTransactions])

  const visibleUsers = useMemo(() => users.filter((user) =>
    matchesSearch(query, user.id, user.name, user.email, user.campus) &&
    (statusFilter === 'All' || user.status === statusFilter),
  ), [query, statusFilter, users])
  const visibleProducts = useMemo(() => products.filter((product) => {
    const listingStatus = pausedListings.includes(product.id) ? 'Paused' : 'Active'
    return matchesSearch(query, product.name, product.categoryLabel ?? product.category, product.owner, product.location) &&
      (statusFilter === 'All' || listingStatus === statusFilter)
  }), [pausedListings, products, query, statusFilter])
  const visibleBookings = useMemo(() => bookings.filter((booking) =>
    matchesSearch(query, booking.id, booking.product, booking.renter, booking.lender) &&
    (statusFilter === 'All' || booking.status === statusFilter) &&
    (activeBookingFilter === 'All Orders' || booking.actionRequired),
  ), [activeBookingFilter, bookings, query, statusFilter])
  const visibleReports = useMemo(() => reports.filter((report) =>
    matchesSearch(query, report.id, report.product, report.reporter, report.reason) &&
    (statusFilter === 'All' || report.status === statusFilter),
  ), [query, reports, statusFilter])
  const reportedConversations = useMemo(() => conversations.filter((conversation) => conversation.report), [conversations])
  const visibleConversationReports = useMemo(() => reportedConversations.filter((conversation) => {
    const report = conversation.report
    if (!report) return false
    const participantNames = conversation.participants.map((participant) => `${participant.fullName} ${participant.email}`)
    const status = report.status === 'open' ? 'Open' : 'Reviewed'
    return matchesSearch(query, conversation.id, conversation.product.name, report.reportedBy, report.reason, ...participantNames) &&
      (statusFilter === 'All' || status === statusFilter)
  }), [query, reportedConversations, statusFilter])
  const visibleDisputes = useMemo(() => disputes.filter((dispute) =>
    matchesSearch(query, dispute.id, dispute.product, dispute.renter, dispute.lender, dispute.reason) &&
    (statusFilter === 'All' || dispute.status === statusFilter),
  ), [disputes, query, statusFilter])
  const visibleTransactions = useMemo(() => demoTransactions.filter((transaction) =>
    matchesSearch(query, transaction.id, transaction.bookingId, transaction.productName, transaction.studentEmail, transaction.lenderEmail, transaction.type, transaction.status) &&
    (statusFilter === 'All' || transaction.type === statusFilter),
  ), [demoTransactions, query, statusFilter])
  const visibleVerifications = useMemo(() => verificationQueue.filter((request) =>
    matchesSearch(query, request.id, request.name, request.email, request.program, request.campus) &&
    (statusFilter === 'All' || request.status === statusFilter),
  ), [query, statusFilter, verificationQueue])

  const showNotice = (message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 3500)
  }

  const handleLogout = () => {
    logout()
    navigate('/admin/login', { replace: true })
  }

  const decideVerification = (request: VerificationRequest, status: 'Verified' | 'Declined') => {
    setVerificationQueue((current) => current.map((item) => item.id === request.id ? { ...item, status } : item))
    setUsers((current) => current.map((user) => user.email === request.email
      ? { ...user, status: status === 'Verified' ? 'Verified' : 'Pending' }
      : user))
    showNotice(`${request.name}'s sample verification was marked ${status.toLowerCase()}.`)
  }

  const toggleUser = (user: ManagedUser) => {
    const status = user.status === 'Suspended' ? 'Verified' : 'Suspended'
    setUsers((current) => current.map((item) => item.id === user.id ? { ...item, status } : item))
    showNotice(`${user.name}'s demo account is now ${status.toLowerCase()}.`)
  }

  const toggleListing = (productId: string) => {
    const paused = pausedListings.includes(productId)
    setPausedListings((current) => paused ? current.filter((id) => id !== productId) : [...current, productId])
    showNotice(`Sample listing ${paused ? 'resumed' : 'paused'}.`)
  }

  const reviewReport = (report: ReportedListing) => {
    const status = report.status === 'Reviewed' ? 'Open' : 'Reviewed'
    setReports((current) => current.map((item) => item.id === report.id ? { ...item, status } : item))
    showNotice(`Sample report marked ${status.toLowerCase()}.`)
  }

  const reviewConversationReport = (conversationId: string) => {
    const result = reviewReportedConversation(conversationId, admin?.email ?? '')
    showNotice(result.ok
      ? 'Reported conversation marked reviewed in local demonstration data.'
      : `Report was not updated: ${result.reason.replace(/_/g, ' ')}.`)
  }

  const resolveDemoDispute = (dispute: Dispute, decision: 'complete' | 'refund') => {
    const result = resolveDispute(dispute.bookingId, admin?.email ?? '', decision)
    showNotice(result.ok
      ? `Demo dispute resolved with a simulated ${decision === 'complete' ? 'settlement and deposit refund' : 'full refund'}.`
      : `Dispute was not resolved: ${result.reason.replace(/_/g, ' ')}.`)
  }

  const exportAuditLog = () => {
    const rows = [
      ['Reference', 'Booking', 'Transaction type', 'Rental charge INR', 'Refundable deposit INR', 'Amount INR', 'Commission INR', 'Deposit refunded INR', 'Status'],
      ...demoTransactions.map((transaction) => [transaction.id, transaction.bookingId, transaction.type, String(transaction.rentalCharge), String(transaction.deposit), String(transaction.amount), String(transaction.commissionAmount), String(transaction.depositRefunded), transaction.status]),
    ]
    const csv = rows.map((row) => row.map((field) => `"${field.replace(/"/g, '""')}"`).join(',')).join('\r\n')
    const downloadUrl = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = downloadUrl
    anchor.download = 'campusloop-demo-audit.csv'
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000)
    showNotice('Shared demonstration transaction ledger exported. No live transaction data is included.')
  }

  if (!admin) return <Navigate to="/admin/login" replace />
  if (routeSection && !sectionEntry) return <Navigate to="/admin" replace />

  const sectionStatuses = currentSection === 'verifications'
    ? ['All', 'Pending', 'Verified', 'Declined']
    : currentSection === 'users'
      ? ['All', 'Verified', 'Pending', 'Suspended']
      : currentSection === 'listings'
        ? ['All', 'Active', 'Paused']
        : currentSection === 'bookings'
          ? ['All', ...Object.values(bookingStatusLabels)]
          : currentSection === 'reports'
            ? ['All', 'Open', 'Reviewed']
            : currentSection === 'messages'
              ? ['All', 'Open', 'Reviewed']
                : currentSection === 'disputes'
                  ? ['All', 'Disputed']
                  : currentSection === 'transactions'
                    ? ['All', 'payment', 'refund', 'settlement']
                    : ['All']

  return (
    <div className="admin-shell">
      <aside className={`admin-sidebar${menuOpen ? ' is-open' : ''}`}>
        <div className="admin-sidebar-top">
          <Link className="admin-brand" to="/admin" onClick={() => setMenuOpen(false)}><span><Recycle size={23} /></span><strong>CampusLoop</strong><small>ADMIN</small></Link>
          <div className="admin-campus-switch"><Building2 size={16} /><span>UPES Dehradun</span><span className="admin-demo-chip">Demo</span></div>
          <nav className="admin-sidebar-nav" aria-label="Admin portal">
            {navigation.map(({ key, path, label, icon: Icon }) => (
              <NavLink key={key} to={path} end={key === 'overview'} onClick={() => setMenuOpen(false)} className={({ isActive }) => `admin-sidebar-link${isActive ? ' active' : ''}`}>
                <Icon size={18} /><span>{label}</span>
                {key === 'verifications' && <small>{verificationQueue.filter((item) => item.status === 'Pending').length}</small>}
                {key === 'disputes' && <small>{disputes.filter((item) => item.status !== 'Resolved').length}</small>}
                {key === 'messages' && reportedConversations.filter((conversation) => conversation.report?.status === 'open').length > 0 && <small>{reportedConversations.filter((conversation) => conversation.report?.status === 'open').length}</small>}
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="admin-sidebar-bottom">
          <Link to="/admin/listings" className="admin-create-listing" onClick={() => setMenuOpen(false)}><Package size={16} /> Manage product listings</Link>
          <div className="admin-account-card">
            <span className="admin-avatar">AD</span>
            <span><strong>Demo Administrator</strong><small>Simulated admin role</small></span>
            <button type="button" aria-label="Log out of admin portal" onClick={handleLogout}><LogOut size={16} /></button>
          </div>
        </div>
      </aside>

      {menuOpen && <button className="admin-sidebar-scrim" type="button" aria-label="Close admin navigation" onClick={() => setMenuOpen(false)} />}
      <div className="admin-workspace">
        <header className="admin-topbar">
          <button className="admin-mobile-menu" type="button" aria-label="Open admin navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X size={20} /> : <Menu size={20} />}</button>
          <Link className="admin-back-market" to="/"><ArrowRight className="admin-back-arrow" size={16} /> Back to Marketplace</Link>
          <div className="admin-topbar-actions">
            <span className="admin-role-pill"><ShieldCheck size={15} /> UPES admin demo</span>
            <button className="admin-notification-button" type="button" aria-label="Show demo admin notifications" onClick={() => showNotice('You are viewing sample administration data.')}><Bell size={17} /></button>
            <button className="admin-logout-top" type="button" onClick={handleLogout}><LogOut size={15} /><span>Log out</span></button>
          </div>
        </header>

        <main className="admin-content">
          <div className="admin-content-inner">
            <header className="admin-page-heading">
              <div>
                <span className="admin-eyebrow"><span /> DEMONSTRATION ADMIN CONSOLE · UPES DEHRADUN</span>
                <h1>{currentSection === 'overview' ? 'CampusLoop Administration' : currentTitle}</h1>
                <p>{currentSection === 'overview' ? 'A sample operations view for the Bidholi and Kandoli campuses.' : `Review and manage ${currentTitle.toLowerCase()} using local demonstration data.`}</p>
              </div>
              <div className="admin-page-actions">
                <span className="admin-sample-label"><ShieldCheck size={14} /> Sample data only</span>
                <button className="admin-button admin-button-light" type="button" onClick={exportAuditLog}><Download size={15} /> Export audit log</button>
              </div>
            </header>

            {currentSection === 'overview' && (
              <>
                <div className="admin-demo-banner"><InfoIcon /> All figures, activity, profiles, and financial information are local demonstration data. No real identity checks, rentals, payments, or deposits are processed.</div>
                <section className="admin-kpi-grid" aria-label="Demonstration admin statistics">
                  <AdminMetric icon={<Users size={18} />} label="Sample registered students" value="4,820" sub="Demonstration accounts" />
                  <AdminMetric icon={<BadgeCheck size={18} />} label="Sample verified students" value="4,280" sub="Illustrative count" />
                  <AdminMetric icon={<Package size={18} />} label="Demo active listings" value={String(products.filter((product) => !pausedListings.includes(product.id)).length)} sub="Shared marketplace catalogue" />
                  <AdminMetric icon={<CheckCircle2 size={18} />} label="Completed demo rentals" value={String(demoBookings.filter((booking) => booking.status === 'completed').length)} sub="Shared booking store" />
                  <AdminMetric icon={<ShoppingBag size={18} />} label="Completed demo rental GMV" value={formatRupees(completedGmv)} sub="Settled rental charges only" />
                  <AdminMetric icon={<CircleDollarSign size={18} />} label="Recorded demo commission" value={formatRupees(commissionRevenue)} sub="From completed rental settlements" />
                  <AdminMetric icon={<CircleDollarSign size={18} />} label="Outstanding demo deposits" value={formatRupees(outstandingDeposits)} sub="Refundable · not revenue" />
                </section>

                <div className="admin-overview-grid">
                  <AdminPanel className="admin-queue-panel">
                    <AdminPanelHeading title="Pending student verification" description="Sample university email requests awaiting simulated review." action={<Link to="/admin/verifications">View all <ArrowRight size={14} /></Link>} />
                    <div className="admin-queue-list">
                      {verificationQueue.filter((request) => request.status === 'Pending').slice(0, 3).map((request) => (
                        <article className="admin-queue-item" key={request.id}>
                          <span className="admin-person-avatar">{request.name.split(' ').map((part) => part[0]).join('')}</span>
                          <div className="admin-queue-person"><strong>{request.name}</strong><span>{request.email}</span><small>{request.program} · {request.campus} campus</small></div>
                          <button className="admin-button admin-button-dark" type="button" onClick={() => decideVerification(request, 'Verified')}>Verify demo</button>
                        </article>
                      ))}
                      {!verificationQueue.some((request) => request.status === 'Pending') && <AdminEmptyState />}
                    </div>
                    <div className="admin-panel-footnote"><ShieldCheck size={14} /> Email domain is checked by the demo registration form; no student identity documents are collected.</div>
                  </AdminPanel>

                  <AdminPanel className="admin-category-panel">
                    <AdminPanelHeading title="Category demand ledger" description="Sample active listing distribution by category." action={<span className="admin-inline-sample">Sample</span>} />
                    <div className="admin-chart admin-category-chart">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={categoryPerformance} margin={{ top: 6, right: 4, left: -20, bottom: 20 }}>
                          <CartesianGrid stroke="#707978" strokeDasharray="3 5" opacity={0.18} vertical={false} />
                          <XAxis dataKey="category" axisLine={false} tickLine={false} tick={{ fill: '#59615e', fontSize: 10 }} interval={0} angle={-18} textAnchor="end" height={42} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fill: '#59615e', fontSize: 10 }} />
                          <Tooltip />
                          <Bar dataKey="active" name="Sample active listings" fill="#073b3a" radius={[5, 5, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </AdminPanel>
                </div>

                <div className="admin-bottom-grid">
                  <AdminPanel>
                    <AdminPanelHeading title="Revenue overview" description="Completed rental GMV and recorded commission from shared settlement transactions · deposits excluded." action={<Link to="/admin/analytics">View analytics <ArrowRight size={14} /></Link>} />
                    <div className="admin-chart admin-revenue-chart">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={monthlyRevenue} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}>
                          <defs><linearGradient id="adminRevenueFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#073b3a" stopOpacity={0.26} /><stop offset="100%" stopColor="#073b3a" stopOpacity={0.02} /></linearGradient></defs>
                          <CartesianGrid stroke="#707978" strokeDasharray="3 5" opacity={0.18} vertical={false} />
                          <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#59615e', fontSize: 11 }} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fill: '#59615e', fontSize: 10 }} tickFormatter={(value) => `₹${Math.round(Number(value) / 1000)}k`} width={42} />
                          <Tooltip formatter={(value) => [formatRupees(Number(value)), 'Recorded demo platform revenue']} />
                          <Area type="monotone" dataKey="commission" name="Recorded demo commission" stroke="#073b3a" strokeWidth={2.5} fill="url(#adminRevenueFill)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </AdminPanel>
                  <AdminPanel className="admin-handover-panel">
                    <AdminPanelHeading title="Campus handover locations" description="Sample UPES Dehradun pickup activity." action={<MapPin size={18} />} />
                    <div className="admin-handover-map"><div className="admin-map-grid" /><span className="admin-map-pin admin-map-pin-one"><MapPin size={16} /></span><span className="admin-map-pin admin-map-pin-two"><MapPin size={16} /></span><strong>UPES Dehradun · Sample map</strong><small>Illustrative campus area</small></div>
                    <div className="admin-location-list">{handoverSpots.map((spot) => <div key={spot.name}><span>{spot.name}</span><strong>{spot.share}%</strong><i><b style={{ width: `${spot.share}%` }} /></i></div>)}</div>
                  </AdminPanel>
                </div>
              </>
            )}

            {currentSection === 'verifications' && (
              <AdminPanel>
                <AdminPanelHeading title="Student identity approvals" description="All profiles and decisions are sample data; do not upload real identity documents." action={<span className="admin-inline-sample">UPES student domain: @{UPES_STUDENT_EMAIL_DOMAIN}</span>} />
                <AdminSearchTools query={query} onQueryChange={setQuery} status={statusFilter} onStatusChange={setStatusFilter} statuses={sectionStatuses} />
                <div className="admin-table-scroll"><table className="admin-table">
                  <thead><tr><th>Student</th><th>Demo university email</th><th>Program &amp; campus</th><th>Status</th><th>Actions</th></tr></thead>
                  <tbody>{visibleVerifications.map((request) => <tr key={request.id}><td><strong>{request.name}</strong><small>{request.id}</small></td><td>{request.email}</td><td>{request.program}<small>{request.campus} · UPES Dehradun</small></td><td><StatusBadge>{request.status}</StatusBadge></td><td className="admin-table-actions">{request.status === 'Pending' ? <><button type="button" className="admin-button admin-button-light" onClick={() => showNotice(`Clarification requested for ${request.name}'s sample record.`)}>Clarify</button><button type="button" className="admin-button admin-button-dark" onClick={() => decideVerification(request, 'Verified')}>Verify</button><button type="button" className="admin-button admin-button-danger" onClick={() => decideVerification(request, 'Declined')}>Decline</button></> : <button type="button" className="admin-button admin-button-light" onClick={() => showNotice('Sample verification record opened.')}>View record</button>}</td></tr>)}</tbody>
                </table>{visibleVerifications.length === 0 && <AdminEmptyState />}</div>
              </AdminPanel>
            )}

            {currentSection === 'users' && (
              <AdminPanel>
                <AdminPanelHeading title="User management" description="Search and update the status of sample student accounts." action={<span className="admin-inline-sample">{users.length} sample records</span>} />
                <AdminSearchTools query={query} onQueryChange={setQuery} status={statusFilter} onStatusChange={setStatusFilter} statuses={sectionStatuses} />
                <div className="admin-table-scroll"><table className="admin-table">
                  <thead><tr><th>Student account</th><th>University email</th><th>Campus</th><th>Joined · sample</th><th>Role</th><th>Status / action</th></tr></thead>
                  <tbody>{visibleUsers.map((user) => <tr key={user.id}><td><strong>{user.name}</strong><small>{user.id}</small></td><td>{user.email}</td><td>{user.campus} · UPES</td><td>{user.joined}</td><td><span className="admin-role-tag">Student</span></td><td className="admin-table-actions"><StatusBadge>{user.status}</StatusBadge><button type="button" className={`admin-button ${user.status === 'Suspended' ? 'admin-button-dark' : 'admin-button-light'}`} onClick={() => toggleUser(user)}>{user.status === 'Suspended' ? 'Restore' : 'Suspend'}</button></td></tr>)}</tbody>
                </table>{visibleUsers.length === 0 && <AdminEmptyState />}</div>
                <p className="admin-panel-footnote"><ShieldCheck size={14} /> Student registration cannot assign admin privileges. The demo admin session uses a separate route and role store.</p>
              </AdminPanel>
            )}

            {currentSection === 'listings' && (
              <AdminPanel>
                <AdminPanelHeading title="Product listing management" description="Pause or resume listings in this local demo view. No marketplace records are sent to a server." action={<span className="admin-inline-sample">{products.length} catalogue items</span>} />
                <AdminSearchTools query={query} onQueryChange={setQuery} status={statusFilter} onStatusChange={setStatusFilter} statuses={sectionStatuses} />
                <div className="admin-table-scroll"><table className="admin-table">
                  <thead><tr><th>Listing</th><th>Owner</th><th>Category</th><th>Rental price</th><th>Deposit</th><th>Status / action</th></tr></thead>
                  <tbody>{visibleProducts.map((product) => {
                    const isPaused = pausedListings.includes(product.id)
                    return <tr key={product.id}><td><strong>{product.name}</strong><small>{product.id}</small></td><td>{product.owner}<small>{product.location}</small></td><td>{product.categoryLabel ?? product.category}</td><td>{formatRupees(product.dailyPrice)} / day</td><td>{product.deposit}<small>Refundable · not revenue</small></td><td className="admin-table-actions"><StatusBadge>{isPaused ? 'Paused' : 'Active'}</StatusBadge><button type="button" className="admin-button admin-button-light" onClick={() => toggleListing(product.id)}>{isPaused ? <><Play size={13} /> Resume</> : <><Pause size={13} /> Pause</>}</button><Link className="admin-button admin-button-light" to={`/product/${product.id}`}>View</Link></td></tr>
                  })}</tbody>
                </table>{visibleProducts.length === 0 && <AdminEmptyState />}</div>
              </AdminPanel>
            )}

            {currentSection === 'bookings' && (
              <AdminPanel>
                <AdminPanelHeading title="Booking management" description="All local demonstration bookings from the shared lifecycle store. Deposits are displayed separately from rental amounts." action={<span className="admin-inline-sample">{bookings.length} demo bookings</span>} />
                <div className="admin-booking-filter" role="group" aria-label="Booking records">
                  {(['All Orders', 'Action Required'] as const).map((filter) => <button key={filter} type="button" className={activeBookingFilter === filter ? 'active' : ''} onClick={() => setActiveBookingFilter(filter)}>{filter} {filter === 'Action Required' && `(${bookings.filter((booking) => booking.actionRequired).length})`}</button>)}
                </div>
                <AdminSearchTools query={query} onQueryChange={setQuery} status={statusFilter} onStatusChange={setStatusFilter} statuses={sectionStatuses} />
                <div className="admin-table-scroll"><table className="admin-table">
                  <thead><tr><th>Booking / item</th><th>Renter ↔ lender</th><th>Rental charge</th><th>Refundable deposit</th><th>Rental dates</th><th>Status / payment</th></tr></thead>
                  <tbody>{visibleBookings.map((booking) => {
                    const record = demoBookings.find((item) => item.id === booking.bookingId)
                    return <tr key={booking.id}><td><strong>{booking.product}</strong><small>{booking.id}</small></td><td>{booking.renter}<small>Renter · {booking.lender} lender</small></td><td>{formatRupees(booking.rentalAmount)}<small>Rental charge · commission snapshot {record?.commissionPercent ?? commissionPercent}%</small></td><td>{formatRupees(booking.deposit)}<small>Refundable · not revenue</small></td><td>{booking.date}</td><td className="admin-table-actions"><StatusBadge>{booking.status}</StatusBadge><small>{record?.paymentStatus.replace(/_/g, ' ') ?? 'No payment record'}</small></td></tr>
                  })}</tbody>
                </table>{visibleBookings.length === 0 && <AdminEmptyState />}</div>
              </AdminPanel>
            )}

            {currentSection === 'reports' && (
              <AdminPanel>
                <AdminPanelHeading title="Reported listings" description="Review sample listing reports. Actions update only this page's demonstration state." action={<span className="admin-inline-sample">{reports.filter((report) => report.status === 'Open').length} open reports</span>} />
                <AdminSearchTools query={query} onQueryChange={setQuery} status={statusFilter} onStatusChange={setStatusFilter} statuses={sectionStatuses} />
                <div className="admin-table-scroll"><table className="admin-table">
                  <thead><tr><th>Report / listing</th><th>Reported by</th><th>Reason</th><th>Received · sample</th><th>Status / action</th></tr></thead>
                  <tbody>{visibleReports.map((report) => <tr key={report.id}><td><strong>{report.product}</strong><small>{report.id}</small></td><td>{report.reporter}<small>Sample UPES student</small></td><td>{report.reason}</td><td>{report.reported}</td><td className="admin-table-actions"><StatusBadge>{report.status}</StatusBadge><button type="button" className="admin-button admin-button-dark" onClick={() => reviewReport(report)}>{report.status === 'Reviewed' ? 'Reopen' : 'Mark reviewed'}</button></td></tr>)}</tbody>
                </table>{visibleReports.length === 0 && <AdminEmptyState />}</div>
              </AdminPanel>
            )}

            {currentSection === 'messages' && (
              <AdminPanel>
                <AdminPanelHeading
                  title="Reported conversations"
                  description="Review conversations reported by students. Messages and reports exist only in this browser's demonstration storage."
                  action={<span className="admin-inline-sample">{reportedConversations.filter((conversation) => conversation.report?.status === 'open').length} open reports</span>}
                />
                <AdminSearchTools query={query} onQueryChange={setQuery} status={statusFilter} onStatusChange={setStatusFilter} statuses={sectionStatuses} />
                <div className="admin-table-scroll"><table className="admin-table">
                  <thead><tr><th>Conversation / listing</th><th>Participants</th><th>Reported by</th><th>Reason</th><th>Received · local</th><th>Status / action</th></tr></thead>
                  <tbody>{visibleConversationReports.map((conversation) => {
                    const report = conversation.report
                    if (!report) return null
                    const status = report.status === 'open' ? 'Open' : 'Reviewed'
                    const reporter = conversation.participants.find((participant) => participant.email.toLowerCase() === report.reportedBy.toLowerCase())
                    const latestMessage = conversation.messages[conversation.messages.length - 1]
                    return <tr key={conversation.id}>
                      <td><strong>{conversation.product.name}</strong><small>{conversation.id} · {latestMessage ? latestMessage.body.slice(0, 60) : 'No messages'}</small></td>
                      <td>{conversation.participants.map((participant) => participant.fullName).join(' ↔ ')}<small>UPES student demo accounts</small></td>
                      <td>{reporter?.fullName ?? report.reportedBy}<small>{report.reportedBy}</small></td>
                      <td>{report.reason}</td>
                      <td>{new Date(report.createdAt).toLocaleString('en-IN')}</td>
                      <td className="admin-table-actions"><StatusBadge>{status}</StatusBadge><button type="button" className="admin-button admin-button-dark" disabled={status === 'Reviewed'} onClick={() => reviewConversationReport(conversation.id)}>{status === 'Reviewed' ? 'Reviewed' : 'Mark reviewed'}</button></td>
                    </tr>
                  })}</tbody>
                </table>{visibleConversationReports.length === 0 && <AdminEmptyState />}</div>
                <p className="admin-panel-footnote"><ShieldCheck size={14} /> This frontend-only admin review is for demonstration and does not provide production moderation or security.</p>
              </AdminPanel>
            )}

            {currentSection === 'disputes' && (
              <AdminPanel>
                <AdminPanelHeading title="Dispute management" description="Disputes from the shared booking store. Resolving a case records only simulated financial transactions." action={<span className="admin-inline-sample">{disputes.length} open demo cases</span>} />
                <AdminSearchTools query={query} onQueryChange={setQuery} status={statusFilter} onStatusChange={setStatusFilter} statuses={sectionStatuses} />
                <div className="admin-table-scroll"><table className="admin-table">
                  <thead><tr><th>Case / listing</th><th>Renter ↔ lender</th><th>Reason</th><th>Deposit shown</th><th>Resolution</th></tr></thead>
                  <tbody>{visibleDisputes.map((dispute) => <tr key={dispute.id}><td><strong>{dispute.product}</strong><small>{dispute.id}</small></td><td>{dispute.renter}<small>Renter · {dispute.lender} lender</small></td><td>{dispute.reason}</td><td>{formatRupees(dispute.amount)}<small>Refundable · excluded from revenue</small></td><td className="admin-table-actions"><StatusBadge>{dispute.status}</StatusBadge><button type="button" className="admin-button admin-button-dark" onClick={() => resolveDemoDispute(dispute, 'complete')}>Complete &amp; refund deposit</button><button type="button" className="admin-button admin-button-danger" onClick={() => resolveDemoDispute(dispute, 'refund')}>Full refund</button></td></tr>)}</tbody>
                </table>{visibleDisputes.length === 0 && <AdminEmptyState />}</div>
                <p className="admin-panel-footnote"><ShieldCheck size={14} /> Demo admin actions affect local booking records only and are not real escrow decisions.</p>
              </AdminPanel>
            )}

            {currentSection === 'transactions' && (
              <AdminPanel>
                <AdminPanelHeading title="Transaction history" description="Shared local transaction ledger, including simulated payments, refunds, and lender settlements." action={<button type="button" className="admin-inline-action" onClick={exportAuditLog}><Download size={14} /> Export demo CSV</button>} />
                <AdminSearchTools query={query} onQueryChange={setQuery} status={statusFilter} onStatusChange={setStatusFilter} statuses={sectionStatuses} />
                <div className="admin-table-scroll"><table className="admin-table">
                  <thead><tr><th>Transaction / booking</th><th>Item &amp; participants</th><th>Transaction amount</th><th>Rental charge</th><th>Commission snapshot</th><th>Refundable deposit</th><th>Type / status</th></tr></thead>
                  <tbody>{visibleTransactions.map((transaction) => {
                    const booking = demoBookings.find((item) => item.id === transaction.bookingId)
                    const status = `${transaction.type} · ${transaction.status.replace(/_/g, ' ')}`
                    return <tr key={transaction.id}><td><strong>{transaction.id}</strong><small>{transaction.bookingId} · {new Date(transaction.createdAt).toLocaleString('en-IN')}</small></td><td>{transaction.productName}<small>{transaction.studentEmail} ↔ {transaction.lenderEmail || 'Sample lender'}</small></td><td>{formatRupees(transaction.amount)}</td><td>{formatRupees(transaction.rentalCharge)}</td><td>{formatRupees(transaction.commissionAmount)}<small>{booking?.commissionPercent ?? commissionPercent}% snapshot · revenue only on settlement</small></td><td>{formatRupees(transaction.deposit)}<small>Refunded: {formatRupees(transaction.depositRefunded)} · not revenue</small></td><td><StatusBadge>{status}</StatusBadge></td></tr>
                  })}</tbody>
                </table>{visibleTransactions.length === 0 && <AdminEmptyState />}</div>
                <p className="admin-panel-footnote"><CircleDollarSign size={14} /> Commission revenue totals only completed settlement records. Refundable security deposits are never included.</p>
              </AdminPanel>
            )}

            {currentSection === 'analytics' && (
              <div className="admin-analytics-grid">
                <AdminPanel className="admin-analytics-wide">
                  <AdminPanelHeading title="Revenue analytics" description="Completed rental GMV and commission from shared simulated settlement transactions." action={<span className="admin-inline-sample">Demo · INR</span>} />
                  <div className="admin-chart admin-analytics-chart">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={monthlyRevenue} margin={{ top: 14, right: 12, left: 0, bottom: 0 }}>
                        <defs><linearGradient id="adminGmvFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#4d6716" stopOpacity={0.2} /><stop offset="100%" stopColor="#4d6716" stopOpacity={0.015} /></linearGradient></defs>
                        <CartesianGrid stroke="#707978" strokeDasharray="3 5" opacity={0.18} vertical={false} />
                        <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#59615e', fontSize: 12 }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fill: '#59615e', fontSize: 11 }} tickFormatter={(value) => `₹${Math.round(Number(value) / 1000)}k`} width={48} />
                        <Tooltip formatter={(value, name) => [formatRupees(Number(value)), name === 'commission' ? 'Recorded demo platform revenue' : 'Completed demo rental GMV']} />
                        <Area type="monotone" dataKey="rentalGross" name="Completed demo GMV" stroke="#4d6716" strokeWidth={2} fill="url(#adminGmvFill)" />
                        <Area type="monotone" dataKey="commission" name="Recorded demo commission" stroke="#073b3a" strokeWidth={2.5} fill="transparent" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="admin-analytics-legend"><span><i className="gmv" /> Completed demo rental GMV</span><span><i className="commission" /> Recorded demo commission</span><span>Deposits excluded</span></div>
                </AdminPanel>
                <AdminPanel>
                  <AdminPanelHeading title="Category performance" description="Sample active listing distribution across campus categories." action={<BarChart3 size={18} />} />
                  <div className="admin-category-rows">{categoryPerformance.map((category) => <div key={category.category}><span>{category.category}</span><strong>{category.active} <small>sample</small></strong><i><b style={{ width: `${category.active / 289 * 100}%` }} /></i></div>)}</div>
                </AdminPanel>
                <AdminPanel>
                  <AdminPanelHeading title="Shared ledger summary" description="GMV includes completed rental charges only, not refundable deposits." action={<TrendingUp size={18} />} />
                  <div className="admin-revenue-summary"><span>Completed rental GMV <strong>{formatRupees(completedGmv)}</strong></span><span>Recorded commission revenue <strong>{formatRupees(commissionRevenue)}</strong></span><span>Outstanding refundable deposits <strong>{formatRupees(outstandingDeposits)}</strong></span><span>Listing fees <strong>₹0 · free</strong></span></div>
                </AdminPanel>
                <AdminPanel>
                  <AdminPanelHeading title="Platform settings" description="Commission rate used in demonstration calculations." action={<Settings size={18} />} />
                  <label className="admin-setting-field"><span>Demonstration platform commission</span><select value={commissionPercent} onChange={(event) => setCommissionPercent(Number(event.target.value))}><option value={3}>3%</option><option value={4}>4%</option><option value={5}>5% · default</option></select></label>
                  <p className="admin-panel-footnote">Rate changes are saved in local demo settings and do not affect real transactions.</p>
                </AdminPanel>
              </div>
            )}

            {currentSection === 'settings' && (
              <div className="admin-settings-grid">
                <AdminPanel>
                  <AdminPanelHeading title="Commission settings" description="Configure the demonstration platform fee for rental charges." action={<Settings size={18} />} />
                  <label className="admin-setting-field"><span>Platform commission rate</span><select value={commissionPercent} onChange={(event) => { setCommissionPercent(Number(event.target.value)); showNotice(`Demo commission set to ${event.target.value}%.`) }}><option value={3}>3%</option><option value={4}>4%</option><option value={5}>5% · default</option></select></label>
                  <div className="admin-commission-example"><div><span>Example rental price</span><strong>₹500</strong></div><div><span>Platform commission ({commissionPercent}%)</span><strong>{formatRupees(500 * commissionPercent / 100)}</strong></div><div><span>Lender earnings</span><strong>{formatRupees(500 - 500 * commissionPercent / 100)}</strong></div></div>
                  <p className="admin-panel-footnote"><CircleDollarSign size={14} /> Listings are free. Refundable deposits are not commissionable revenue.</p>
                </AdminPanel>
                <AdminPanel>
                  <AdminPanelHeading title="Demonstration controls" description="Local-only settings for the UPES Dehradun sample portal." action={<ShieldCheck size={18} />} />
                  <div className="admin-setting-list">
                    <div><span><strong>Campus</strong><small>Current demonstration node</small></span><b>UPES Dehradun</b></div>
                    <div><span><strong>Student email domain</strong><small>Case-insensitive match</small></span><b>@{UPES_STUDENT_EMAIL_DOMAIN}</b></div>
                    <div><span><strong>Currency</strong><small>All financial values</small></span><b>Indian rupees (₹)</b></div>
                    <div><span><strong>Listing charge</strong><small>No demo fee for creating a listing</small></span><b>Free</b></div>
                  </div>
                </AdminPanel>
                <AdminPanel className="admin-access-note">
                  <ShieldCheck size={20} />
                  <div><strong>Simulated admin access</strong><p>This panel is protected only by frontend demo state. It is not production authentication or authorization; use a trusted backend before handling real user or payment data.</p></div>
                </AdminPanel>
              </div>
            )}

            <div className="admin-content-footer"><span><ShieldCheck size={14} /> Demonstration admin portal · UPES Dehradun</span><span>Sample data only · No live student records or payments</span></div>
          </div>
        </main>
      </div>
      {notice && <div className="toast-message admin-toast" role="status"><Check size={17} />{notice}</div>}
    </div>
  )
}

function AdminMetric({ icon, label, value, sub }: { icon: ReactNode; label: string; value: string; sub: string }) {
  return <article className="admin-kpi-card"><div className="admin-kpi-label"><span>{label}</span><i>{icon}</i></div><strong>{value}</strong><small>{sub}</small><span className="admin-kpi-sample">Demo metric</span></article>
}

function AdminPanelHeading({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="admin-panel-heading"><div><h2>{title}</h2><p>{description}</p></div>{action && <div className="admin-panel-heading-action">{action}</div>}</div>
}

function InfoIcon() {
  return <span className="admin-info-icon"><FileText size={16} /></span>
}
