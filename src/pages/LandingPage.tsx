import { useMemo, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  Camera,
  Check,
  CircleDollarSign,
  Clock3,
  Dumbbell,
  Leaf,
  MapPin,
  Music2,
  PackageCheck,
  Recycle,
  Search,
  ShieldCheck,
  Shirt,
  Users,
} from 'lucide-react'
import ProductCard from '../components/ProductCard'
import DatabaseState from '../components/DatabaseState'
import { usePlatformSettings } from '../store/platformSettings'
import { useProductStore } from '../store/products'
import { useMarketplaceStats } from '../store/marketplaceStats'
import { UPES_STUDENT_EMAIL_DOMAIN } from '../utils/studentEmail'

const categories = [
  { name: 'Electronics & Study', icon: PackageCheck, filter: 'tech' },
  { name: 'Musical Instruments', icon: Music2, filter: 'music' },
  { name: 'Apparel', icon: Shirt, filter: 'apparel' },
  { name: 'Sports & Outdoors', icon: Dumbbell, filter: 'outdoor' },
]

const filters = [
  { label: 'All', value: 'all' },
  { label: 'Electronics', value: 'tech' },
  { label: 'Instruments', value: 'music' },
  { label: 'Formal Wear', value: 'apparel' },
  { label: 'Sports', value: 'outdoor' },
] as const

export default function LandingPage() {
  const navigate = useNavigate()
  const products = useProductStore((state) => state.products)
  const productsLoading = useProductStore((state) => state.isLoading)
  const productsLoaded = useProductStore((state) => state.hasLoaded)
  const productsError = useProductStore((state) => state.error)
  const refreshProducts = useProductStore((state) => state.refresh)
  const commissionPercent = usePlatformSettings((state) => state.commissionPercent)
  const stats = useMarketplaceStats()
  const [productFilter, setProductFilter] = useState<string>('all')
  const [heroQuery, setHeroQuery] = useState('')
  const [heroCategory, setHeroCategory] = useState('all')
  const [duration, setDuration] = useState('daily')
  const featuredProduct = products[0]
  const statistic = (value: number | null) =>
    stats.error ? 'Unavailable' : stats.isLoading || value === null ? '…' : String(value)

  const visibleProducts = useMemo(() => {
    return productFilter === 'all'
      ? products.slice(0, 8)
      : products.filter((product) => product.category === productFilter).slice(0, 8)
  }, [productFilter, products])

  const goToRentals = () => {
    document.getElementById('featured-rentals')?.scrollIntoView({ behavior: 'smooth' })
  }

  const runSearch = () => {
    const params = new URLSearchParams()
    if (heroQuery.trim()) params.set('q', heroQuery.trim())
    if (heroCategory !== 'all') params.set('category', heroCategory)
    if (duration !== 'daily') params.set('duration', duration)
    const search = params.toString()
    navigate(`/explore${search ? `?${search}` : ''}`)
  }

  return (
    <div className="site-shell">
      <main id="home">
        <section className="hero-section">
          <div className="hero-glow" />
          <div className="container hero-layout">
            <div className="hero-copy">
              <div className="hero-badges">
                <span className="badge badge-lime"><Recycle size={15} /> Rent Smart. Earn More. Waste Less.</span>
                <span className="badge badge-campus"><BadgeCheck size={15} /> UPES Dehradun</span>
              </div>
              <div>
                <h1>Why Buy When You Can <span>Rent?</span></h1>
                <p className="hero-description">
                  Discover, rent, and lend dorm and college essentials within a student community at UPES. Listings are designed for local campus pickup.
                </p>
              </div>
              <div className="hero-ctas">
                <Link className="button button-lime button-large" to="/explore"><Search size={17} /> Explore Rentals</Link>
                <a className="button button-light button-large" href="#dual-value-prop"><CircleDollarSign size={18} /> Start Earning</a>
              </div>
              <div className="search-module">
                <div className="search-row">
                  <label className="search-field">
                    <Search size={18} />
                    <input
                      value={heroQuery}
                      onChange={(event) => setHeroQuery(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') runSearch()
                      }}
                      placeholder="DSLR camera, guitar, scientific calc..."
                      aria-label="Search items"
                    />
                  </label>
                  <label className="select-field">
                    <PackageCheck size={17} />
                    <select value={heroCategory} onChange={(event) => setHeroCategory(event.target.value)} aria-label="Choose a category">
                      <option value="all">All Categories</option>
                      <option value="electronics">Electronics</option>
                      <option value="cameras">Cameras &amp; Gear</option>
                      <option value="music">Instruments</option>
                      <option value="books">Books &amp; Study</option>
                      <option value="hostel">Hostel Living</option>
                      <option value="sports">Sports Gear</option>
                    </select>
                  </label>
                  <label className="select-field">
                    <Clock3 size={17} />
                    <select value={duration} onChange={(event) => setDuration(event.target.value)} aria-label="Choose rental duration">
                      <option value="daily">Daily</option>
                      <option value="weekend">Weekend Pass</option>
                      <option value="weekly">Weekly</option>
                    </select>
                  </label>
                  <button className="button button-dark search-button" type="button" onClick={runSearch}>Search <ArrowRight size={16} /></button>
                </div>
                <p className="deposit-note"><ShieldCheck size={16} /><span><strong>Demo deposit note:</strong> Refundable security deposits are separate from rental charges and are not platform revenue.</span></p>
              </div>
            </div>
            <div className="hero-showcase">
              <div className="showcase-image">
                <div className="hero-image-fallback" aria-hidden="true"><Camera size={48} /></div>
                <img
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuB7H12K0CHwcwvHWLpZhD_YlHwyR-nCJxk9mgOPlR2qStakwNYWC8d-Bx12vIjzfw9_ZNpWsG94kWlbzbB7hlPmk3zx1Syqf2VJKINu8Sy2KDMjQsh26gmQg19hoEPiJLJiAL5EAGVNrk5Lq2R6cIueG-L5j7CIKRwuNH3eU7qKZGGn8m2bThT_Pe9Xfi0TDbSyYwuRbndePgc2egyFYyXzCZb58ehB4vTJPI6WOcgt"
                  alt="Students exchanging camera gear at the UPES campus"
                  onError={(event) => event.currentTarget.classList.add('is-broken')}
                />
                <div className="image-shade" />
                <span className="live-tag"><i />{statistic(stats.completedRentals)} completed rentals</span>
                <div className="showcase-caption">
                  <span>{featuredProduct?.location ?? 'UPES Dehradun'}</span>
                  <strong>{featuredProduct?.name ?? 'Student-to-student rentals'}</strong>
                  <p>{featuredProduct ? `${featuredProduct.owner} · ${featuredProduct.rate} per day` : 'List or discover items in your campus community.'}</p>
                </div>
              </div>
              <div className="hero-stats">
                <div><span>Active Listings</span><strong>{statistic(stats.activeListings)}</strong><small>Available on CampusLoop</small></div>
                <div><span>Completed Rentals</span><strong>{statistic(stats.completedRentals)}</strong><small>Recorded in the database</small></div>
                <div><span>Product Reviews</span><strong>{statistic(stats.totalReviews)}</strong><small>From completed rentals</small></div>
              </div>
            </div>
          </div>
        </section>

        <section className="trust-band" aria-label="CampusLoop trust benefits">
          <div className="container trust-grid">
            <TrustCard icon={<ShieldCheck />} title="Student Community">Student accounts use UPES student email and database-backed verification.</TrustCard>
            <TrustCard icon={<CircleDollarSign />} title="Refundable Deposits">Security deposits are separate from rental charges and platform revenue.</TrustCard>
            <TrustCard icon={<CircleDollarSign />} title="Lender-set Rental Pricing">Browse rates published by UPES student lenders.</TrustCard>
            <TrustCard icon={<Leaf />} title="Circular Economy">Encourages reuse and can help keep dorm essentials in circulation longer.</TrustCard>
          </div>
        </section>

        <section className="container section categories-section">
          <SectionHeading
            eyebrow="Campus Loops Inventory"
            title="Popular Categories"
            description="Explore student listings currently available around UPES."
            link="View all categories"
            onLinkClick={goToRentals}
          />
          <div className="category-grid">
            {categories.map(({ name, icon: Icon, filter }) => (
              <button
                className="category-card"
                key={name}
                type="button"
                onClick={() => {
                  setProductFilter(filter)
                  goToRentals()
                }}
              >
                <span className="category-icon"><Icon size={25} /></span>
                <span><strong>{name}</strong><small>{productsError ? 'Unavailable' : productsLoaded ? `${products.filter((product) => product.category === filter).length} listings` : 'Loading listings'}</small></span>
              </button>
            ))}
          </div>
        </section>

        <section className="rentals-section section" id="featured-rentals">
          <div className="container">
            <SectionHeading
              eyebrow="Marketplace"
              title="Featured Campus Rentals"
              description="Available student-owned listings for campus handover."
            />
            <div className="rental-toolbar">
              <div className="filter-chips" role="group" aria-label="Filter featured rentals">
                {filters.map((filter) => (
                  <button
                    className={`filter-chip${productFilter === filter.value ? ' selected' : ''}`}
                    key={filter.value}
                    type="button"
                    onClick={() => setProductFilter(filter.value)}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            </div>
            {productsError ? (
              <DatabaseState error={productsError} onRetry={() => { void refreshProducts().catch(() => undefined) }} />
            ) : productsLoading || !productsLoaded ? (
              <DatabaseState loading />
            ) : products.length === 0 ? (
              <DatabaseState
                emptyTitle="No items listed yet. Be the first to list something on CampusLoop!"
                emptyDescription="Create the first listing for the UPES community."
                emptyAction={<Link className="button button-dark" to="/list-item">List an Item</Link>}
              />
            ) : visibleProducts.length ? (
              <div className="product-grid">
                {visibleProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <DatabaseState emptyTitle="No listings in this category yet" emptyDescription="Choose another category or browse the full marketplace." emptyAction={<Link className="button button-dark" to="/explore">Explore all listings</Link>} />
            )}
          </div>
        </section>

        <section className="container section how-section" id="how-it-works">
          <SectionHeading
            centered
            eyebrow="Campus Handover"
            title="How CampusLoop Works"
            description="A simple 4-step workflow for coordinating peer exchanges around campus."
          />
          <div className="steps-grid">
            <StepCard number="1" title="Discover Nearby" icon={<MapPin />}>Browse student listings around the UPES Bidholi &amp; Kandoli campuses.</StepCard>
            <StepCard number="2" title="Book & Secure" icon={<ShieldCheck />}>Review rental dates and any refundable security deposit before requesting a booking.</StepCard>
            <StepCard number="3" title="Campus Hub Meet" icon={<Users />}>Coordinate a handover at campus locations such as the Food Court, Central Library, or Gate 1.</StepCard>
            <StepCard number="4" title="Return & Refund" icon={<Check />}>Confirm item condition and coordinate any deposit return with the lender.</StepCard>
          </div>
        </section>

        <section className="dual-section section" id="dual-value-prop">
          <div className="container">
            <SectionHeading
              centered
              eyebrow="Built for Campus Win-Win"
              title="Made for Renters & Lenders"
              description="Whether you want to save your pocket money or earn recurring monthly cash from dormant assets."
            />
            <div className="value-grid">
              <ValueCard
                label="For Student Renters"
                title="Save on gear you only need for a short time."
                description="College needs are temporary: end-term presentations, hackathons, one-off cultural fests, and road trips. Why lock capital in things you will only use twice?"
                points={[
                  'Avoid buying and storing gear needed only occasionally',
                  'Browse listings near campus locations',
                  'Student community listings and lender reviews',
                ]}
                metricLabel="Browse listings"
                metric="Only what you need"
                action="Find an Item"
                onAction={goToRentals}
              />
              <ValueCard
                lender
                label="For Student Lenders"
                title="Earn from gear you already own."
                description="Your camera sits in a bag 25 days a month. Your electric kettle, cycle, or guitar could be offsetting your hostel living expenses automatically."
                points={[
                  'Set your own custom daily, weekend, and weekly rental pricing',
                  `${commissionPercent}% platform commission on completed rentals`,
                  'Review renter requests and inspect condition at handover',
                ]}
                metricLabel="Listing fee"
                metric="Free"
                action="List Dorm Item"
                onAction={() => navigate('/list-item')}
              />
            </div>
          </div>
        </section>

        <section className="container section campus-banner">
          <div className="banner-copy">
            <span className="banner-eyebrow">Hyperlocal UPES Network</span>
            <h2>Your Campus. Your Community.<br className="desktop-break" /> Your Marketplace.</h2>
            <p>CampusLoop is designed around student listings and familiar campus landmarks for convenient peer-to-peer exchanges.</p>
            <div className="banner-stats">
              <div><strong>Free listings</strong><span>{commissionPercent}% commission on rental charges</span></div>
              <div><strong>UPES Dehradun</strong><span>Campus-focused marketplace</span></div>
              <div><strong>Student accounts</strong><span>Email verification required</span></div>
            </div>
          </div>
          <div className="verify-card">
            <span className="verify-icon"><Users size={27} /></span>
            <h3>Are you at UPES?</h3>
            <p>Create an account with an @{UPES_STUDENT_EMAIL_DOMAIN} address and verify your email.</p>
            <button className="button button-lime" type="button" onClick={() => navigate('/register')}>Join with @{UPES_STUDENT_EMAIL_DOMAIN}</button>
          </div>
        </section>

        <section className="impact-section section" id="impact">
          <div className="container impact-layout">
            <div className="eco-card">
              <div className="eco-card-heading"><strong>Campus Marketplace Activity</strong><span><Leaf size={15} /> Live records</span></div>
              <div className="eco-live-stat"><span>Completed Rentals</span><strong>{statistic(stats.completedRentals)}</strong><small>Counted from completed database bookings</small></div>
              <div className="eco-live-stat"><span>Active Listings</span><strong>{statistic(stats.activeListings)}</strong><small>Approved listings available to students</small></div>
              <p className="eco-calculator">Marketplace activity reflects database records only. Environmental impact estimates are not shown until supported by verified data.</p>
            </div>
            <div className="impact-copy">
              <span className="eyebrow">Circular Campus Movement</span>
              <h2>Every Rental Fights Collegiate Overconsumption.</h2>
              <p>CampusLoop helps students share useful gear instead of buying items they only need temporarily.</p>
              <div className="impact-metrics">
                <div><strong><Recycle size={21} /> Reuse</strong><span>Keep useful items in circulation between students.</span></div>
                <div><strong><PackageCheck size={21} /> Share</strong><span>Rent campus essentials only when you need them.</span></div>
              </div>
            </div>
          </div>
        </section>
      </main>

    </div>
  )
}

function TrustCard({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return <article className="trust-card"><span className="trust-icon">{icon}</span><div><h3>{title}</h3><p>{children}</p></div></article>
}

function SectionHeading({
  eyebrow,
  title,
  description,
  centered = false,
  link,
  onLinkClick,
}: {
  eyebrow: string
  title: string
  description: string
  centered?: boolean
  link?: string
  onLinkClick?: () => void
}) {
  return (
    <div className={`section-heading${centered ? ' centered' : ''}`}>
      <div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2><p>{description}</p></div>
      {link && <button className="section-link" type="button" onClick={onLinkClick}>{link}<ArrowRight size={16} /></button>}
    </div>
  )
}

function StepCard({ number, title, icon, children }: { number: string; title: string; icon: ReactNode; children: ReactNode }) {
  const stepNotes: Record<string, string> = {
    '1': 'Browse UPES campus listings',
    '2': 'Refundable deposit shown separately',
    '3': 'Coordinate handover with lender',
    '4': 'Confirm condition and deposit return',
  }
  return (
    <article className="step-card">
      <div><span className={`step-number step-${number}`}>{number}</span><h3>{title}</h3><p>{children}</p></div>
      <span className="step-note">{icon}{stepNotes[number]}</span>
    </article>
  )
}

function ValueCard({
  lender = false,
  label,
  title,
  description,
  points,
  metricLabel,
  metric,
  action,
  onAction,
}: {
  lender?: boolean
  label: string
  title: string
  description: string
  points: string[]
  metricLabel: string
  metric: string
  action: string
  onAction: () => void
}) {
  return (
    <article className={`value-card${lender ? ' lender-card' : ''}`}>
      <div>
        <span className="value-label">{lender ? <CircleDollarSign size={15} /> : <BadgeCheck size={15} />}{label}</span>
        <h3>{title}</h3>
        <p>{description}</p>
        <ul>{points.map((point) => <li key={point}><Check size={18} />{point}</li>)}</ul>
      </div>
      <div className="value-footer"><div><small>{metricLabel}</small><strong>{metric}</strong></div><button className={`button ${lender ? 'button-lime' : 'button-dark'}`} type="button" onClick={onAction}>{action}<ArrowRight size={15} /></button></div>
    </article>
  )
}


