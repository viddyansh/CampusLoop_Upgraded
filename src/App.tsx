import { useEffect, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Footer from './components/Footer'
import Navbar from './components/Navbar'
import AdminLoginPage from './pages/AdminLoginPage'
import AdminPage from './pages/AdminPage'
import AuthPage from './pages/AuthPage'
import BookingSuccessPage from './pages/BookingSuccessPage'
import CheckoutPage from './pages/CheckoutPage'
import DashboardPage from './pages/DashboardPage'
import ExplorePage from './pages/ExplorePage'
import LandingPage from './pages/LandingPage'
import ListItemPage from './pages/ListItemPage'
import MessagesPage from './pages/MessagesPage'
import NotificationsPage from './pages/NotificationsPage'
import ProductDetailsPage from './pages/ProductDetailsPage'
import RentalDetailPage from './pages/RentalDetailPage'
import RentalBookingPage from './pages/RentalBookingPage'
import TransactionsPage from './pages/TransactionsPage'
import VerifyPage from './pages/VerifyPage'
import { useStudentSession } from './store/studentSession'
import { useProductStore } from './store/products'
import { usePlatformSettings } from './store/platformSettings'
import { useWishlistStore } from './store/wishlist'
import { useMarketplaceStats } from './store/marketplaceStats'
import './App.css'
import './RentalFlow.css'

function ProtectedRoute({ children }: { children: ReactNode }) {
  const student = useStudentSession((state) => state.student)
  const authLoading = useStudentSession((state) => state.authLoading)
  const location = useLocation()
  if (authLoading) return <div className="database-loading" role="status">Restoring your secure session…</div>
  if (student?.accountStatus === 'suspended') {
    return <main className="database-state"><h1>Account access suspended</h1><p>Contact CampusLoop support for assistance.</p></main>
  }
  return student?.role === 'student'
    ? children
    : <Navigate to="/login" replace state={{ from: location }} />
}

function ProtectedAdminRoute({ children }: { children: ReactNode }) {
  const student = useStudentSession((state) => state.student)
  const authLoading = useStudentSession((state) => state.authLoading)
  const location = useLocation()
  if (authLoading) return <div className="database-loading" role="status">Restoring your secure session…</div>
  if (student?.accountStatus === 'suspended') {
    return <main className="database-state"><h1>Account access suspended</h1><p>Contact CampusLoop support for assistance.</p></main>
  }
  return student?.role === 'admin'
    ? children
    : <Navigate to="/admin/login" replace state={{ from: location }} />
}

function AppBootstrap() {
  const initializeAuth = useStudentSession((state) => state.initializeAuth)
  const refreshProducts = useProductStore((state) => state.refresh)
  const refreshCommission = usePlatformSettings((state) => state.refresh)
  const refreshMarketplaceStats = useMarketplaceStats((state) => state.refresh)
  const studentId = useStudentSession((state) => state.student?.id)
  const loadWishlist = useWishlistStore((state) => state.load)
  const clearWishlist = useWishlistStore((state) => state.clear)

  useEffect(() => {
    const unsubscribe = initializeAuth()
    void refreshProducts().catch(() => undefined)
    void refreshCommission().catch(() => undefined)
    void refreshMarketplaceStats().catch(() => undefined)
    return unsubscribe
  }, [initializeAuth, refreshProducts, refreshCommission, refreshMarketplaceStats])

  useEffect(() => {
    if (studentId) {
      void loadWishlist(studentId).catch(() => undefined)
    } else {
      clearWishlist()
    }
  }, [clearWishlist, loadWishlist, studentId])

  return null
}

function ScrollToTop() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (hash) {
      document.querySelector(hash)?.scrollIntoView()
    } else {
      window.scrollTo(0, 0)
    }
  }, [pathname, hash])

  return null
}

function AppRoutes() {
  const location = useLocation()
  const isAdminRoute = location.pathname.startsWith('/admin')

  return (
    <>
      <AppBootstrap />
      <ScrollToTop />
      {!isAdminRoute && <Navbar />}
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/product/:id" element={<ProductDetailsPage />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route path="/verify" element={<VerifyPage />} />
        <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/list-item" element={<ProtectedRoute><ListItemPage /></ProtectedRoute>} />
        <Route path="/booking/:productId" element={<ProtectedRoute><RentalBookingPage /></ProtectedRoute>} />
        <Route path="/checkout/:bookingId" element={<ProtectedRoute><CheckoutPage /></ProtectedRoute>} />
        <Route path="/booking-success/:bookingId" element={<ProtectedRoute><BookingSuccessPage /></ProtectedRoute>} />
        <Route path="/rental/:bookingId" element={<ProtectedRoute><RentalDetailPage /></ProtectedRoute>} />
        <Route path="/transactions" element={<ProtectedRoute><TransactionsPage /></ProtectedRoute>} />
        <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
        <Route path="/messages" element={<ProtectedRoute><MessagesPage /></ProtectedRoute>} />
        <Route path="/messages/:conversationId" element={<ProtectedRoute><MessagesPage /></ProtectedRoute>} />
        <Route path="/my-listings" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/my-bookings" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/wishlist" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin" element={<ProtectedAdminRoute><AdminPage /></ProtectedAdminRoute>} />
        <Route path="/admin/:section" element={<ProtectedAdminRoute><AdminPage /></ProtectedAdminRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {!isAdminRoute && <Footer />}
    </>
  )
}

function App() {
  return <BrowserRouter><AppRoutes /></BrowserRouter>
}

export default App
