import { Leaf, Recycle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { usePlatformSettings } from '../store/platformSettings'

const linkGroups = [
  { title: 'Marketplace', links: [{ label: 'Browse All Listings', to: '/explore' }, { label: 'List an Item', to: '/list-item' }, { label: 'How Campus Pickup Works', to: '/#how-it-works' }, { label: 'Zero Waste Metrics', to: '/#impact' }] },
  { title: 'Trust & Community', links: [{ label: 'Peer Trust & Safety', to: '/#how-it-works' }, { label: 'Student Verification Demo', to: '/register' }, { label: 'Help Centre & FAQ', to: '/#footer' }] },
]

export default function Footer() {
  const commissionPercent = usePlatformSettings((state) => state.commissionPercent)
  return (
    <footer className="site-footer" id="footer">
      <div className="container footer-main">
        <div className="footer-about">
          <Link className="brand footer-brand" to="/">
            <span className="brand-mark brand-symbol" aria-hidden="true"><Recycle size={21} /></span>
            <span>CampusLoop</span>
          </Link>
          <p>A student-to-student rental marketplace prototype. Explore sample listings, compare rental costs, and see how campus sharing could work.</p>
          <span className="partner-pill"><Leaf size={15} /> Demonstration campus · UPES Dehradun</span>
          <small className="commission-note">Free listings · {commissionPercent}% demo platform commission on completed rentals</small>
        </div>
        {linkGroups.map((group) => (
          <div className="footer-links" key={group.title}>
            <h3>{group.title}</h3>
            {group.links.map(({ label, to }) => <Link key={label} to={to}>{label}</Link>)}
          </div>
        ))}
        <div className="footer-links campus-footer">
          <h3>Campus Hub</h3>
          <small>Demonstration campus</small>
          <strong>UPES Dehradun (Bidholi &amp; Kandoli)</strong>
          <Link to="/#footer">Contact Campus Lead</Link>
          <Link to="/#footer">Terms of Service</Link>
          <Link to="/#footer">Privacy Policy</Link>
        </div>
      </div>
      <div className="container footer-bottom">
        <p>© 2025 CampusLoop prototype. Sample listings; no student accounts are verified.</p>
        <div>
          <Link to="/#footer">Support</Link>
          <Link to="/#footer">Terms</Link>
          <Link to="/#how-it-works">Safety</Link>
          <Link to="/#footer">Contact</Link>
        </div>
      </div>
    </footer>
  )
}
