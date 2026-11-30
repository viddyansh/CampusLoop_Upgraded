import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, BadgeCheck, Check, MailCheck, ShieldCheck } from 'lucide-react'
import { DEMO_OTP, useStudentSession } from '../store/studentSession'
import { UPES_STUDENT_EMAIL_DOMAIN } from '../utils/studentEmail'

function requestedPath(state: unknown) {
  if (typeof state !== 'object' || state === null || !('from' in state)) return '/dashboard'
  const from = state.from
  if (typeof from !== 'object' || from === null || !('pathname' in from)) return '/dashboard'
  const pathname = from.pathname
  if (typeof pathname !== 'string' || !pathname.startsWith('/') || pathname.startsWith('//')) return '/dashboard'
  const search = 'search' in from && typeof from.search === 'string' ? from.search : ''
  const hash = 'hash' in from && typeof from.hash === 'string' ? from.hash : ''
  return `${pathname}${search}${hash}`
}

export default function VerifyPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const pendingStudent = useStudentSession((state) => state.pendingStudent)
  const student = useStudentSession((state) => state.student)
  const verifyOtp = useStudentSession((state) => state.verifyOtp)
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

  if (student) return <Navigate to="/dashboard" replace />
  if (!pendingStudent) return <Navigate to="/login" replace />

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!verifyOtp(code)) {
      setError(`That code did not match. Use the displayed demo code ${DEMO_OTP}.`)
      return
    }
    navigate(requestedPath(location.state), { replace: true })
  }

  return (
    <main className="verify-page">
      <section className="verify-card">
        <span className="verify-icon"><MailCheck size={28} /></span>
        <span className="auth-eyebrow">Simulated email verification</span>
        <h1>Verify your student email</h1>
        <p>A demonstration one-time code is shown below for <strong>{pendingStudent.email}</strong>. Only @{UPES_STUDENT_EMAIL_DOMAIN} student addresses are accepted; no email will be sent.</p>
        <div className="demo-otp-callout"><span>Demo OTP</span><strong>{DEMO_OTP}</strong></div>
        <form className="verify-form" onSubmit={submit}>
          <label className="form-field">
            <span>Six-digit verification code</span>
            <input aria-label="Six-digit verification code" autoComplete="one-time-code" inputMode="numeric" maxLength={6} pattern="[0-9]{6}" required value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-dark auth-submit" type="submit">Verify &amp; continue <ArrowRight size={17} /></button>
        </form>
        <div className="verified-badge-preview">
          <span><BadgeCheck size={23} /></span>
          <div><strong>Verified Student Badge</strong><small>Demo badge activates after entering the displayed OTP.</small></div>
          <span className="badge-preview-label"><Check size={12} /> Preview</span>
        </div>
        <p className="auth-demo-note"><ShieldCheck size={16} /> This flow does not verify real student identity or issue real credentials.</p>
        <Link className="verify-back-link" to="/login">Back to sign in</Link>
      </section>
    </main>
  )
}
