export type ProductCategory = 'tech' | 'music' | 'apparel' | 'outdoor'

export type Product = {
  id: string
  name: string
  description: string
  owner: string
  rating: string
  reviews: number
  rate: string
  dailyPrice: number
  deposit: string
  category: ProductCategory
  status: string
  image: string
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

export const products: Product[] = [
  {
    id: 'canon-eos-1500d',
    name: 'Canon EOS 1500D DSLR',
    description: '18-55mm lens, 64GB SD card & carry bag.',
    owner: 'Rohan M. • UPES Tech',
    rating: '4.9',
    reviews: 28,
    rate: '₹499',
    dailyPrice: 499,
    deposit: '₹1,000',
    category: 'tech',
    status: 'Available Now',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCQzuuq85z9Ehg4tBKfJNKjD_Xef7NWVBIo6MYBQNZlz-nqFJWMeV2LFqVpPnNrIW0j7_aSSGtox0_7WA7f2FGRhrD7alBhHmECNHcoeEFuOxBmYDwhCEwILv5iPqLomTb_O9klQTuJIwGlqjy3amIDXnPuWAw_rgDWAdfaxvf8_QoSk5kuFypLRzeVTUkdk7hgQobr8dORof6qcW9cg6xy3AIyuu6fU3nLB3qCB7if',
    location: 'Bidholi Library Plaza',
    weeklyRate: '₹1,999/wk',
  },
  {
    id: 'yamaha-f280',
    name: 'Yamaha F280 Acoustic',
    description: 'Includes padded gig bag, capo & picks.',
    owner: "Ananya S. • Design '24",
    rating: '4.8',
    reviews: 14,
    rate: '₹149',
    dailyPrice: 149,
    deposit: '₹800',
    category: 'music',
    status: 'Available Tomorrow',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCLmnqBF4l4lkrp_cG0U4gG2y86r2ql3NtHCMKD5nApDvxI0E0CKGNiYSrAMEUrQn9LxKYgHjcV18RTLRI1r7VlJuxn1xRSj0E81ETYurinZLSF1CSdHAdtSkec99ZhkivWBuQcp8k6ANt7WA9ltfUhgkJUuIkw8DnTpOQIHMQY7np5KQlxZClzmuT5eFJjEQP62gQcy1zpMNHp-Hp0KAPQBrtw7Uj3QMlU9de06cr6',
    location: 'Food Court Hub',
    weeklyRate: '₹899/wk',
  },
  {
    id: 'casio-fx991ex',
    name: 'Casio FX-991EX Classwiz',
    description: 'Ideal for end-semester calculus & physics exams.',
    owner: "Vikram K. • Petroleum '26",
    rating: '5.0',
    reviews: 42,
    rate: '₹49',
    dailyPrice: 49,
    deposit: '₹300',
    category: 'tech',
    status: 'Available Now',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBcVfn29muuVfu_6kpX04E1sLxEr0I68CEFywafg8EFkDA3qudXxDIvAGRBicgw0p5lL5XvDjx-pC2BctCNgGJhZCVHugYPzy0_6zNkwYaSqd-eHxWbRuflG481RRF2lP7qylAMBXpTRxuk_4rUB7rRXgknt8gScPMc9KOje0UwPChxIWoVRkDazcoAduVUXlyJkHlpawvF_jg96tEgKioR3ZDRoL08qrDSjfNlCBcO',
    location: 'Central Library Plaza',
    weeklyRate: '₹299/wk',
  },
  {
    id: 'sony-ps5-controller',
    name: 'Sony PS5 DualSense',
    description: 'Haptic feedback, fully sanitized, USB-C cable.',
    owner: "Aditya R. • CSE '25",
    rating: '4.9',
    reviews: 19,
    rate: '₹99',
    dailyPrice: 99,
    deposit: '₹1,000',
    category: 'tech',
    status: 'Available Now',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCvnpJqoGZ4MHpWvuECRTXDAfyek_69cJSpsZ6_rlQzYISnUdE48I7BpL7MVMVQ8SiOwFwRO2Bp6tt0WRs_owDAlYIwlc2l0XDhVWzrlYAmSvrvvWyOhFs72AVDMXSZXmAUmJ-m2EEvknd7w0AuDwY2P7OpZvJYac3afjoFPiRE0nuqw6iziuFKFVA24_uFAbONap1unZwvqHMV6879leytbvHNtakANm3r26oSebdX',
    location: 'Hostel Block B',
    weeklyRate: '₹599/wk',
  },
  {
    id: 'raymond-blazer',
    name: 'Raymond Slim-Fit Blazer (38R)',
    description: 'Dry-cleaned navy blue suit for placements & MUNs.',
    owner: "Sameer D. • BBA '24",
    rating: '4.7',
    reviews: 11,
    rate: '₹199',
    dailyPrice: 199,
    deposit: '₹700',
    category: 'apparel',
    status: 'Available Now',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDXIwz5FnGF990TG5QPyWI5wvQ1Xg8QfmOw1q1SY5Xl4jJ69HTPU7zOWaJy0lBpuPKjkZN-Nudb16bavEcKNx67dLE2xaVVewA7mby0EGiW8o1XplfHQ3ixfdQ9cWGtJ4l7r0uExokQYoKNbmgcVh5wtKhL4hve1te7NaSFW9wzLYIsu88FW3EW1OnujRAo4wBe-8nKcDQrLyeyLrJaMSqs1RuJdCr5L14VXDrFsD8i',
    location: 'Kandoli Block 1',
    weeklyRate: '₹999/wk',
  },
  {
    id: 'hostel-study-desk',
    name: 'Hostel Study Desk & Lamp',
    description: 'Foldable frame with touch-dimming desk lamp.',
    owner: "Priya N. • Law '25",
    rating: '4.9',
    reviews: 8,
    rate: '₹299',
    dailyPrice: 299,
    deposit: '₹600',
    category: 'tech',
    status: 'Available Weekend',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCeqFD2DE-m0lw64tO5-k3cp0eHOu-Kgcu77wpi75cUowTn-n_ness4rIU1dDKZ6K9Q16TB9r8PxKUw3W74I_DVnFJ9ELt-nzKelBjGqZTElWfJZbvU4oMVSorkd8hFRGK6K5duuyvyVXCNPrv-QQRLPLyZ2S8ev5LHSNzfc2gHhbYo1IzLaP_cvrvaw_ecBKATPyIDJAkYtbwl4F4j5gj134uTlW_igLo5aQ7fJ9n_',
    location: 'Bidholi Campus',
    weeklyRate: '₹1,499/wk',
  },
  {
    id: 'decathlon-cycle',
    name: 'Decathlon Riverside 120',
    description: '8-speed campus commuter cycle with lock & helmet.',
    owner: "Tanmay G. • Mech '25",
    rating: '4.8',
    reviews: 34,
    rate: '₹99',
    dailyPrice: 99,
    deposit: '₹1,500',
    category: 'outdoor',
    status: 'Available Now',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBVfSmRroYzX6JiFPds0QrKCNxnOGvFuoY_7JsOTUV7sZ1aQXCoo6l9nCJB0JYlhaUCs3j1thf9kyDIYqZUHOY9V3WxjzhbreghAvi4eOJLZhz1gFWLcmFCioJtZ3btK3lyX8LN3Gk0K1BmPEbIyvDGipvdyb1w6e5t8c2I4Elau_BQiUdGdCrMsQjAq2w4T9bzGOPUsWLMAObEMXqc71Nf5NygXTtsIUjcsl0kMIJ-',
    location: 'Bidholi Main Gate',
    weeklyRate: '₹499/wk',
  },
  {
    id: 'portronics-projector',
    name: 'Portronics Beem 200 LED',
    description: '1080p full HD projector with HDMI & tripod stand.',
    owner: "Shreya P. • Media '24",
    rating: '5.0',
    reviews: 22,
    rate: '₹399',
    dailyPrice: 399,
    deposit: '₹1,800',
    category: 'tech',
    status: 'Available Now',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCKQxrNvwpKFTlC_WmSuLqbpfoulRPz2MmXue1lV4PON2a1HCSkBabVRT914WlsOVO7v2A_M86dbwabNrl2WCPUme_sY2GXmqPmwXYk48mlzkpUgBFzzkUrZcmUubkRJgUJ2ulzm8kRcqV_P0Tj0H1ruaB0MM-Xv5UWiDuT-lGAOCEGJbAIuFkGLId9n5X7rAC2f0nTrNun0o5lx9_Wr2ACp-Z3hG5YgEfYJAoq4LAb',
    location: 'Central Library Plaza',
    weeklyRate: '₹1,799/wk',
  },
  {
    id: 'canon-eos-r50',
    name: 'Canon EOS R50 4K Mirrorless',
    description: 'Includes 18-45mm lens, dual 64GB SD cards & neck strap.',
    owner: 'Rohan M.',
    rating: '4.9',
    reviews: 28,
    rate: '₹499',
    dailyPrice: 499,
    deposit: '₹1,500',
    category: 'tech',
    status: 'Available Now',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAXTXrob60-JytwE-GhiO8smvUSuG_ARYFpZj4_WQMD6dGqyXqBNZCVgNTXvMi4NOLY1X-9RcADbjH0Ks_BwfM8JHGmGGZqmBpJWCBgO97dd60lbOPvB2xsJWXEerLyBv0VERzorDR-cJLg61DMpnNHPkFQ7Bho27o7QCTgNCMzRbPRb6QYKmG34EBpqaZR3l_ZaRspVDRh-D8_WdT7W2QHgXGgtGdPc0SH6EZTughn',
    location: 'Bidholi Library Plaza',
    weeklyRate: '₹1,999/wk',
  },
  {
    id: 'gopro-hero11',
    name: 'GoPro HERO11 Black Bundle',
    description: 'Waterproof action camera with helmet mount and case.',
    owner: 'Kabir D.',
    rating: '4.9',
    reviews: 17,
    rate: '₹349',
    dailyPrice: 349,
    deposit: '₹1,200',
    category: 'tech',
    status: 'Available Today',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBbb0kAg5nObzSS7IjJxGNtzOoOZ3J-6HNT7M0RCxiD3mNniVMp1FdofWLd39kFJcXbNcrYScXOLbE4FtzfthaPX8fpOOUrW39V6S1ZVGWZ43AAlRrio2LC0N1wzO9-1LNR7ZUeunAlErqGeKIs1jJdGDTYKYKz2BiMHcxmx1OCdCpFdyWndmHQsWqASY9EUNalzx7fb6PXFCCVA_ms06q-v-S2ijHkTw8y3ELPwPha',
    location: 'Bidholi Main Gate',
    weeklyRate: '₹1,799/wk',
  },
  {
    id: 'yonex-racket',
    name: 'Yonex Astrox Twin Racket Set',
    description: 'Two pre-strung rackets with shuttlecocks.',
    owner: 'Pranav J.',
    rating: '4.8',
    reviews: 16,
    rate: '₹69',
    dailyPrice: 69,
    deposit: '₹300',
    category: 'outdoor',
    status: 'Available Now',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBiTi49OWpaaI_RVuUi4t9cEO_2YJY8m51nwFPdgWe4ZtmPdFoLl8xvIgiC7qeVFCTBjV7PzqO_Jtlh0Ck1_j_Ke3sKBhtIBZomOf0EL5ZQ4__xF8K2vm3kM71jib3OQ2CheWDlXRNXK-GP6jVko_xhzMskmlRG4iXlhS04714gs0AvM0Jn4chXUcOf19-yViFEcHwdahNemE_BmletEOy-EVZ-C2cqdHdurDgT2JCI',
    location: 'Food Court Hub',
    weeklyRate: '₹299/wk',
  },
]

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
