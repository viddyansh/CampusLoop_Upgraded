import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Check, RotateCcw, Search, ShieldCheck, SlidersHorizontal, X } from 'lucide-react'
import ProductCard from '../components/ProductCard'
import DatabaseState from '../components/DatabaseState'
import { type ProductCategory } from '../data/products'
import { usePlatformSettings } from '../store/platformSettings'
import { useProductStore } from '../store/products'
import { useWishlistStore } from '../store/wishlist'
import { useMarketplaceStats } from '../store/marketplaceStats'

const categoryOptions: { label: string; value: string; category?: ProductCategory }[] = [
  { label: 'All Items', value: 'all' },
  { label: 'Cameras', value: 'cameras', category: 'tech' },
  { label: 'Electronics', value: 'electronics', category: 'tech' },
  { label: 'Study Gear', value: 'study', category: 'tech' },
  { label: 'Instruments', value: 'music', category: 'music' },
  { label: 'Formal Wear', value: 'apparel', category: 'apparel' },
  { label: 'Gaming', value: 'gaming', category: 'tech' },
  { label: 'Hostel Living', value: 'hostel', category: 'tech' },
  { label: 'Sports', value: 'outdoor', category: 'outdoor' },
]

function categoryFromParam(value: string | null) {
  if (!value) return 'all'
  const normalizedValue = value === 'books' ? 'study' : value === 'sports' ? 'outdoor' : value
  if (['all', 'music', 'apparel', 'outdoor'].includes(normalizedValue)) return normalizedValue
  if (['cameras', 'electronics', 'study', 'gaming', 'hostel', 'tech'].includes(normalizedValue)) return normalizedValue
  return 'all'
}

function filterCategory(value: string, category: ProductCategory) {
  if (value === 'all') return true
  if (['cameras', 'electronics', 'study', 'gaming', 'hostel', 'tech'].includes(value)) return category === 'tech'
  return category === value
}

export default function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState(searchParams.get('q') ?? '')
  const [category, setCategory] = useState(() => categoryFromParam(searchParams.get('category')))
  const [maxPrice, setMaxPrice] = useState(1500)
  const [availableToday, setAvailableToday] = useState(false)
  const [ratingFloor, setRatingFloor] = useState(0)
  const [wishlistOnly, setWishlistOnly] = useState(false)
  const [sort, setSort] = useState('recommended')
  const products = useProductStore((state) => state.products)
  const isLoading = useProductStore((state) => state.isLoading)
  const hasLoaded = useProductStore((state) => state.hasLoaded)
  const error = useProductStore((state) => state.error)
  const refresh = useProductStore((state) => state.refresh)
  const commissionPercent = usePlatformSettings((state) => state.commissionPercent)
  const stats = useMarketplaceStats()
  const wishlist = useWishlistStore((state) => state.productIds)
  const statisticsText = (value: number | null) =>
    stats.error ? 'Unavailable' : stats.isLoading || value === null ? 'Loading statistics' : String(value)

  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    const result = products.filter((product) => {
      const matchesQuery =
        !normalizedQuery ||
        `${product.name} ${product.description} ${product.owner} ${product.location}`
          .toLowerCase()
          .includes(normalizedQuery)
      return (
        matchesQuery &&
        filterCategory(category, product.category) &&
        product.dailyPrice <= maxPrice &&
        (!availableToday || product.status === 'Available Now' || product.status === 'Available Today') &&
        (ratingFloor === 0 || Number(product.rating) >= ratingFloor) &&
        (!wishlistOnly || wishlist.includes(product.id))
      )
    })

    if (sort === 'price-asc') result.sort((first, second) => first.dailyPrice - second.dailyPrice)
    if (sort === 'price-desc') result.sort((first, second) => second.dailyPrice - first.dailyPrice)
    if (sort === 'popular') result.sort((first, second) => second.reviews - first.reviews)
    return result
  }, [availableToday, category, maxPrice, products, query, ratingFloor, sort, wishlist, wishlistOnly])

  const updateQuery = (value: string) => {
    setQuery(value)
    const next = new URLSearchParams(searchParams)
    if (value.trim()) next.set('q', value.trim())
    else next.delete('q')
    setSearchParams(next, { replace: true })
  }

  const updateCategory = (value: string) => {
    setCategory(value)
    const next = new URLSearchParams(searchParams)
    if (value === 'all') next.delete('category')
    else next.set('category', value)
    setSearchParams(next, { replace: true })
  }

  const resetFilters = () => {
    setQuery('')
    setCategory('all')
    setMaxPrice(1500)
    setAvailableToday(false)
    setRatingFloor(0)
    setWishlistOnly(false)
    setSort('recommended')
    setSearchParams({}, { replace: true })
  }

  return (
    <main className="explore-page">
      <section className="explore-search-band">
        <div className="container">
          <div className="explore-campus-row">
            <span className="explore-campus-badge"><ShieldCheck size={15} /> UPES Dehradun <i>• Bidholi &amp; Kandoli Hubs</i></span>
            <div className="explore-sample-stats">
              <span><i /> {statisticsText(stats.activeListings)} active listings</span>
              <span>{statisticsText(stats.completedRentals)} completed rentals</span>
              <span>{commissionPercent}% platform commission on rental charges</span>
            </div>
          </div>
          <label className="explore-search-box">
            <Search size={20} />
            <input
              value={query}
              onChange={(event) => updateQuery(event.target.value)}
              placeholder="Search UPES listings: cameras, calculators, guitars..."
              aria-label="Search marketplace listings"
            />
            {query && <button type="button" onClick={() => updateQuery('')} aria-label="Clear search"><X size={17} /></button>}
          </label>
          <div className="explore-categories" aria-label="Marketplace categories">
            {categoryOptions.map((option) => (
              <button
                type="button"
                key={option.value}
                className={`explore-category${category === option.value ? ' active' : ''}`}
                onClick={() => updateCategory(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="container explore-layout">
        <aside className="filter-sidebar">
          <div className="filter-panel">
            <div className="filter-panel-heading">
              <h2><SlidersHorizontal size={17} /> Filters</h2>
              <button type="button" onClick={resetFilters}><RotateCcw size={13} /> Reset All</button>
            </div>
            <div className="filter-field">
              <div className="filter-label-row"><strong>Daily Budget</strong><span>Up to ₹{maxPrice.toLocaleString('en-IN')}</span></div>
              <input type="range" min="0" max="1500" step="50" value={maxPrice} onChange={(event) => setMaxPrice(Number(event.target.value))} aria-label="Maximum daily rental price" />
              <div className="price-boundaries"><span><small>MIN</small>₹0</span><span><small>MAX</small>₹{maxPrice.toLocaleString('en-IN')}</span></div>
            </div>
            <div className="filter-field">
              <strong className="filter-label">Category</strong>
              <div className="filter-category-list">
                {categoryOptions.slice(1).map((option) => (
                  <label key={option.value}>
                    <input type="radio" name="category" checked={category === option.value} onChange={() => updateCategory(option.value)} />
                    <span>{option.label}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="filter-field">
              <strong className="filter-label">Pickup Readiness</strong>
              <label className="filter-check"><input type="checkbox" checked={availableToday} onChange={(event) => setAvailableToday(event.target.checked)} /><span>Available today</span></label>
            </div>
            <div className="filter-field">
              <strong className="filter-label">Lender Rating</strong>
              <label className="filter-check"><input type="radio" name="rating" checked={ratingFloor === 4.5} onChange={() => setRatingFloor(4.5)} /><span>4.5★ and above</span></label>
              <label className="filter-check"><input type="radio" name="rating" checked={ratingFloor === 4} onChange={() => setRatingFloor(4)} /><span>4.0★ and above</span></label>
              <label className="filter-check"><input type="radio" name="rating" checked={ratingFloor === 0} onChange={() => setRatingFloor(0)} /><span>Any rating</span></label>
            </div>
            <div className="filter-field">
              <strong className="filter-label">Saved Items</strong>
              <label className="filter-check"><input type="checkbox" checked={wishlistOnly} onChange={(event) => setWishlistOnly(event.target.checked)} /><span>Show wishlist only</span></label>
            </div>
            <div className="filter-demo-note"><ShieldCheck size={16} /><span>Security deposits are refundable and are not platform revenue.</span></div>
          </div>
        </aside>

        <section className="market-results">
          <div className="market-results-head">
            <div>
              <div className="market-results-title"><h1>Explore Rentals</h1>{hasLoaded && !error && <span>{filteredProducts.length} listings</span>}</div>
              <p>Student listings for UPES Dehradun campus handover.</p>
            </div>
            <label className="sort-picker">Sort by:
              <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort listings">
                <option value="recommended">Recommended &amp; Proximity</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="popular">Most Popular on Campus</option>
              </select>
            </label>
          </div>
          {(query || category !== 'all' || maxPrice < 1500 || availableToday || ratingFloor > 0 || wishlistOnly) && (
            <div className="active-filter-row">
              <span>Active filters:</span>
              {query && <button type="button" onClick={() => updateQuery('')}>{query}<X size={13} /></button>}
              {category !== 'all' && <button type="button" onClick={() => updateCategory('all')}>{categoryOptions.find((option) => option.value === category)?.label}<X size={13} /></button>}
              {maxPrice < 1500 && <button type="button" onClick={() => setMaxPrice(1500)}>Max ₹{maxPrice}/day<X size={13} /></button>}
              {(availableToday || ratingFloor > 0 || wishlistOnly) && <button type="button" onClick={resetFilters}>Other filters<X size={13} /></button>}
              <button className="clear-all-filters" type="button" onClick={resetFilters}>Clear All</button>
            </div>
          )}
          {error ? (
            <DatabaseState loading={false} error={error} onRetry={() => { void refresh().catch(() => undefined) }} />
          ) : isLoading || !hasLoaded ? (
            <DatabaseState loading />
          ) : products.length === 0 ? (
            <DatabaseState
              emptyTitle="No items listed yet. Be the first to list something on CampusLoop!"
              emptyDescription="Add the first student listing to the UPES marketplace."
              emptyAction={<Link className="button button-dark" to="/list-item">List an Item</Link>}
            />
          ) : filteredProducts.length ? (
            <div className="market-product-grid">
              {filteredProducts.map((product) => <ProductCard key={product.id} product={product} variant="market" />)}
            </div>
          ) : (
            <div className="market-empty">
              <Search size={30} />
              <h2>No rentals match these filters</h2>
              <p>Try a different search, category, or daily budget.</p>
              <button className="button button-dark" type="button" onClick={resetFilters}>Reset filters</button>
            </div>
          )}
          <p className="results-note"><Check size={14} /> Prices are set by student lenders. Platform commission is {commissionPercent}% of rental charges; refundable deposits are excluded.</p>
        </section>
      </div>
    </main>
  )
}
