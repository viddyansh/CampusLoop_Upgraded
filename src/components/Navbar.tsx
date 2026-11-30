import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { ChevronDown, MapPin, Menu, Recycle, UserRound, X } from 'lucide-react'
import { useStudentSession } from '../store/studentSession'

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const student = useStudentSession((state) => state.student)
  const homeAnchor = (anchor: string) => location.pathname === '/' ? anchor : `/${anchor}`
  const initials = student?.fullName.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link className="brand" to="/" aria-label="CampusLoop home" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark brand-symbol" aria-hidden="true"><Recycle size={24} /></span>
          <span>CampusLoop</span>
        </Link>
        <div className="campus-pill">
          <MapPin size={15} />
          <span>UPES Dehradun</span>
          <ChevronDown size={14} />
        </div>
        <button
          className="mobile-menu-button"
          type="button"
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
        <nav className={`main-nav${menuOpen ? ' is-open' : ''}`} aria-label="Main navigation">
          <NavLink end to="/" onClick={() => setMenuOpen(false)}>Home</NavLink>
          <NavLink to="/explore" onClick={() => setMenuOpen(false)}>Explore</NavLink>
          <a href={homeAnchor('#how-it-works')} onClick={() => setMenuOpen(false)}>How It Works</a>
          <a href={homeAnchor('#impact')} onClick={() => setMenuOpen(false)}>Sustainability</a>
          <NavLink to="/dashboard" onClick={() => setMenuOpen(false)}>Dashboard</NavLink>
          <NavLink to="/admin" onClick={() => setMenuOpen(false)}>Admin</NavLink>
        </nav>
        <div className="header-actions">
          <Link className="button button-dark list-button" to="/list-item" onClick={() => setMenuOpen(false)}>
            <span className="list-plus">+</span>
            <span>List an Item</span>
          </Link>
          <Link className="avatar-button avatar-initials" to={student ? '/profile' : '/login'} aria-label={student ? 'Open student profile' : 'Sign in'}>
            {initials || <UserRound size={17} />}
          </Link>
        </div>
      </div>
    </header>
  )
}
