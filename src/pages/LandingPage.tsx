import { useMemo, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Camera,
  Check,
  CircleDollarSign,
  Clock3,
  Compass,
  Dumbbell,
  Gamepad2,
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
import { usePlatformSettings } from '../store/platformSettings'
import { useProductStore } from '../store/products'
import { UPES_STUDENT_EMAIL_DOMAIN } from '../utils/studentEmail'

const categories = [
  { name: 'Electronics', count: 'Sample · 140+ items', icon: PackageCheck, filter: 'tech' },
  { name: 'Cameras & Gear', count: 'Sample · 45+ items', icon: Camera, filter: 'tech' },
  { name: 'Books & Study', count: 'Sample · 320+ items', icon: BookOpen, filter: 'tech' },
  { name: 'Hostel Living', count: 'Sample · 85+ items', icon: Compass, filter: 'tech' },
  { name: 'Instruments', count: 'Sample · 60+ items', icon: Music2, filter: 'music' },
  { name: 'Formal Wear', count: 'Sample · 110+ items', icon: Shirt, filter: 'apparel' },
  { name: 'Sports & Fitness', count: 'Sample · 95+ items', icon: Dumbbell, filter: 'outdoor' },
  { name: 'Gaming & Consoles', count: 'Sample · 50+ items', icon: Gamepad2, filter: 'tech' },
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
  const commissionPercent = usePlatformSettings((state) => state.commissionPercent)
  const [productFilter, setProductFilter] = useState<string>('all')
  const [heroQuery, setHeroQuery] = useState('')
  const [heroCategory, setHeroCategory] = useState('all')
  const [duration, setDuration] = useState('daily')
  const [ecoItems, setEcoItems] = useState(4)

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
                <span className="badge badge-campus"><BadgeCheck size={15} /> UPES Dehradun <span className="muted">• Sample: 4,200+ students</span></span>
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
                <span className="live-tag"><i />Sample data · 18 rentals at Bidholi</span>
                <div className="showcase-caption">
                  <span>Sample 15-minute handover estimate</span>
                  <strong>Canon 1500D Kit • Food Court Hub</strong>
                  <p>Sample rental · Tech Fest media coverage</p>
                </div>
              </div>
              <div className="hero-stats">
                <div><span>Sample Student Savings</span><strong>₹18.4L+</strong><small>Saved vs retail</small></div>
                <div><span>Sample Circulation</span><strong>3,420</strong><small>Listed items</small></div>
                <div><span>Sample Returns</span><strong>99.4%</strong><small>On-time rate</small></div>
              </div>
            </div>
          </div>
        </section>

        <section className="trust-band" aria-label="CampusLoop trust benefits">
          <div className="container trust-grid">
            <TrustCard icon={<ShieldCheck />} title="Student Community">Student verification is simulated for this demonstration.</TrustCard>
            <TrustCard icon={<CircleDollarSign />} title="Refundable Deposits">Security deposits are separate from rental charges and platform revenue.</TrustCard>
            <TrustCard icon={<CircleDollarSign />} title="Sample Rental Pricing">Mock peer rentals start from ₹49/day at UPES.</TrustCard>
            <TrustCard icon={<Leaf />} title="Circular Economy">Encourages reuse and can help keep dorm essentials in circulation longer.</TrustCard>
          </div>
        </section>

        <section className="container section categories-section">
          <SectionHeading
            eyebrow="Campus Loops Inventory"
            title="Popular Categories"
            description="Illustrative marketplace inventory around UPES."
            link="View all categories"
            onLinkClick={goToRentals}
          />
          <div className="category-grid">
            {categories.map(({ name, count, icon: Icon, filter }) => (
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
                <span><strong>{name}</strong><small>{count}</small></span>
              </button>
            ))}
          </div>
        </section>

        <section className="rentals-section section" id="featured-rentals">
          <div className="container">
            <SectionHeading
              eyebrow="Sample Listings"
              title="Featured Campus Rentals"
              description="Sample student-owned listings for campus handover."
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
            <div className="product-grid">
              {visibleProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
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
            <StepCard number="1" title="Discover Nearby" icon={<MapPin />}>Browse sample peer listings around the UPES Bidholi &amp; Kandoli campuses.</StepCard>
            <StepCard number="2" title="Book & Secure" icon={<ShieldCheck />}>Review dates and a refundable security deposit in this demonstration flow.</StepCard>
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
                  'Student community listings and sample lender ratings',
                ]}
                metricLabel="Sample student savings"
                metric="₹4,200/semester"
                action="Find an Item"
                onAction={goToRentals}
              />
              <ValueCard
                lender
                label="For Student Lenders"
                title="Turn idle gear into sample rental earnings."
                description="Your camera sits in a bag 25 days a month. Your electric kettle, cycle, or guitar could be offsetting your hostel living expenses automatically."
                points={[
                  'Set your own custom daily, weekend, and weekly rental pricing',
                  `${commissionPercent}% demonstration platform commission on completed rentals`,
                  'Review renter requests and inspect condition at handover',
                ]}
                metricLabel="Sample lender earnings"
                metric="₹11,400/month"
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
              <div><strong>Free listings</strong><span>Demo marketplace · {commissionPercent}% rental commission</span></div>
              <div><strong>Demo flow</strong><span>No real student verification</span></div>
              <div><strong>&lt; 15 Mins</strong><span>Sample handover time</span></div>
            </div>
          </div>
          <div className="verify-card">
            <span className="verify-icon"><Users size={27} /></span>
            <h3>Are you at UPES?</h3>
            <p>Preview the simulated student verification flow with an @{UPES_STUDENT_EMAIL_DOMAIN} address.</p>
            <button className="button button-lime" type="button" onClick={() => navigate('/register')}>Verify with @{UPES_STUDENT_EMAIL_DOMAIN}</button>
          </div>
        </section>

        <section className="impact-section section" id="impact">
          <div className="container impact-layout">
            <div className="eco-card">
              <div className="eco-card-heading"><strong>Sample Eco Metric Tracker</strong><span><Leaf size={15} /> Demo data</span></div>
              <Progress label="Sample Carbon Emissions Avoided" value="4,820 kg CO₂e" width="78%" note="Illustrative campus estimate" />
              <Progress label="Sample E-Waste Diverted" value="612 kg" width="64%" note="Illustrative reused-equipment estimate" />
              <div className="eco-calculator">
                <strong>Calculate Your Semester Footprint:</strong>
                <div className="range-line">
                  <input type="range" min="1" max="10" value={ecoItems} onChange={(event) => setEcoItems(Number(event.target.value))} aria-label="Number of items rented" />
                  <b>{ecoItems} items</b>
                </div>
                <p>By renting {ecoItems} items, you save <strong>₹{(ecoItems * 1700).toLocaleString('en-IN')}</strong> and keep <strong>{(ecoItems * 3.55).toFixed(1)} kg CO₂</strong> out of the atmosphere!</p>
              </div>
            </div>
            <div className="impact-copy">
              <span className="eyebrow">Circular Campus Movement · Sample Estimates</span>
              <h2>Every Rental Fights Collegiate Overconsumption.</h2>
              <p>CampusLoop demonstrates how a circular sharing system could keep useful gear in use across student batches.</p>
              <div className="impact-metrics">
                <div><strong><Recycle size={21} /> 8.4 Lifecycles</strong><span>Average equipment re-utilization before retirement</span></div>
                <div><strong><PackageCheck size={21} /> 92% Reduction</strong><span>In graduation move-out waste across partner dorms</span></div>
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
    '1': 'Browse sample campus listings',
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

function Progress({ label, value, width, note }: { label: string; value: string; width: string; note: string }) {
  return (
    <div className="progress-block">
      <div><span>{label}</span><strong>{value}</strong></div>
      <div className="progress-track"><span style={{ width }} /></div>
      <small>{note}</small>
    </div>
  )
}

