export type ProductCategory = 'tech' | 'music' | 'apparel' | 'outdoor'

export type Product = {
  id: string
  name: string
  description: string
  owner: string
  ownerId: string
  rating: string
  reviews: number
  rate: string
  dailyPrice: number
  deposit: string
  category: ProductCategory
  status: string
  image: string
  imagePath: string
  location: string
  weeklyRate: string
  categoryLabel?: string
  condition?: string
  hourlyPrice?: number
  weeklyPrice?: number
  availabilityStart?: string
  availabilityEnd?: string
  rentalRules?: string[]
  createdBy?: string
  ownerAvatarUrl?: string
  ownerVerified: boolean
  listingStatus: 'active' | 'paused' | 'removed'
  moderationStatus: 'pending' | 'approved' | 'rejected'
}

export type RentalPlan = 'hourly' | 'daily' | 'weekly'

export function getRentalPrices(product: Product): Partial<Record<RentalPlan, number>> {
  const parsedWeeklyPrice = Number(product.weeklyRate.replace(/[^\d]/g, ''))
  const weeklyPrice = product.weeklyPrice ?? (parsedWeeklyPrice > 0 ? parsedWeeklyPrice : undefined)

  return {
    ...(product.hourlyPrice && product.hourlyPrice > 0 ? { hourly: product.hourlyPrice } : {}),
    ...(product.dailyPrice > 0 ? { daily: product.dailyPrice } : {}),
    ...(weeklyPrice && weeklyPrice > 0 ? { weekly: weeklyPrice } : {}),
  }
}

export const formatRupees = (value: number) =>
  `₹${Math.round(value).toLocaleString('en-IN')}`

export const DEFAULT_COMMISSION_PERCENT = 5

export const productCommission = (
  rentalSubtotal: number,
  commissionPercent = DEFAULT_COMMISSION_PERCENT,
) => rentalSubtotal * (commissionPercent / 100)

export const lenderEarnings = (
  rentalSubtotal: number,
  commissionPercent = DEFAULT_COMMISSION_PERCENT,
) => rentalSubtotal - productCommission(rentalSubtotal, commissionPercent)
