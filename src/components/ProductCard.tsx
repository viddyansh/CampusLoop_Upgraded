import { useState } from 'react'
import { Bike, Camera, Heart, Music2, Shirt, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Product, ProductCategory } from '../data/products'
import { useWishlistStore } from '../store/wishlist'

const categoryIcons: Record<ProductCategory, typeof Camera> = {
  tech: Camera,
  music: Music2,
  apparel: Shirt,
  outdoor: Bike,
}

function ProductImage({ product }: { product: Product }) {
  const [failed, setFailed] = useState(false)
  const FallbackIcon = categoryIcons[product.category]
  return (
    <div className={`product-image${failed ? ' image-failed' : ''}`}>
      {failed && <div className="image-fallback" aria-label={`${product.name} image unavailable`}><FallbackIcon size={34} /></div>}
      {!failed && <img src={product.image} alt={product.name} loading={product.id === 'canon-eos-1500d' ? 'eager' : 'lazy'} decoding="async" onError={() => setFailed(true)} />}
    </div>
  )
}

export default function ProductCard({ product, variant = 'featured' }: { product: Product; variant?: 'featured' | 'market' }) {
  const productIds = useWishlistStore((state) => state.productIds)
  const toggle = useWishlistStore((state) => state.toggle)
  const saved = productIds.includes(product.id)

  return (
    <article className={`rental-card product-card-${variant}`}>
      <Link className="product-card-image-link" to={`/product/${product.id}`} aria-label={`View ${product.name}`}>
        <ProductImage product={product} />
        <div className="product-card-badges">
          <span>{variant === 'market' ? product.categoryLabel ?? (product.category === 'tech' ? 'Electronics' : product.category) : 'Campus pick'}</span>
          <span className="product-status">{product.status}</span>
        </div>
      </Link>
      <button
        className={`wishlist-button${saved ? ' saved' : ''}`}
        type="button"
        aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
        aria-pressed={saved}
        onClick={() => toggle(product.id)}
      >
        <Heart size={19} fill={saved ? 'currentColor' : 'none'} />
      </button>
      <div className="product-info">
        <div className="product-meta">
          <span><Star size={14} fill="currentColor" /> <b>{product.rating}</b> ({product.reviews})</span>
          <small>{variant === 'market' ? product.location : product.owner}</small>
        </div>
        <Link className="product-card-title" to={`/product/${product.id}`}><h3>{product.name}</h3></Link>
        <p>{product.description}</p>
        <div className="product-price-row">
          <strong>{product.rate}<span>/day</span></strong>
          {variant === 'market' && <small>{product.weeklyRate}</small>}
        </div>
      </div>
      <div className="product-card-actions">
        {variant === 'market' && <Link className="button button-light quick-view-button" to={`/product/${product.id}`}>Quick View</Link>}
        <Link className="button button-dark rent-button" to={`/product/${product.id}`}>Rent Now</Link>
      </div>
      <span className="product-demo-label">Sample listing</span>
    </article>
  )
}
