import type { Product } from '../data/products'
import type { RentalBooking } from '../store/bookings'
import type { ConversationParticipant, OpenConversationInput } from '../store/messages'
import type { StudentProfile } from '../store/studentSession'

export const DEMO_LENDER_EMAIL = 'rohan.mehra@stu.upes.ac.in'

const demoLenderAvatar = 'https://lh3.googleusercontent.com/aida-public/AB6AXuCg7Gtl0Tf9DCPLaZLZQOcS57cuCBjv4gSUeovG3re-TMR_JMcGfPSr-yxIgA8ncBnL3KiIEyovm4JqMHChNeFpV8Sm3AvBgyAHQtQ0K_MbLYyAZBBoQQ9zvuVU7862Yk0BAb3uAohgQQC-YVp5jIa-bDTLFMM5MpCoNOGHM46njzMwyk4fYPmDoZPpgooipeZmspwRZ3kDEO19gF_51xYQ-kWIDki6IrF6usYOLwpE'

function getLenderName(product?: Product, booking?: RentalBooking): string {
  if (booking?.lenderName) return booking.lenderName
  if (!product) return 'Rohan Mehra'
  if (!product.createdBy) return 'Rohan Mehra'
  return product.owner.split(/[•|·]/)[0].trim() || 'Rohan Mehra'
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
      verified: true,
    }
    : {
      email: booking?.lenderEmail || product?.createdBy || DEMO_LENDER_EMAIL,
      fullName: getLenderName(product, booking),
      verified: true,
      avatarUrl: product?.ownerAvatarUrl ?? demoLenderAvatar,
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
