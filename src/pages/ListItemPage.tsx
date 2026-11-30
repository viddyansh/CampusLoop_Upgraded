import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, BadgeCheck, Camera, Check, ImagePlus, Info, MapPin, ShieldCheck, Trash2 } from 'lucide-react'
import { formatRupees, type Product, type ProductCategory } from '../data/products'
import { usePlatformSettings } from '../store/platformSettings'
import { useProductStore } from '../store/products'
import { useStudentSession } from '../store/studentSession'

const categoryOptions: { label: string; category: ProductCategory }[] = [
  { label: 'Cameras', category: 'tech' },
  { label: 'Electronics', category: 'tech' },
  { label: 'Study Gear', category: 'tech' },
  { label: 'Musical Instruments', category: 'music' },
  { label: 'Formal Wear', category: 'apparel' },
  { label: 'Sports', category: 'outdoor' },
  { label: 'Hostel Living', category: 'tech' },
]

const pickupLocations = [
  'Central Library Plaza',
  'Food Court Hub 2',
  'Bidholi Main Gate',
  'Kandoli Design Block',
]

const availableRules = [
  'Inspect the item together before handover',
  'Return the item in the same condition',
  'No off-campus sub-renting',
]

function localDate(daysFromToday = 0) {
  const date = new Date()
  date.setDate(date.getDate() + daysFromToday)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function makeListingImage(file: File) {
  return new Promise<string>((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      try {
        const maxDimension = 1200
        const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(image.naturalWidth * scale)
        canvas.height = Math.round(image.naturalHeight * scale)
        const context = canvas.getContext('2d')
        if (!context) {
          reject(new Error('The image could not be prepared for the listing.'))
          return
        }
        context.drawImage(image, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.78))
      } catch {
        reject(new Error('The image could not be prepared for the listing.'))
      }
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('That image could not be opened. Try a different file.'))
    }
    image.src = url
  })
}

export default function ListItemPage() {
  const student = useStudentSession((state) => state.student)
  const addProduct = useProductStore((state) => state.addProduct)
  const commissionPercent = usePlatformSettings((state) => state.commissionPercent)
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [categoryIndex, setCategoryIndex] = useState(0)
  const [description, setDescription] = useState('')
  const [condition, setCondition] = useState('Mint')
  const [image, setImage] = useState('')
  const [imageName, setImageName] = useState('')
  const [imageError, setImageError] = useState('')
  const [hourlyPrice, setHourlyPrice] = useState('')
  const [dailyPrice, setDailyPrice] = useState('')
  const [weeklyPrice, setWeeklyPrice] = useState('')
  const [deposit, setDeposit] = useState('0')
  const [today] = useState(() => localDate())
  const [availableFrom, setAvailableFrom] = useState(today)
  const [availableTo, setAvailableTo] = useState('')
  const [location, setLocation] = useState(pickupLocations[0])
  const [rules, setRules] = useState<string[]>([availableRules[0], availableRules[1]])
  const [error, setError] = useState('')

  const selectedCategory = categoryOptions[categoryIndex]
  const dailyAmount = Number(dailyPrice) || 0
  const commission = Math.round(dailyAmount * commissionPercent / 100)
  const earnings = dailyAmount - commission

  const selectImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    setImageError('')
    if (!file.type.startsWith('image/')) {
      setImageError('Choose an image file (JPG, PNG, or WEBP).')
      event.target.value = ''
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setImageError('Image files must be 5 MB or smaller.')
      event.target.value = ''
      return
    }
    try {
      setImage(await makeListingImage(file))
      setImageName(file.name)
    } catch (imageFailure) {
      setImageError(imageFailure instanceof Error ? imageFailure.message : 'The image could not be prepared.')
      setImage('')
      setImageName('')
    }
  }

  const toggleRule = (rule: string) => {
    setRules((selected) => selected.includes(rule)
      ? selected.filter((item) => item !== rule)
      : [...selected, rule])
  }

  const publishListing = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    if (!student) {
      navigate('/login')
      return
    }
    if (!image) {
      setError('Add a product photo before publishing your listing.')
      return
    }
    if (dailyAmount < 1) {
      setError('Enter a daily rental price greater than ₹0.')
      return
    }
    if (availableTo && availableTo < availableFrom) {
      setError('The availability end date must be on or after the start date.')
      return
    }

    const hourly = Number(hourlyPrice) || undefined
    const weekly = Number(weeklyPrice) || undefined
    const refundableDeposit = Number(deposit) || 0
    const listing: Product = {
      id: `student-listing-${crypto.randomUUID()}`,
      name: name.trim(),
      description: description.trim(),
      owner: `${student.fullName} · UPES Dehradun`,
      rating: 'New',
      reviews: 0,
      rate: formatRupees(dailyAmount),
      dailyPrice: dailyAmount,
      deposit: formatRupees(refundableDeposit),
      category: selectedCategory.category,
      categoryLabel: selectedCategory.label,
      status: availableFrom <= today ? 'Available Now' : `Available ${availableFrom}`,
      image,
      location,
      weeklyRate: weekly ? `${formatRupees(weekly)}/wk` : '',
      condition,
      hourlyPrice: hourly,
      weeklyPrice: weekly,
      availabilityStart: availableFrom,
      availabilityEnd: availableTo || undefined,
      rentalRules: rules,
      createdBy: student.email,
    }
    addProduct(listing)
    navigate('/my-listings')
  }

  return (
    <main className="listing-page">
      <div className="listing-page-inner">
        <header className="listing-page-heading">
          <div>
            <span className="listing-portal-tag"><BadgeCheck size={14} /> UPES Dehradun · Demo lender portal</span>
            <h1>List your gear on CampusLoop</h1>
            <p>Share a campus item, set your rates, and preview estimated earnings before publishing.</p>
          </div>
          <div className="listing-step-indicator"><span>5 quick steps</span><i /><i /><i /><i /><i /></div>
        </header>

        <div className="listing-layout">
          <form className="listing-form" onSubmit={publishListing}>
            <section className="listing-form-card">
              <div className="listing-step-heading"><div><span>Step 01 · Visuals</span><h2>Upload product photographs</h2><p>Choose one clear photo for your marketplace listing.</p></div><small>{image ? '1 / 1 photo' : '0 / 1 photos'}</small></div>
              <label className="listing-upload-area">
                <ImagePlus size={27} />
                <strong>{imageName || 'Choose a product photo'}</strong>
                <span>JPG, PNG, or WEBP · max 5 MB · resized for local demo storage</span>
                <input accept="image/png,image/jpeg,image/webp" type="file" onChange={selectImage} />
              </label>
              {imageError && <p className="form-error" role="alert">{imageError}</p>}
              {image && <div className="listing-upload-preview"><img src={image} alt="Selected listing preview" /><span>Cover photo</span><button type="button" aria-label="Remove selected image" onClick={() => { setImage(''); setImageName('') }}><Trash2 size={15} /></button></div>}
            </section>

            <section className="listing-form-card">
              <div className="listing-step-heading"><div><span>Step 02 · Item details</span><h2>What are you lending?</h2></div></div>
              <label className="form-field"><span>Product name</span><input required maxLength={90} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g., Sony Alpha a6400 Mirrorless Camera" /></label>
              <div className="listing-form-two">
                <label className="form-field"><span>Category</span><select value={categoryIndex} onChange={(event) => setCategoryIndex(Number(event.target.value))}>{categoryOptions.map((option, index) => <option value={index} key={option.label}>{option.label}</option>)}</select></label>
                <fieldset className="condition-field"><legend>Product condition</legend><div>{['Mint', 'Excellent', 'Good'].map((value) => <button key={value} type="button" className={condition === value ? 'selected' : ''} onClick={() => setCondition(value)}>{value}</button>)}</div></fieldset>
              </div>
              <label className="form-field"><span>Description</span><textarea required minLength={20} maxLength={600} rows={4} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Describe included accessories, condition notes, and what renters should know." /><small>{description.length}/600 characters</small></label>
            </section>

            <section className="listing-form-card">
              <div className="listing-step-heading"><div><span>Step 03 · Pricing</span><h2>Set rental rates &amp; deposit</h2><p>Daily pricing is required; hourly and weekly rates are optional.</p></div></div>
              <div className="listing-form-three">
                <label className="form-field"><span>Hourly rate <small>Optional</small></span><span className="currency-input"><i>₹</i><input min="0" step="1" type="number" value={hourlyPrice} onChange={(event) => setHourlyPrice(event.target.value)} placeholder="120" /></span></label>
                <label className="form-field"><span>Daily rate <small>Required</small></span><span className="currency-input"><i>₹</i><input min="1" required step="1" type="number" value={dailyPrice} onChange={(event) => setDailyPrice(event.target.value)} placeholder="500" /></span></label>
                <label className="form-field"><span>Weekly rate <small>Optional</small></span><span className="currency-input"><i>₹</i><input min="0" step="1" type="number" value={weeklyPrice} onChange={(event) => setWeeklyPrice(event.target.value)} placeholder="2800" /></span></label>
              </div>
              <label className="form-field deposit-input"><span>Refundable security deposit <small>Not platform revenue</small></span><span className="currency-input"><i>₹</i><input min="0" step="100" type="number" value={deposit} onChange={(event) => setDeposit(event.target.value)} /></span></label>
              <p className="listing-free-note"><Info size={16} /> Listing an item is free. The demo commission applies only to rental charges.</p>
            </section>

            <section className="listing-form-card">
              <div className="listing-step-heading"><div><span>Step 04 · Schedule &amp; handover</span><h2>Availability &amp; campus pickup</h2></div></div>
              <div className="listing-form-two">
                <label className="form-field"><span>Available from</span><input required type="date" min={today} value={availableFrom} onChange={(event) => setAvailableFrom(event.target.value)} /></label>
                <label className="form-field"><span>Available until <small>Optional</small></span><input type="date" min={availableFrom} value={availableTo} onChange={(event) => setAvailableTo(event.target.value)} /></label>
              </div>
              <label className="form-field"><span>Campus pickup location</span><select value={location} onChange={(event) => setLocation(event.target.value)}>{pickupLocations.map((place) => <option key={place}>{place}</option>)}</select></label>
              <div className="pickup-location-note"><MapPin size={17} /><span>{location} · UPES Dehradun demonstration pickup</span></div>
            </section>

            <section className="listing-form-card">
              <div className="listing-step-heading"><div><span>Step 05 · Rental expectations</span><h2>Rental rules &amp; expectations</h2><p>Select the conditions you want to show with this sample listing.</p></div></div>
              <div className="rental-rule-list">
                {availableRules.map((rule) => <label key={rule}><input type="checkbox" checked={rules.includes(rule)} onChange={() => toggleRule(rule)} /><span><Check size={15} /></span><strong>{rule}</strong></label>)}
              </div>
            </section>

            {error && <p className="form-error listing-submit-error" role="alert">{error}</p>}
            <button className="button button-dark listing-publish-button" type="submit">Publish listing <ArrowRight size={17} /></button>
            <p className="listing-publish-disclaimer">Demo only. Your listing is saved in this browser; no payments or real rentals are processed.</p>
          </form>

          <aside className="listing-preview-column">
            <section className="listing-preview-card">
              <div className="listing-preview-heading"><span>Live earnings &amp; listing preview</span><small><i /> Live preview</small></div>
              <article className="listing-preview-product">
                <div className="listing-preview-image">
                  {image ? <img src={image} alt="" /> : <span><Camera size={37} /></span>}
                  <small>{selectedCategory.label}</small><small>{condition}</small>
                </div>
                <div className="listing-preview-details"><h2>{name.trim() || 'Your product name'}</h2><p><MapPin size={14} />{location}<strong>{formatRupees(dailyAmount)} / day</strong></p>{description && <span className="listing-preview-description">{description}</span>}<span className="sample-pill">Sample listing preview</span></div>
              </article>
              <div className="listing-earnings-breakdown">
                <div><span>Rental price</span><strong>{formatRupees(dailyAmount)}/day</strong></div>
                <div><span>Platform commission ({commissionPercent}%)</span><strong>− {formatRupees(commission)}</strong></div>
                <div className="listing-net-earnings"><span>Estimated lender earnings</span><strong>{formatRupees(earnings)}/day</strong></div>
                <small>Example: ₹500 rental → ₹{Math.round(500 * commissionPercent / 100)} commission → ₹{Math.round(500 - 500 * commissionPercent / 100)} lender earnings.</small>
              </div>
              <div className="listing-free-callout"><ShieldCheck size={17} /><span><strong>Free listing</strong> · Refundable deposit ({formatRupees(Number(deposit) || 0)}) is shown separately and is not platform revenue.</span></div>
              <p className="listing-preview-availability">Available: {availableFrom || 'Select start date'}{availableTo ? ` – ${availableTo}` : ' · Until further notice'}</p>
            </section>
            <Link className="listing-preview-market-link" to="/explore">Browse the marketplace <ArrowRight size={15} /></Link>
          </aside>
        </div>
      </div>
    </main>
  )
}
