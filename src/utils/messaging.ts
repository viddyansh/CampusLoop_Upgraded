import type { Product } from '../data/products'
import type { RentalBooking } from '../store/bookings'
import type { ConversationParticipant, OpenConversationInput } from '../store/messages'
import type { StudentProfile } from '../store/studentSession'

function getLenderName(product?: Product, booking?: RentalBooking): string {
  if (booking?.lenderName) return booking.lenderName
  if (!product) return 'CampusLoop student'
  return product.owner.split(/[•|·]/)[0].trim() || 'CampusLoop student'
}

export function createConversationContext(
  student: StudentProfile,
  product?: Product,
  booking?: RentalBooking,
): OpenConversationInput {
  const isLender = Boolean(booking && booking.lenderEmail.toLowerCase() === student.email.toLowerCase())
  const peer: ConversationParticipant = isLender
    ? {
      email: booking?.studentEmail ?? '',
      fullName: booking?.studentName ?? 'UPES student',
      verified: product?.ownerVerified ?? false,
    }
    : {
      email: booking?.lenderEmail || product?.createdBy || '',
      fullName: getLenderName(product, booking),
      verified: true,
      avatarUrl: product?.ownerAvatarUrl,
    }
  const productId = booking?.productId ?? product?.id ?? ''
  return {
    student,
    peer,
    product: {
      id: productId,
      name: product?.name ?? booking?.productName ?? 'Campus rental',
      image: product?.image ?? booking?.productImage ?? '',
      location: booking?.pickupLocation ?? product?.location,
    },
    ...(booking ? { bookingId: booking.id } : {}),
  }
}
