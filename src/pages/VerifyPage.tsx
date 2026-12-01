import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, BadgeCheck, Check, MailCheck, ShieldCheck } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useStudentSession } from '../store/studentSession'
import { UPES_STUDENT_EMAIL_DOMAIN } from '../utils/studentEmail'

function requestedPath(state: unknown) {
  if (typeof state !== 'object' || state === null || !('from' in state)) return '/dashboard'
  const outerState = state.from
  if (typeof outerState !== 'object' || outerState === null || !('from' in outerState)) return '/dashboard'
  const from = outerState.from
  if (typeof from !== 'object' || from === null || !('pathname' in from)) return '/dashboard'
  const pathname = from.pathname
  if (typeof pathname !== 'string' || !pathname.startsWith('/') || pathname.startsWith('//')) return '/dashboard'
  const search = 'search' in from && typeof from.search === 'string' ? from.search : ''
  const hash = 'hash' in from && typeof from.hash === 'string' ? from.hash : ''
  return `${pathname}${search}${hash}`
}

function stateEmail(state: unknown) {
  if (typeof state !== 'object' || state === null || !('email' in state)) return ''
  return typeof state.email === 'string' ? state.email : ''
}

export default function VerifyPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const pendingEmail = useStudentSession((state) => state.pendingEmail)
  const student = useStudentSession((state) => state.student)
  const authLoading = useStudentSession((state) => state.authLoading)
  const email = pendingEmail || stateEmail(location.state)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [isChecking, setIsChecking] = useState(false)

  useEffect(() => {
    if (student?.emailVerified) {
      navigate(requestedPath(location.state), { replace: true })
    }
  }, [location.state, navigate, student?.emailVerified])

  const resendEmail = async () => {
    setNotice('')
    setError('')
    if (!supabase) {
      setError('Supabase is not configured. Add the project URL and publishable key.')
      return
    }
    if (!email || !email.toLowerCase().endsWith(`@${UPES_STUDENT_EMAIL_DOMAIN}`)) {
      setError(`Register with a valid UPES student address ending with @${UPES_STUDENT_EMAIL_DOMAIN}.`)
      return
    }
    setIsSending(true)
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim().toLowerCase(),
        options: { emailRedirectTo: `${window.location.origin}/verify` },
      })
      if (resendError) throw resendError
      setNotice('A new verification email has been sent. Check your inbox and spam folder.')
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'The verification email could not be sent.')
    } finally {
      setIsSending(false)
    }
  }

  const checkVerification = async () => {
    setNotice('')
    setError('')
    if (!supabase) {
      setError('Supabase is not configured. Add the project URL and publishable key.')
      return
    }
    setIsChecking(true)
    try {
      const { data, error: userError } = await supabase.auth.getUser()
      if (userError) throw userError
      if (!data.user) {
        setError('No active session was restored after confirmation. Sign in with your confirmed UPES student account.')
        return
      }
      if (email && data.user.email?.toLowerCase() !== email.trim().toLowerCase()) {
        setError('The active session belongs to a different email address. Sign out and confirm the correct account.')
        return
      }
      if (!data.user.email_confirmed_at) {
        setNotice('Supabase still marks this email as unconfirmed. Open the latest confirmation email, then check again.')
        return
      }
      await useStudentSession.getState().refreshProfile()
      const refreshedStudent = useStudentSession.getState().student
      if (!refreshedStudent?.emailVerified) {
        setError('Email confirmation succeeded, but the student profile could not be refreshed. Please sign out and sign in again.')
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not refresh the email verification status.')
    } finally {
      setIsChecking(false)
    }
  }

  if (authLoading) {
    return <main className="verify-page"><section className="verify-card"><p role="status">Checking your Supabase session…</p></section></main>
  }

  if (!email && !student) {
    return (
      <main className="verify-page">
        <section className="verify-card">
          <span className="verify-icon"><MailCheck size={28} /></span>
          <h1>Verify your student email</h1>
          <p>Register with your UPES student email to receive a secure verification link.</p>
          <Link className="button button-dark auth-submit" to="/register">Create account <ArrowRight size={17} /></Link>
          <p>Already confirmed your email? <Link to="/login">Sign in</Link>.</p>
        </section>
      </main>
    )
  }

  return (
    <main className="verify-page">
      <section className="verify-card">
        <span className="verify-icon"><MailCheck size={28} /></span>
        <span className="auth-eyebrow">Supabase email verification</span>
        <h1>Check your inbox</h1>
        <p>We sent a verification link to <strong>{student?.email ?? email}</strong>. Open it to verify your account. Only @{UPES_STUDENT_EMAIL_DOMAIN} student addresses are accepted.</p>
        <div className="demo-otp-callout"><span>Email verification status</span><strong>{student?.emailVerified ? 'Verified' : 'Pending'}</strong></div>
        {!student?.emailVerified && <button className="button button-light auth-submit" type="button" disabled={isChecking} onClick={() => void checkVerification()}>{isChecking ? 'Checking status…' : 'I’ve confirmed my email — check status'}</button>}
        <button className="button button-dark auth-submit" type="button" disabled={isSending} onClick={() => void resendEmail()}>
          {isSending ? 'Sending…' : 'Resend verification email'} <ArrowRight size={17} />
        </button>
        {notice && <p className="form-success" role="status">{notice}</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="verified-badge-preview">
          <span><BadgeCheck size={23} /></span>
          <div><strong>Student account</strong><small>Marketplace access is available after your email is confirmed.</small></div>
          <span className="badge-preview-label"><Check size={12} /> Supabase</span>
        </div>
        <p className="auth-demo-note"><ShieldCheck size={16} /> Email confirmation is handled by Supabase Auth. UPES enrollment verification may require additional review.</p>
        <Link className="verify-back-link" to="/login">Back to sign in</Link>
      </section>
    </main>
  )
}
