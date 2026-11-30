import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { products } from '../data/products'
import { isValidUpesStudentEmail } from '../utils/studentEmail'
import { DEMO_ADMIN_EMAIL } from './adminSession'
import type { StudentProfile } from './studentSession'

export const MAX_MESSAGE_LENGTH = 1000

export type ConversationParticipant = {
  email: string
  fullName: string
  verified: boolean
  avatarUrl?: string
}

export type ConversationProduct = {
  id: string
  name: string
  image: string
  location?: string
}

export type ConversationMessage = {
  id: string
  senderEmail: string
  senderName: string
  recipientEmail: string
  body: string
  createdAt: string
  readAt?: string
}

export type ConversationReport = {
  reason: string
  reportedBy: string
  createdAt: string
  status: 'open' | 'reviewed'
  reviewedAt?: string
  reviewedBy?: string
}

export type MessageConversation = {
  id: string
  participants: ConversationParticipant[]
  product: ConversationProduct
  bookingIds: string[]
  messages: ConversationMessage[]
  blockedBy: string[]
  report?: ConversationReport
  createdAt: string
  updatedAt: string
}

export type OpenConversationInput = {
  student: StudentProfile
  peer: ConversationParticipant
  product: ConversationProduct
  bookingId?: string
}

export type MessageActionResult =
  | { ok: true; conversation: MessageConversation }
  | { ok: false; reason: string }

function createId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

function isParticipant(conversation: MessageConversation, email: string): boolean {
  const normalizedEmail = normalizeEmail(email)
  return conversation.participants.some((participant) => normalizeEmail(participant.email) === normalizedEmail)
}

function makeDemoConversation(): MessageConversation | null {
  const product = products.find((item) => item.id === 'canon-eos-1500d')
  if (!product) return null

  const now = Date.now()
  const lender: ConversationParticipant = {
    email: 'rohan.mehra@stu.upes.ac.in',
    fullName: 'Rohan Mehra',
    verified: true,
    avatarUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCg7Gtl0Tf9DCPLaZLZQOcS57cuCBjv4gSUeovG3re-TMR_JMcGfPSr-yxIgA8ncBnL3KiIEyovm4JqMHChNeFpV8Sm3AvBgyAHQtQ0K_MbLYyAZBBoQQ9zvuVU7862Yk0BAb3uAohgQQC-YVp5jIa-bDTLFMM5MpCoNOGHM46njzMwyk4fYPmDoZPpgooipeZmspwRZ3kDEO19gF_51xYQ-kWIDki6IrF6usYOLwpE',
  }
  const renter: ConversationParticipant = {
    email: 'priyansh.verma@stu.upes.ac.in',
    fullName: 'Priyansh Verma',
    verified: true,
    avatarUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAkkiRqjHG9IQQWOExioXIlPMz8KsBS7jfGQryswi21MqrNKpDaFkaY8Fs_D0kWBPZqMb8597Xz5NEnHLcC1R4bcCuegjF6xjHxlRwWUpDf12X5lKX6QZ10GWKRzuF7fh5hUyYTGHrK7NYV-LCJa_uN_fyu_0jSETAcs5rG160zOMR_mYNMji0fl1nTR64SJuJEA_71pLLmc8PC4XOjR9QX35k1RShyCCnkfTTpvLax',
  }
  const createdAt = new Date(now - 8 * 60 * 1000).toISOString()
  const firstMessage: ConversationMessage = {
    id: 'demo-message-rental-ready',
    senderEmail: lender.email,
    senderName: lender.fullName,
    recipientEmail: renter.email,
    body: 'Hi Priyansh, this is a sample message about the Canon kit listing. Let me know if you have any questions.',
    createdAt,
  }
  const secondMessage: ConversationMessage = {
    id: 'demo-message-pickup-confirmation',
    senderEmail: renter.email,
    senderName: renter.fullName,
    recipientEmail: lender.email,
    body: 'Thanks! I will message you when I am on my way to the sample pickup spot.',
    createdAt: new Date(now - 3 * 60 * 1000).toISOString(),
  }

  return {
    id: 'demo-conversation-canon-rental',
    participants: [lender, renter],
    product: {
      id: product.id,
      name: product.name,
      image: product.image,
      location: product.location,
    },
    bookingIds: [],
    messages: [firstMessage, secondMessage],
    blockedBy: [],
    createdAt,
    updatedAt: secondMessage.createdAt,
  }
}

const demoConversation = makeDemoConversation()

type MessageStore = {
  conversations: MessageConversation[]
  openConversation: (input: OpenConversationInput) => MessageActionResult
  sendMessage: (conversationId: string, senderEmail: string, body: string) => MessageActionResult
  markConversationRead: (conversationId: string, actorEmail: string) => void
  blockUser: (conversationId: string, actorEmail: string) => MessageActionResult
  unblockUser: (conversationId: string, actorEmail: string) => MessageActionResult
  reportConversation: (conversationId: string, actorEmail: string, reason: string) => MessageActionResult
  reviewReportedConversation: (conversationId: string, adminEmail: string) => MessageActionResult
}

export function getUnreadMessageCount(conversations: MessageConversation[], email: string): number {
  const normalizedEmail = normalizeEmail(email)
  if (!normalizedEmail) return 0
  return conversations.reduce((total, conversation) =>
    total + conversation.messages.filter((message) =>
      normalizeEmail(message.recipientEmail) === normalizedEmail && !message.readAt,
    ).length,
  0)
}

export function getConversationUnreadCount(conversation: MessageConversation, email: string): number {
  const normalizedEmail = normalizeEmail(email)
  return conversation.messages.filter((message) =>
    normalizeEmail(message.recipientEmail) === normalizedEmail && !message.readAt,
  ).length
}

export const useMessageStore = create<MessageStore>()(
  persist(
    (set) => ({
      conversations: demoConversation ? [demoConversation] : [],
      openConversation: (input) => {
        let result: MessageActionResult = { ok: false, reason: 'invalid_participant' }
        const studentEmail = normalizeEmail(input.student.email)
        const peerEmail = normalizeEmail(input.peer.email)
        if (!isValidUpesStudentEmail(studentEmail) || !isValidUpesStudentEmail(peerEmail)) {
          return { ok: false, reason: 'invalid_participant' }
        }
        if (studentEmail === peerEmail) return { ok: false, reason: 'self_message' }
        if (!input.product.id || !input.product.name.trim()) return { ok: false, reason: 'invalid_product' }

        set((state) => {
          const participants = [
            { ...input.student, email: studentEmail },
            { ...input.peer, email: peerEmail },
          ]
          const existing = state.conversations.find((conversation) =>
            conversation.product.id === input.product.id &&
            conversation.participants.length === 2 &&
            participants.every((participant) => conversation.participants.some((other) =>
              normalizeEmail(other.email) === participant.email,
            )),
          )
          if (existing) {
            const bookingIds = input.bookingId && !existing.bookingIds.includes(input.bookingId)
              ? [...existing.bookingIds, input.bookingId]
              : existing.bookingIds
            const updated = bookingIds === existing.bookingIds ? existing : { ...existing, bookingIds }
            result = { ok: true, conversation: updated }
            return updated === existing
              ? state
              : { conversations: state.conversations.map((conversation) => conversation.id === existing.id ? updated : conversation) }
          }

          const now = new Date().toISOString()
          const conversation: MessageConversation = {
            id: createId('CLM'),
            participants,
            product: input.product,
            bookingIds: input.bookingId ? [input.bookingId] : [],
            messages: [],
            blockedBy: [],
            createdAt: now,
            updatedAt: now,
          }
          result = { ok: true, conversation }
          return { conversations: [conversation, ...state.conversations] }
        })

        return result
      },
      sendMessage: (conversationId, senderEmail, body) => {
        let result: MessageActionResult = { ok: false, reason: 'not_found' }
        const normalizedSender = normalizeEmail(senderEmail)
        const trimmedBody = body.trim()
        if (!trimmedBody) return { ok: false, reason: 'empty_message' }
        if (trimmedBody.length > MAX_MESSAGE_LENGTH) return { ok: false, reason: 'message_too_long' }

        set((state) => {
          const conversation = state.conversations.find((item) => item.id === conversationId)
          if (!conversation) {
            result = { ok: false, reason: 'not_found' }
            return state
          }
          if (!isParticipant(conversation, normalizedSender)) {
            result = { ok: false, reason: 'unauthorized' }
            return state
          }
          if (conversation.blockedBy.length) {
            result = { ok: false, reason: 'conversation_blocked' }
            return state
          }
          const sender = conversation.participants.find((participant) => normalizeEmail(participant.email) === normalizedSender)
          const recipient = conversation.participants.find((participant) => normalizeEmail(participant.email) !== normalizedSender)
          if (!sender || !recipient) {
            result = { ok: false, reason: 'invalid_participant' }
            return state
          }
          const message: ConversationMessage = {
            id: createId('MSG'),
            senderEmail: normalizedSender,
            senderName: sender.fullName,
            recipientEmail: normalizeEmail(recipient.email),
            body: trimmedBody,
            createdAt: new Date().toISOString(),
          }
          const updated = { ...conversation, messages: [...conversation.messages, message], updatedAt: message.createdAt }
          result = { ok: true, conversation: updated }
          return { conversations: state.conversations.map((item) => item.id === conversationId ? updated : item) }
        })
        return result
      },
      markConversationRead: (conversationId, actorEmail) =>
        set((state) => {
          const conversation = state.conversations.find((item) => item.id === conversationId)
          const normalizedActor = normalizeEmail(actorEmail)
          if (!conversation || !isParticipant(conversation, normalizedActor)) return state
          let hasUnread = false
          const updated = {
            ...conversation,
            messages: conversation.messages.map((message) => {
              if (normalizeEmail(message.recipientEmail) !== normalizedActor || message.readAt) return message
              hasUnread = true
              return { ...message, readAt: new Date().toISOString() }
            }),
          }
          return hasUnread
            ? { conversations: state.conversations.map((item) => item.id === conversationId ? updated : item) }
            : state
        }),
      blockUser: (conversationId, actorEmail) => {
        let result: MessageActionResult = { ok: false, reason: 'not_found' }
        set((state) => {
          const conversation = state.conversations.find((item) => item.id === conversationId)
          const normalizedActor = normalizeEmail(actorEmail)
          if (!conversation) {
            result = { ok: false, reason: 'not_found' }
            return state
          }
          if (!isParticipant(conversation, normalizedActor)) {
            result = { ok: false, reason: 'unauthorized' }
            return state
          }
          const blockedBy = conversation.blockedBy.includes(normalizedActor)
            ? conversation.blockedBy
            : [...conversation.blockedBy, normalizedActor]
          const updated = blockedBy === conversation.blockedBy ? conversation : { ...conversation, blockedBy }
          result = { ok: true, conversation: updated }
          return updated === conversation
            ? state
            : { conversations: state.conversations.map((item) => item.id === conversationId ? updated : item) }
        })
        return result
      },
      unblockUser: (conversationId, actorEmail) => {
        let result: MessageActionResult = { ok: false, reason: 'not_found' }
        set((state) => {
          const conversation = state.conversations.find((item) => item.id === conversationId)
          const normalizedActor = normalizeEmail(actorEmail)
          if (!conversation) {
            result = { ok: false, reason: 'not_found' }
            return state
          }
          if (!isParticipant(conversation, normalizedActor)) {
            result = { ok: false, reason: 'unauthorized' }
            return state
          }
          const blockedBy = conversation.blockedBy.filter((email) => normalizeEmail(email) !== normalizedActor)
          if (blockedBy.length === conversation.blockedBy.length) {
            result = { ok: false, reason: 'not_blocked_by_you' }
            return state
          }
          const updated = { ...conversation, blockedBy }
          result = { ok: true, conversation: updated }
          return { conversations: state.conversations.map((item) => item.id === conversationId ? updated : item) }
        })
        return result
      },
      reportConversation: (conversationId, actorEmail, reason) => {
        let result: MessageActionResult = { ok: false, reason: 'not_found' }
        const normalizedActor = normalizeEmail(actorEmail)
        const trimmedReason = reason.trim()
        if (trimmedReason.length < 5) return { ok: false, reason: 'reason_too_short' }
        if (trimmedReason.length > 500) return { ok: false, reason: 'reason_too_long' }
        set((state) => {
          const conversation = state.conversations.find((item) => item.id === conversationId)
          if (!conversation) {
            result = { ok: false, reason: 'not_found' }
            return state
          }
          if (!isParticipant(conversation, normalizedActor)) {
            result = { ok: false, reason: 'unauthorized' }
            return state
          }
          if (conversation.report?.status === 'open') {
            result = { ok: false, reason: 'already_reported' }
            return state
          }
          const updated = {
            ...conversation,
            report: {
              reason: trimmedReason,
              reportedBy: normalizedActor,
              createdAt: new Date().toISOString(),
              status: 'open' as const,
            },
          }
          result = { ok: true, conversation: updated }
          return { conversations: state.conversations.map((item) => item.id === conversationId ? updated : item) }
        })
        return result
      },
      reviewReportedConversation: (conversationId, adminEmail) => {
        let result: MessageActionResult = { ok: false, reason: 'not_found' }
        if (normalizeEmail(adminEmail) !== DEMO_ADMIN_EMAIL) return { ok: false, reason: 'unauthorized' }
        set((state) => {
          const conversation = state.conversations.find((item) => item.id === conversationId)
          if (!conversation) {
            result = { ok: false, reason: 'not_found' }
            return state
          }
          if (!conversation.report || conversation.report.status !== 'open') {
            result = { ok: false, reason: 'report_not_open' }
            return state
          }
          const updated = {
            ...conversation,
            report: {
              ...conversation.report,
              status: 'reviewed' as const,
              reviewedAt: new Date().toISOString(),
              reviewedBy: normalizeEmail(adminEmail),
            },
          }
          result = { ok: true, conversation: updated }
          return { conversations: state.conversations.map((item) => item.id === conversationId ? updated : item) }
        })
        return result
      },
    }),
    {
      name: 'campusloop-demo-messages',
      merge: (persistedState, currentState) => {
        if (typeof persistedState !== 'object' || persistedState === null) return currentState
        const saved = persistedState as Partial<MessageStore>
        const conversations = Array.isArray(saved.conversations)
          ? saved.conversations.map((conversation) => ({
            ...conversation,
            bookingIds: Array.isArray(conversation.bookingIds) ? conversation.bookingIds : [],
            messages: Array.isArray(conversation.messages) ? conversation.messages : [],
            blockedBy: Array.isArray(conversation.blockedBy) ? conversation.blockedBy : [],
          }))
          : currentState.conversations
        return { ...currentState, ...saved, conversations }
      },
    },
  ),
)
