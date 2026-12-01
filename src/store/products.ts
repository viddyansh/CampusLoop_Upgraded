import { create } from 'zustand'
import { formatRupees, type Product, type ProductCategory } from '../data/products'
import { supabase } from '../lib/supabase'
import type { Database } from '../types/database.types'

type MarketplaceListing = Database['public']['Views']['marketplace_listings']['Row']
type ListingRow = Database['public']['Tables']['listings']['Row']

export type NewListingInput = {
  ownerId: string
  ownerName: string
  ownerEmail: string
  ownerAvatarUrl?: string
  name: string
  category: ProductCategory
  description: string
  condition: string
  imageFile: File
  hourlyPrice?: number
  dailyPrice: number
  weeklyPrice?: number
  securityDeposit: number
  availabilityStart?: string
  availabilityEnd?: string
  pickupLocation: string
  rentalRules: string[]
}

export type ListingChanges = Partial<Pick<
  NewListingInput,
  | 'name'
  | 'category'
  | 'description'
  | 'condition'
  | 'hourlyPrice'
  | 'dailyPrice'
  | 'weeklyPrice'
  | 'securityDeposit'
  | 'availabilityStart'
  | 'availabilityEnd'
  | 'pickupLocation'
  | 'rentalRules'
  | 'imageFile'
>>

type ProductState = {
  products: Product[]
  isLoading: boolean
  hasLoaded: boolean
  error: string | null
  refresh: () => Promise<void>
  fetchOwned: (ownerId: string, ownerName: string, ownerEmail: string, ownerAvatarUrl?: string) => Promise<Product[]>
  addProduct: (input: NewListingInput) => Promise<Product>
  updateProduct: (productId: string, ownerId: string, ownerName: string, ownerEmail: string, changes: ListingChanges, ownerAvatarUrl?: string) => Promise<Product>
  removeProduct: (productId: string, ownerId: string) => Promise<void>
}

const categoryLabels: Record<ProductCategory, string> = {
  tech: 'Electronics & Study Gear',
  music: 'Musical Instruments',
  apparel: 'Apparel',
  outdoor: 'Sports & Outdoors',
}

function getImageUrl(path: string, bucket = 'listing-images') {
  if (/^https?:\/\//i.test(path)) return path
  return supabase?.storage.from(bucket).getPublicUrl(path).data.publicUrl ?? ''
}

function getAvailabilityLabel(start?: string | null, status: ListingRow['listing_status'] = 'active') {
  if (status === 'paused') return 'Paused'
  if (status === 'removed') return 'Removed'
  if (start && start > new Date().toISOString().slice(0, 10)) return `Available ${start}`
  return 'Available Now'
}

function fromMarketplaceRow(row: MarketplaceListing): Product {
  const image = getImageUrl(row.image_path)
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    owner: row.owner_full_name,
    ownerId: row.owner_id,
    rating: row.average_rating === null ? 'New' : row.average_rating.toFixed(1),
    reviews: row.review_count,
    rate: formatRupees(row.daily_price),
    dailyPrice: row.daily_price,
    deposit: formatRupees(row.security_deposit),
    category: row.category,
    categoryLabel: categoryLabels[row.category],
    status: getAvailabilityLabel(row.availability_start, row.listing_status),
    image,
    imagePath: row.image_path,
    location: row.pickup_location,
    weeklyRate: row.weekly_price ? `${formatRupees(row.weekly_price)}/wk` : '',
    condition: row.condition,
    hourlyPrice: row.hourly_price ?? undefined,
    weeklyPrice: row.weekly_price ?? undefined,
    availabilityStart: row.availability_start ?? undefined,
    availabilityEnd: row.availability_end ?? undefined,
    rentalRules: row.rental_rules,
    createdBy: row.owner_id,
    ownerAvatarUrl: row.owner_avatar_path ? getImageUrl(row.owner_avatar_path, 'profile-avatars') : undefined,
    ownerVerified: row.owner_verified,
    listingStatus: row.listing_status,
    moderationStatus: 'approved',
  }
}

function fromOwnedRow(
  row: ListingRow,
  ownerName: string,
  ownerEmail: string,
  ownerAvatarUrl?: string,
): Product {
  const image = getImageUrl(row.image_path)
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    owner: ownerName,
    ownerId: row.owner_id,
    rating: 'New',
    reviews: 0,
    rate: formatRupees(row.daily_price),
    dailyPrice: row.daily_price,
    deposit: formatRupees(row.security_deposit),
    category: row.category,
    categoryLabel: categoryLabels[row.category],
    status: row.moderation_status === 'pending'
      ? 'Pending review'
      : getAvailabilityLabel(row.availability_start, row.listing_status),
    image,
    imagePath: row.image_path,
    location: row.pickup_location,
    weeklyRate: row.weekly_price ? `${formatRupees(row.weekly_price)}/wk` : '',
    condition: row.condition,
    hourlyPrice: row.hourly_price ?? undefined,
    weeklyPrice: row.weekly_price ?? undefined,
    availabilityStart: row.availability_start ?? undefined,
    availabilityEnd: row.availability_end ?? undefined,
    rentalRules: row.rental_rules,
    createdBy: ownerEmail,
    ownerAvatarUrl,
    ownerVerified: false,
    listingStatus: row.listing_status,
    moderationStatus: row.moderation_status,
  }
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message
  if (typeof error === 'object' && error !== null && 'message' in error && typeof error.message === 'string') {
    return error.message
  }
  return 'The listing request failed. Please try again.'
}

function requireSupabase() {
  if (!supabase) throw new Error('Supabase is not configured. Add the project URL and publishable key to your local environment.')
  return supabase
}

function listingInsert(input: NewListingInput, imagePath: string): Database['public']['Tables']['listings']['Insert'] {
  return {
    owner_id: input.ownerId,
    name: input.name.trim(),
    category: input.category,
    description: input.description.trim(),
    condition: input.condition,
    image_path: imagePath,
    hourly_price: input.hourlyPrice ?? null,
    daily_price: input.dailyPrice,
    weekly_price: input.weeklyPrice ?? null,
    security_deposit: input.securityDeposit,
    availability_start: input.availabilityStart ?? null,
    availability_end: input.availabilityEnd ?? null,
    pickup_location: input.pickupLocation,
    rental_rules: input.rentalRules,
  }
}

export const useProductStore = create<ProductState>()((set, get) => ({
  products: [],
  isLoading: false,
  hasLoaded: false,
  error: null,
  refresh: async () => {
    set({ isLoading: true, error: null })
    try {
      const client = requireSupabase()
      const { data, error } = await client
        .from('marketplace_listings')
        .select('*')
        .order('created_at', { ascending: false })
      if (error) throw error
      set({ products: (data ?? []).map(fromMarketplaceRow), isLoading: false, hasLoaded: true })
    } catch (error) {
      set({ isLoading: false, hasLoaded: true, error: getErrorMessage(error) })
      throw error
    }
  },
  fetchOwned: async (ownerId, ownerName, ownerEmail, ownerAvatarUrl) => {
    try {
      const client = requireSupabase()
      const { data, error } = await client
        .from('listings')
        .select('*')
        .eq('owner_id', ownerId)
        .neq('listing_status', 'removed')
        .order('created_at', { ascending: false })
      if (error) throw error
      return (data ?? []).map((row) => fromOwnedRow(row, ownerName, ownerEmail, ownerAvatarUrl))
    } catch (error) {
      throw error
    }
  },
  addProduct: async (input) => {
    set({ error: null })
    let imagePath: string | undefined
    try {
      const client = requireSupabase()
      const extension = input.imageFile.type === 'image/png'
        ? 'png'
        : input.imageFile.type === 'image/webp' ? 'webp' : 'jpg'
      imagePath = `${input.ownerId}/${crypto.randomUUID()}.${extension}`
      const { error: uploadError } = await client.storage
        .from('listing-images')
        .upload(imagePath, input.imageFile, {
          contentType: input.imageFile.type,
          cacheControl: '3600',
          upsert: false,
        })
      if (uploadError) throw uploadError
      const { data, error } = await client
        .from('listings')
        .insert(listingInsert(input, imagePath))
        .select('*')
        .single()
      if (error) {
        const { error: cleanupError } = await client.storage.from('listing-images').remove([imagePath])
        if (cleanupError) {
          throw new Error(`${error.message} Image cleanup also failed: ${cleanupError.message}`)
        }
        throw error
      }
      return fromOwnedRow(data, input.ownerName, input.ownerEmail, input.ownerAvatarUrl)
    } catch (error) {
      set({ error: getErrorMessage(error) })
      throw error
    }
  },
  updateProduct: async (productId, ownerId, ownerName, ownerEmail, changes, ownerAvatarUrl) => {
    set({ error: null })
    let uploadedImagePath: string | undefined
    let listingUpdated = false
    try {
      const client = requireSupabase()
      const { data: currentListing, error: currentListingError } = await client
        .from('listings')
        .select('image_path')
        .eq('id', productId)
        .eq('owner_id', ownerId)
        .single()
      if (currentListingError) throw currentListingError
      if (changes.imageFile) {
        const extension = changes.imageFile.type === 'image/png'
          ? 'png'
          : changes.imageFile.type === 'image/webp' ? 'webp' : 'jpg'
        uploadedImagePath = `${ownerId}/${crypto.randomUUID()}.${extension}`
        const { error: uploadError } = await client.storage
          .from('listing-images')
          .upload(uploadedImagePath, changes.imageFile, {
            contentType: changes.imageFile.type,
            cacheControl: '3600',
            upsert: false,
          })
        if (uploadError) throw uploadError
      }
      const update = {
        ...(changes.name !== undefined ? { name: changes.name.trim() } : {}),
        ...(changes.category !== undefined ? { category: changes.category } : {}),
        ...(changes.description !== undefined ? { description: changes.description.trim() } : {}),
        ...(changes.condition !== undefined ? { condition: changes.condition } : {}),
        ...(changes.hourlyPrice !== undefined ? { hourly_price: changes.hourlyPrice || null } : {}),
        ...(changes.dailyPrice !== undefined ? { daily_price: changes.dailyPrice } : {}),
        ...(changes.weeklyPrice !== undefined ? { weekly_price: changes.weeklyPrice || null } : {}),
        ...(changes.securityDeposit !== undefined ? { security_deposit: changes.securityDeposit } : {}),
        ...(changes.availabilityStart !== undefined ? { availability_start: changes.availabilityStart || null } : {}),
        ...(changes.availabilityEnd !== undefined ? { availability_end: changes.availabilityEnd || null } : {}),
        ...(changes.pickupLocation !== undefined ? { pickup_location: changes.pickupLocation } : {}),
        ...(changes.rentalRules !== undefined ? { rental_rules: changes.rentalRules } : {}),
        ...(uploadedImagePath ? { image_path: uploadedImagePath } : {}),
      }
      const { data, error } = await client
        .from('listings')
        .update(update)
        .eq('id', productId)
        .eq('owner_id', ownerId)
        .select('*')
        .single()
      if (error) {
        if (uploadedImagePath) {
          const { error: cleanupError } = await client.storage.from('listing-images').remove([uploadedImagePath])
          const failedImagePath = uploadedImagePath
          uploadedImagePath = undefined
          if (cleanupError) throw new Error(`${error.message} Uploaded image ${failedImagePath} could not be removed: ${cleanupError.message}`)
        }
        throw error
      }
      listingUpdated = true
      const product = fromOwnedRow(
        data,
        ownerName,
        ownerEmail,
        ownerAvatarUrl,
      )
      set((state) => ({
        products: state.products.map((item) => item.id === productId ? product : item),
      }))
      return product
    } catch (error) {
      if (uploadedImagePath && !listingUpdated) {
        const { error: cleanupError } = await requireSupabase().storage.from('listing-images').remove([uploadedImagePath])
        if (cleanupError) {
          set({ error: `${getErrorMessage(error)} Image cleanup also failed: ${cleanupError.message}` })
          throw new Error(`${getErrorMessage(error)} Image cleanup also failed: ${cleanupError.message}`)
        }
      }
      set({ error: getErrorMessage(error) })
      throw error
    }
  },
  removeProduct: async (productId, ownerId) => {
    set({ error: null })
    try {
      const client = requireSupabase()
      const { error } = await client
        .from('listings')
        .update({ listing_status: 'removed' })
        .eq('id', productId)
        .eq('owner_id', ownerId)
        .select('id')
        .single()
      if (error) throw error
      set((state) => ({ products: state.products.filter((product) => product.id !== productId) }))
    } catch (error) {
      set({ error: getErrorMessage(error) })
      throw error
    }
  },
}))
