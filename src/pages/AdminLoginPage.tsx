import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, LockKeyhole, Recycle, ShieldCheck } from 'lucide-react'
import { useStudentSession } from '../store/studentSession'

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
  const admin = useStudentSession((state) => state.student?.role === 'admin' && state.student.accountStatus === 'active')
  const authLoading = useStudentSession((state) => state.authLoading)
  const signInAdmin = useStudentSession((state) => state.signInAdmin)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (authLoading) return <main className="admin-login-page"><section className="admin-login-card"><p role="status">Checking administrator session…</p></section></main>
  if (admin) return <Navigate to="/admin" replace />

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)
    try {
      await signInAdmin(email, password)
      setPassword('')
      navigate(requestedAdminPath(location.state), { replace: true })
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Administrator sign in failed.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="admin-login-page">
      <section className="admin-login-card">
        <Link className="admin-login-brand" to="/"><span><Recycle size={23} /></span>CampusLoop</Link>
        <div className="admin-login-icon"><ShieldCheck size={26} /></div>
        <span className="admin-eyebrow">UPES Dehradun · Admin portal</span>
        <h1>Administrator sign in</h1>
        <p className="admin-login-intro">Sign in with an administrator account provisioned by an authorized operator. Student registrations cannot grant admin privileges.</p>
        <div className="admin-demo-credentials">
          <strong>Protected administrator access</strong>
          <span>Use the administrator email and password provisioned by an authorized operator.</span>
          <span>Admin role is verified by the Supabase database.</span>
        </div>
        <form className="admin-login-form" onSubmit={(event) => void submit(event)}>
          <label className="form-field"><span>Admin email</span><input autoComplete="username" required type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label className="form-field"><span>Password</span><span className="admin-code-input"><LockKeyhole size={17} /><input autoComplete="current-password" required type="password" value={password} onChange={(event) => setPassword(event.target.value)} /></span></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-dark admin-login-submit" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Signing in…' : 'Open admin portal'} <ArrowRight size={17} /></button>
        </form>
        <p className="admin-login-disclaimer"><ShieldCheck size={15} /> Authorization is enforced by Supabase Auth and database roles. Never set admin roles from the browser.</p>
        <Link className="admin-back-link" to="/"><ArrowLeft size={15} /> Back to CampusLoop</Link>
      </section>
    </main>
  )
}
