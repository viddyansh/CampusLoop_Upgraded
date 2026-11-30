import { Link } from 'react-router-dom'
import { ArrowLeft, Bell, Check, CheckCheck } from 'lucide-react'
import { useBookingStore } from '../store/bookings'
import { useStudentSession } from '../store/studentSession'

export default function NotificationsPage() {
  const student = useStudentSession((state) => state.student)
  const notifications = useBookingStore((state) => state.notifications)
  const markNotificationRead = useBookingStore((state) => state.markNotificationRead)
  const markAllNotificationsRead = useBookingStore((state) => state.markAllNotificationsRead)
  const email = student?.email ?? ''
  const visibleNotifications = notifications
    .filter((notification) => notification.recipientEmail.toLowerCase() === email.toLowerCase())
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
  const unreadCount = visibleNotifications.filter((notification) => !notification.readAt).length

  return (
    <main className="rental-flow-page">
      <div className="rental-flow-container">
        <Link className="rental-back-link" to="/dashboard"><ArrowLeft size={16} /> Back to dashboard</Link>
        <header className="rental-flow-heading">
          <div><span className="rental-flow-eyebrow"><Bell size={14} /> UPES Dehradun · Local alerts</span><h1>Notifications</h1><p>Updates for your simulated bookings, pickups, returns, and refunds.</p></div>
          {unreadCount > 0 && <button className="button button-light" type="button" onClick={() => markAllNotificationsRead(email)}><CheckCheck size={16} /> Mark all read</button>}
        </header>
        <section className="rental-flow-card">
          <div className="rental-card-heading"><div><span><Bell size={15} /></span><div><h2>Recent notifications</h2><p>Stored locally with your demonstration booking data.</p></div></div><span className="sample-pill">{unreadCount} unread</span></div>
          {visibleNotifications.length ? (
            <div className="rental-notification-list">
              {visibleNotifications.map((notification) => (
                <article className={!notification.readAt ? 'is-unread' : ''} key={notification.id}>
                  <span className="rental-notification-icon"><Bell size={16} /></span>
                  <div><strong>{notification.type.replace(/_/g, ' ')}</strong><p>{notification.message}</p><small>{new Date(notification.createdAt).toLocaleString('en-IN')}</small></div>
                  <div className="rental-notification-actions">
                    <Link className="button button-light" to={`/rental/${notification.bookingId}`}>View rental</Link>
                    {!notification.readAt && <button className="rental-icon-button" type="button" aria-label="Mark notification as read" onClick={() => markNotificationRead(notification.id, email)}><Check size={15} /></button>}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rental-flow-empty"><Bell size={26} /><h2>You’re all caught up</h2><p>Booking requests, reminders, and lifecycle updates will appear here.</p><Link className="button button-dark" to="/explore">Explore rentals</Link></div>
          )}
          <p className="rental-form-hint">Notifications are local demo messages. They are not sent by email, SMS, or push services.</p>
        </section>
      </div>
    </main>
  )
}
