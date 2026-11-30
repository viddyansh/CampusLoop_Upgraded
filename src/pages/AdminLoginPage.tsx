import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, KeyRound, Recycle, ShieldCheck } from 'lucide-react'
import { DEMO_ADMIN_ACCESS_CODE, DEMO_ADMIN_EMAIL, useAdminSession } from '../store/adminSession'

function requestedAdminPath(state: unknown) {
  if (typeof state !== 'object' || state === null || !('from' in state)) return '/admin'
  const from = state.from
  if (typeof from !== 'object' || from === null || !('pathname' in from)) return '/admin'
  const pathname = from.pathname
  if (typeof pathname !== 'string' || !/^\/admin(?:\/|$)/.test(pathname) || pathname === '/admin/login') return '/admin'
  const search = 'search' in from && typeof from.search === 'string' ? from.search : ''
  const hash = 'hash' in from && typeof from.hash === 'string' ? from.hash : ''
  return `${pathname}${search}${hash}`
}

export default function AdminLoginPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const admin = useAdminSession((state) => state.admin)
  const authenticate = useAdminSession((state) => state.authenticate)
  const [email, setEmail] = useState(DEMO_ADMIN_EMAIL)
  const [accessCode, setAccessCode] = useState('')
  const [error, setError] = useState('')

  if (admin) return <Navigate to="/admin" replace />

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    if (!authenticate(email, accessCode)) {
      setError('That demonstration admin account or access code is not valid.')
      return
    }
    setAccessCode('')
    navigate(requestedAdminPath(location.state), { replace: true })
  }

  return (
    <main className="admin-login-page">
      <section className="admin-login-card">
        <Link className="admin-login-brand" to="/"><span><Recycle size={23} /></span>CampusLoop</Link>
        <div className="admin-login-icon"><ShieldCheck size={26} /></div>
        <span className="admin-eyebrow">UPES Dehradun · Admin demo</span>
        <h1>Administrator sign in</h1>
        <p className="admin-login-intro">Access the demonstration control panel. This simulated login is separate from student accounts.</p>
        <div className="admin-demo-credentials">
          <strong>Demo administrator account</strong>
          <span>Email: <b>{DEMO_ADMIN_EMAIL}</b></span>
          <span>Access code: <b>{DEMO_ADMIN_ACCESS_CODE}</b></span>
        </div>
        <form className="admin-login-form" onSubmit={submit}>
          <label className="form-field"><span>Admin email</span><input autoComplete="username" required type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label className="form-field"><span>Demonstration access code</span><span className="admin-code-input"><KeyRound size={17} /><input autoComplete="one-time-code" inputMode="numeric" maxLength={6} pattern="[0-9]{6}" required value={accessCode} onChange={(event) => setAccessCode(event.target.value.replace(/\D/g, '').slice(0, 6))} /></span></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-dark admin-login-submit" type="submit">Open admin portal <ArrowRight size={17} /></button>
        </form>
        <p className="admin-login-disclaimer"><ShieldCheck size={15} /> Demo only. No password is collected or stored. Frontend-only role checks are not production security.</p>
        <Link className="admin-back-link" to="/"><ArrowLeft size={15} /> Back to CampusLoop</Link>
      </section>
    </main>
  )
}
