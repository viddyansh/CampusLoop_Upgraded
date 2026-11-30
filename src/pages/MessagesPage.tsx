import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  BadgeCheck,
  Bell,
  CalendarDays,
  Check,
  CheckCheck,
  CircleHelp,
  Flag,
  Image,
  LockKeyhole,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Package,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react'
import { formatRupees } from '../data/products'
import { useBookingStore, type RentalBooking } from '../store/bookings'
import {
  getConversationUnreadCount,
  getUnreadMessageCount,
  MAX_MESSAGE_LENGTH,
  useMessageStore,
  type ConversationParticipant,
  type MessageConversation,
} from '../store/messages'
import { useProductStore } from '../store/products'
import { useStudentSession } from '../store/studentSession'
import { bookingStatusLabels, formatBookingDate } from '../utils/booking'
import { createConversationContext } from '../utils/messaging'
import './Messaging.css'

type ConversationFilter = 'all' | 'unread' | 'bookings'
type ConfirmationDialog = 'report' | 'block' | 'unblock' | null

function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] ?? '').join('').toUpperCase() || 'UP'
}

function formatMessageTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const isToday = date.toDateString() === new Date().toDateString()
  const time = date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
  return isToday ? time : `${date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · ${time}`
}

function Avatar({ participant, size = 'regular' }: { participant?: ConversationParticipant; size?: 'regular' | 'small' }) {
  const [failed, setFailed] = useState(false)
  return (
    <span className={`message-avatar message-avatar-${size}`}>
      {participant?.avatarUrl && !failed
        ? <img src={participant.avatarUrl} alt={`${participant.fullName} profile`} onError={() => setFailed(true)} />
        : <span aria-label={`${participant?.fullName ?? 'Student'} initials`}>{initials(participant?.fullName ?? 'UPES student')}</span>}
    </span>
  )
}

function getPeer(conversation: MessageConversation, email: string): ConversationParticipant | undefined {
  return conversation.participants.find((participant) => participant.email.toLowerCase() !== email.toLowerCase())
}

function bookingSummary(booking: RentalBooking) {
  return `${bookingStatusLabels[booking.status]} · ${formatBookingDate(booking.startAt, booking.plan)} – ${formatBookingDate(booking.endAt, booking.plan)}`
}

export default function MessagesPage() {
  const student = useStudentSession((state) => state.student)
  const products = useProductStore((state) => state.products)
  const bookings = useBookingStore((state) => state.bookings)
  const conversations = useMessageStore((state) => state.conversations)
  const openConversation = useMessageStore((state) => state.openConversation)
  const sendMessage = useMessageStore((state) => state.sendMessage)
  const markConversationRead = useMessageStore((state) => state.markConversationRead)
  const blockUser = useMessageStore((state) => state.blockUser)
  const unblockUser = useMessageStore((state) => state.unblockUser)
  const reportConversation = useMessageStore((state) => state.reportConversation)
  const { conversationId } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const requestedProductId = searchParams.get('productId')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<ConversationFilter>('all')
  const [messageDraft, setMessageDraft] = useState('')
  const [notice, setNotice] = useState('')
  const [dialog, setDialog] = useState<ConfirmationDialog>(null)
  const [reportReason, setReportReason] = useState('')
  const threadBodyRef = useRef<HTMLDivElement>(null)

  const visibleConversations = useMemo(() => {
    if (!student) return []
    const normalizedEmail = student.email.toLowerCase()
    const normalizedQuery = query.trim().toLowerCase()
    return conversations
      .filter((conversation) => conversation.participants.some((participant) => participant.email.toLowerCase() === normalizedEmail))
      .filter((conversation) => {
        const peer = getPeer(conversation, student.email)
        const latestMessage = conversation.messages[conversation.messages.length - 1]
        const matchesQuery = !normalizedQuery || [
          peer?.fullName,
          peer?.email,
          conversation.product.name,
          latestMessage?.body,
        ].some((value) => value?.toLowerCase().includes(normalizedQuery))
        const matchesFilter = filter === 'all' ||
          (filter === 'unread' && getConversationUnreadCount(conversation, student.email) > 0) ||
          (filter === 'bookings' && conversation.bookingIds.length > 0)
        return matchesQuery && matchesFilter
      })
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
  }, [conversations, filter, query, student])

  const currentConversation = conversations.find((conversation) => conversation.id === conversationId)
  const canAccessCurrentConversation = Boolean(currentConversation && student &&
    currentConversation.participants.some((participant) => participant.email.toLowerCase() === student.email.toLowerCase()))
  const currentPeer = currentConversation && student ? getPeer(currentConversation, student.email) : undefined
  const relatedBookings = useMemo(() => {
    if (!currentConversation || !student) return []
    return bookings.filter((booking) =>
      currentConversation.bookingIds.includes(booking.id) &&
      [booking.studentEmail, booking.lenderEmail].some((email) => email.toLowerCase() === student.email.toLowerCase()),
    )
  }, [bookings, currentConversation, student])
  const unreadTotal = student ? getUnreadMessageCount(conversations, student.email) : 0
  const isBlockedByMe = Boolean(currentConversation && student &&
    currentConversation.blockedBy.some((email) => email.toLowerCase() === student.email.toLowerCase()))
  const isBlockedByPeer = Boolean(currentConversation && student &&
    currentConversation.blockedBy.some((email) => email.toLowerCase() !== student.email.toLowerCase()))
  const latestMessage = currentConversation?.messages[currentConversation.messages.length - 1]

  useEffect(() => {
    const threadBody = threadBodyRef.current
    if (threadBody) threadBody.scrollTo({ top: threadBody.scrollHeight, behavior: 'smooth' })
  }, [conversationId, latestMessage?.id])

  useEffect(() => {
    if (!requestedProductId || !student) return
    const product = products.find((item) => item.id === requestedProductId)
    if (!product) {
      setNotice('That listing is no longer available to message.')
      setSearchParams({}, { replace: true })
      return
    }
    const result = openConversation(createConversationContext(student, product))
    if (result.ok) {
      navigate(`/messages/${result.conversation.id}`, { replace: true })
      return
    }
    setNotice(result.reason === 'self_message'
      ? 'You cannot message yourself about your own listing.'
      : 'Could not open this conversation. Check that the listing and student account are valid.')
    setSearchParams({}, { replace: true })
  }, [navigate, openConversation, products, requestedProductId, setSearchParams, student])

  useEffect(() => {
    if (!student || !currentConversation || !canAccessCurrentConversation) return
    markConversationRead(currentConversation.id, student.email)
  }, [canAccessCurrentConversation, currentConversation, markConversationRead, student])

  useEffect(() => {
    if (conversationId && currentConversation && !canAccessCurrentConversation) {
      navigate('/messages', { replace: true })
    }
  }, [canAccessCurrentConversation, conversationId, currentConversation, navigate])

  if (!student) return <Navigate to="/login" replace />

  const setFeedback = (message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 4000)
  }

  const send = (body: string) => {
    if (!currentConversation || !student || !body.trim()) return
    const result = sendMessage(currentConversation.id, student.email, body)
    if (result.ok) {
      setMessageDraft('')
      setNotice('')
    } else {
      setFeedback(result.reason === 'conversation_blocked'
        ? 'Messaging is blocked in this conversation.'
        : result.reason === 'message_too_long'
          ? `Messages must be ${MAX_MESSAGE_LENGTH} characters or fewer.`
          : 'Message was not sent. Please check the text and try again.')
    }
  }

  const handleSend = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    send(messageDraft)
  }

  const handleDialogConfirm = () => {
    if (!student || !currentConversation) return
    if (dialog === 'report') {
      const result = reportConversation(currentConversation.id, student.email, reportReason)
      if (!result.ok) {
        setFeedback(result.reason === 'already_reported'
          ? 'This conversation already has an open report.'
          : result.reason === 'reason_too_short'
            ? 'Please provide at least 5 characters explaining the report.'
            : 'Could not submit this report.')
        return
      }
      setReportReason('')
      setFeedback('Conversation report submitted to the demonstration admin portal.')
    } else if (dialog === 'block') {
      const result = blockUser(currentConversation.id, student.email)
      if (!result.ok) setFeedback('Could not block this student.')
      else setFeedback('Student blocked in this local demonstration.')
    } else if (dialog === 'unblock') {
      const result = unblockUser(currentConversation.id, student.email)
      if (!result.ok) setFeedback('Could not unblock this student.')
      else setFeedback('Student unblocked in this local demonstration.')
    }
    setDialog(null)
  }

  const conversationList = (
    <aside className="messages-sidebar">
      <header className="messages-sidebar-heading">
        <div><span className="messages-eyebrow"><MessageCircle size={14} /> CAMPUS COMMUNITY</span><h1>Messages</h1></div>
        <span className="messages-demo-pill">Local demo</span>
      </header>
      <label className="messages-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search conversations..." aria-label="Search conversations" /></label>
      <div className="messages-filters" role="group" aria-label="Filter conversations">
        <button type="button" className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>All</button>
        <button type="button" className={filter === 'unread' ? 'active' : ''} onClick={() => setFilter('unread')}>Unread{unreadTotal > 0 && <span>{unreadTotal}</span>}</button>
        <button type="button" className={filter === 'bookings' ? 'active' : ''} onClick={() => setFilter('bookings')}>Bookings</button>
      </div>
      <div className="messages-conversation-list">
        {visibleConversations.map((conversation) => {
          const peer = getPeer(conversation, student.email)
          const latest = conversation.messages[conversation.messages.length - 1]
          const unread = getConversationUnreadCount(conversation, student.email)
          const selected = conversation.id === conversationId
          return (
            <Link
              key={conversation.id}
              className={`message-conversation-row${selected ? ' is-selected' : ''}`}
              to={`/messages/${conversation.id}`}
            >
              <Avatar participant={peer} />
              <span className="message-conversation-copy">
                <span className="message-conversation-title">
                  <strong>{peer?.fullName ?? 'UPES student'}</strong>
                  {peer?.verified && <BadgeCheck size={14} aria-label="Demonstration verified student" />}
                  <time>{latest ? formatMessageTime(latest.createdAt) : ''}</time>
                </span>
                <span className="message-conversation-product"><Package size={12} /> {conversation.product.name}</span>
                <span className="message-conversation-preview">{latest?.body ?? 'Start a conversation about this listing.'}</span>
              </span>
              {unread > 0 && <span className="message-unread-count" aria-label={`${unread} unread messages`}>{unread}</span>}
            </Link>
          )
        })}
        {!visibleConversations.length && (
          <div className="messages-list-empty">
            <MessageCircle size={22} />
            <strong>{query ? 'No matching conversations' : 'No conversations yet'}</strong>
            <span>Message a student from a marketplace listing to start a local chat.</span>
          </div>
        )}
      </div>
      <div className="messages-account-switch">
        <Avatar participant={student} />
        <div><strong>{student.fullName}</strong><small>{student.email}</small></div>
        <Link to="/profile" title="Switch demonstration student account" aria-label="Open profile to switch demonstration student account"><MoreHorizontal size={19} /></Link>
        <p>To test both sides, log out and verify as <strong>rohan.mehra@stu.upes.ac.in</strong> or <strong>priyansh.verma@stu.upes.ac.in</strong>. Demo OTP: 123456.</p>
      </div>
    </aside>
  )

  return (
    <main className={`messages-page${currentConversation && canAccessCurrentConversation ? ' has-active-conversation' : ''}`}>
      <div className="messages-shell">
        {conversationList}
        <section className="messages-thread">
          {currentConversation && canAccessCurrentConversation && currentPeer ? (
            <>
              <header className="messages-thread-header">
                <Link className="messages-mobile-back" to="/messages" aria-label="Back to conversations"><ArrowLeft size={18} /></Link>
                <Avatar participant={currentPeer} />
                <div className="messages-thread-person">
                  <h2>{currentPeer.fullName} {currentPeer.verified && <BadgeCheck size={16} aria-label="Demonstration verified student" />}</h2>
                  <span><span className="messages-online-dot" /> UPES student · local demo</span>
                </div>
                <div className="messages-thread-actions">
                  {currentConversation.report?.status === 'open' && <span className="message-report-open"><Flag size={14} /> Report submitted</span>}
                  <button type="button" onClick={() => setDialog('report')} aria-label="Report conversation" title="Report conversation"><Flag size={17} /></button>
                  <button
                    type="button"
                    onClick={() => setDialog(isBlockedByMe ? 'unblock' : 'block')}
                    aria-label={isBlockedByMe ? 'Unblock student' : 'Block student'}
                    title={isBlockedByMe ? 'Unblock student' : 'Block student'}
                  >
                    {isBlockedByMe ? <UserRound size={17} /> : <ShieldAlert size={17} />}
                  </button>
                </div>
              </header>

              <div className="messages-thread-context">
                <span className="context-icon"><Package size={17} /></span>
                <div><small>LISTING DISCUSSION</small><strong>{currentConversation.product.name}</strong><span>{currentConversation.product.location ?? 'UPES Dehradun'} · CampusLoop listing</span></div>
                <img src={currentConversation.product.image} alt="" onError={(event) => event.currentTarget.classList.add('is-broken')} />
              </div>

              <div className="messages-thread-body" ref={threadBodyRef}>
                <div className="messages-date-divider"><span>Conversation started · local demonstration</span></div>
                {currentConversation.messages.map((message) => {
                  const isOwn = message.senderEmail.toLowerCase() === student.email.toLowerCase()
                  const sender = currentConversation.participants.find((participant) =>
                    participant.email.toLowerCase() === message.senderEmail.toLowerCase(),
                  )
                  return (
                    <article key={message.id} className={`message-line${isOwn ? ' is-own' : ''}`}>
                      {!isOwn && <Avatar participant={sender} size="small" />}
                      <div className="message-bubble-wrap">
                        {!isOwn && <span className="message-sender-name">{message.senderName}</span>}
                        <div className="message-bubble">{message.body}</div>
                        <span className="message-meta">
                          {formatMessageTime(message.createdAt)}
                          {isOwn && message.readAt && <CheckCheck size={13} aria-label="Read" />}
                          {isOwn && !message.readAt && <Check size={13} aria-label="Sent" />}
                        </span>
                      </div>
                    </article>
                  )
                })}
                {!currentConversation.messages.length && (
                  <div className="messages-thread-empty">
                    <span><MessageCircle size={22} /></span>
                    <strong>Start the conversation</strong>
                    <p>Ask a question about the listing, availability, or a linked rental.</p>
                  </div>
                )}
                {currentConversation.bookingIds.length > 0 && (
                  <div className="message-booking-context">
                    <div className="message-booking-heading"><CalendarDays size={16} /><strong>Rental details</strong><span>DEMONSTRATION</span></div>
                    {relatedBookings.length ? relatedBookings.map((booking) => (
                      <Link key={booking.id} to={`/rental/${booking.id}`} className="message-booking-row">
                        <div><strong>{booking.productName}</strong><span>{bookingSummary(booking)}</span><small><MapPin size={12} /> {booking.pickupLocation}</small></div>
                        <span className="message-booking-total">{formatRupees(booking.totalPayable)} total due</span>
                      </Link>
                    )) : <p className="message-booking-unavailable">This conversation is linked to a booking that is not available in this local browser.</p>}
                    {relatedBookings.some((booking) => booking.status === 'ready_for_pickup') && (
                      <small className="message-otp-note"><LockKeyhole size={12} /> Pickup codes are shown only in the rental tracking page. Do not send OTPs in chat.</small>
                    )}
                  </div>
                )}
                {latestMessage && <div className="messages-scroll-anchor" aria-hidden="true" />}
              </div>

              {currentConversation.messages.length === 0 && relatedBookings.length > 0 && !isBlockedByMe && !isBlockedByPeer && (
                <div className="message-quick-replies">
                  {['I have a question about pickup', 'Is the item available?', 'Thanks for the update'].map((reply) => (
                    <button key={reply} type="button" onClick={() => send(reply)}>{reply}</button>
                  ))}
                </div>
              )}

              <div className="message-safety-note"><ShieldCheck size={15} /><span>Never share passwords, banking credentials, UPI PINs, or make off-platform payments. This chat is simulated and stored only in this browser.</span></div>
              {isBlockedByMe && <div className="message-blocked-banner" role="status"><ShieldAlert size={16} /> You blocked this student. Unblock them to send messages.</div>}
              {!isBlockedByMe && isBlockedByPeer && <div className="message-blocked-banner" role="status"><LockKeyhole size={16} /> Messaging is unavailable because this student blocked the conversation.</div>}
              <form className="message-composer" onSubmit={handleSend}>
                <button type="button" className="message-attach-button" title="Image sharing is not available in this demo" aria-label="Image sharing unavailable" onClick={() => setFeedback('Image sharing is not available in the local demonstration.')}><Image size={18} /></button>
                <textarea
                  value={messageDraft}
                  onChange={(event) => setMessageDraft(event.target.value)}
                  placeholder={isBlockedByMe || isBlockedByPeer ? 'Messaging is blocked' : 'Write a message...'}
                  aria-label="Write a message"
                  maxLength={MAX_MESSAGE_LENGTH}
                  rows={1}
                  disabled={isBlockedByMe || isBlockedByPeer}
                />
                <span className="message-character-count">{messageDraft.length}/{MAX_MESSAGE_LENGTH}</span>
                <button className="message-send-button" type="submit" disabled={!messageDraft.trim() || isBlockedByMe || isBlockedByPeer} aria-label="Send message"><Send size={17} /></button>
              </form>
            </>
          ) : conversationId ? (
            <div className="messages-empty-state"><CircleHelp size={32} /><h2>Conversation unavailable</h2><p>This conversation may have been removed or belongs to another student account.</p><Link className="button button-dark" to="/messages">Back to messages</Link></div>
          ) : (
            <div className="messages-empty-state">
              <span className="messages-empty-illustration"><MessageCircle size={33} /></span>
              <span className="messages-eyebrow">CAMPUSLOOP COMMUNITY</span>
              <h2>Your campus conversations</h2>
              <p>Coordinate directly with UPES students about listings and rental arrangements. Keep your conversations on-platform and never share banking credentials.</p>
              <Link className="button button-dark" to="/explore">Explore rentals</Link>
              <div className="messages-empty-note"><Bell size={14} /> {unreadTotal > 0 ? `${unreadTotal} unread demonstration ${unreadTotal === 1 ? 'message' : 'messages'}` : 'Messages and unread counts are saved locally on this device.'}</div>
            </div>
          )}
        </section>
      </div>

      {notice && <div className="messages-toast" role="status">{notice}</div>}

      {dialog && currentPeer && (
        <div className="message-dialog-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setDialog(null)
        }}>
          <section className="message-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="message-dialog-title">
            <button type="button" className="message-dialog-close" onClick={() => setDialog(null)} aria-label="Close dialog"><X size={18} /></button>
            {dialog === 'report' ? (
              <form onSubmit={(event) => { event.preventDefault(); handleDialogConfirm() }}>
                <span className="message-dialog-icon message-dialog-warning"><Flag size={20} /></span>
                <h2 id="message-dialog-title">Report conversation</h2>
                <p>Tell the demonstration admin why this conversation needs review. Reports are stored locally in this browser.</p>
                <label htmlFor="report-reason">Reason</label>
                <textarea id="report-reason" value={reportReason} onChange={(event) => setReportReason(event.target.value)} minLength={5} maxLength={500} required placeholder="Describe the concern (5–500 characters)" />
                <div className="message-dialog-actions"><button type="button" className="button button-light" onClick={() => setDialog(null)}>Cancel</button><button type="submit" className="button button-dark">Submit report</button></div>
              </form>
            ) : (
              <>
                <span className={`message-dialog-icon${dialog === 'block' ? ' message-dialog-warning' : ''}`}>{dialog === 'block' ? <ShieldAlert size={20} /> : <UserRound size={20} />}</span>
                <h2 id="message-dialog-title">{dialog === 'block' ? `Block ${currentPeer.fullName}?` : `Unblock ${currentPeer.fullName}?`}</h2>
                <p>{dialog === 'block'
                  ? 'You will no longer be able to send messages in this conversation. This action only affects the local demonstration.'
                  : 'You will be able to send messages in this conversation again.'}</p>
                <div className="message-dialog-actions"><button type="button" className="button button-light" onClick={() => setDialog(null)}>Cancel</button><button type="button" className="button button-dark" onClick={handleDialogConfirm}>{dialog === 'block' ? 'Block student' : 'Unblock student'}</button></div>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  )
}
