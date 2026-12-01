import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, BadgeCheck, Eye, EyeOff, GraduationCap, Leaf, LockKeyhole, Mail, ShieldCheck } from 'lucide-react'
import { usePlatformSettings } from '../store/platformSettings'
import { useStudentSession } from '../store/studentSession'
import { isValidUpesStudentEmail, UPES_STUDENT_EMAIL_DOMAIN } from '../utils/studentEmail'

type AuthPageProps = {
  mode: 'login' | 'register'
}

const campuses = ['UPES Dehradun']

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

export default function AuthPage({ mode }: AuthPageProps) {
  const isRegister = mode === 'register'
  const navigate = useNavigate()
  const location = useLocation()
  const student = useStudentSession((state) => state.student)
  const signIn = useStudentSession((state) => state.signIn)
  const register = useStudentSession((state) => state.register)
  const commissionPercent = usePlatformSettings((state) => state.commissionPercent)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [university, setUniversity] = useState(campuses[0])
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (student) return <Navigate to="/dashboard" replace />

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (!isValidUpesStudentEmail(email)) {
      setError(`Please enter a valid UPES student email address ending with @${UPES_STUDENT_EMAIL_DOMAIN}.`)
      return
    }
    if (password.length < 8) {
      setError('Enter a password with at least 8 characters.')
      return
    }
    if (isRegister && password !== confirmPassword) {
      setError('The passwords do not match.')
      return
    }
    setIsSubmitting(true)
    try {
      if (isRegister) {
        await register({ fullName, email, university, password })
        navigate('/verify', { state: { email: email.trim().toLowerCase(), from: location.state } })
      } else {
        await signIn(email, password)
        navigate(requestedPath(location.state), { replace: true })
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Authentication failed. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-layout">
        <section className="auth-hero" aria-label="CampusLoop student community">
          <div className="auth-hero-top">
            <span className="auth-campus-tag"><ShieldCheck size={15} /> UPES Dehradun · Bidholi &amp; Kandoli</span>
            <span className="auth-campus-id">CampusLoop ID</span>
          </div>
          <div className="auth-hero-copy">
            <span className="auth-eyebrow">Student sharing · UPES Dehradun</span>
            <h1>Rent Smart.<br />Earn More.<br /><span>Waste Less.</span></h1>
            <p>Explore campus rentals for cameras, study gear, cycles, and dorm essentials.</p>
          </div>
          <div className="auth-hero-stats">
            <div><GraduationCap size={21} /><strong>@{UPES_STUDENT_EMAIL_DOMAIN}</strong><span>Student email requirement</span></div>
            <div><Leaf size={21} /><strong>Free listing</strong><span>{commissionPercent}% commission on rentals</span></div>
            <div><BadgeCheck size={21} /><strong>Campus handoff</strong><span>UPES Dehradun</span></div>
          </div>
        </section>

        <section className="auth-form-card">
          <header className="auth-form-heading">
            <div>
              <span className="auth-eyebrow">CampusLoop student access</span>
              <h2>{isRegister ? 'Create Account' : 'Welcome Back'}</h2>
              <p>{isRegister ? 'Create your UPES Dehradun student account.' : 'Sign in to your CampusLoop account.'}</p>
            </div>
            <span className="auth-heading-icon"><GraduationCap size={23} /></span>
          </header>

          <div className="auth-tabs" role="tablist" aria-label="Account options">
            <Link role="tab" aria-selected={!isRegister} className={!isRegister ? 'active' : ''} to="/login" state={location.state}>Sign In</Link>
            <Link role="tab" aria-selected={isRegister} className={isRegister ? 'active' : ''} to="/register" state={location.state}>Create Account</Link>
          </div>

          <form className="auth-form" onSubmit={submit}>
            {isRegister && (
              <>
                <label className="form-field">
                  <span>Full name</span>
                  <input autoComplete="name" required value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Your full name" />
                </label>
              </>
            )}

            <label className="form-field">
              <span>University campus</span>
              <span className="input-with-icon">
                <GraduationCap size={17} />
                <select value={university} onChange={(event) => setUniversity(event.target.value)}>
                  {campuses.map((campus) => <option key={campus}>{campus}</option>)}
                </select>
              </span>
            </label>

            <label className="form-field">
              <span>University email</span>
              <span className="input-with-icon">
                <Mail size={17} />
                <input autoComplete="email" required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder={`student@${UPES_STUDENT_EMAIL_DOMAIN}`} />
                <small className="email-domain">{UPES_STUDENT_EMAIL_DOMAIN}</small>
              </span>
            </label>

            <label className="form-field">
              <span>Password</span>
              <span className="input-with-icon">
                <LockKeyhole size={17} />
                <input autoComplete={isRegister ? 'new-password' : 'current-password'} minLength={8} required type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" />
                <button className="password-toggle" type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((visible) => !visible)}>
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>

            {isRegister && (
              <label className="form-field">
                <span>Confirm password</span>
                <span className="input-with-icon">
                  <LockKeyhole size={17} />
                  <input autoComplete="new-password" minLength={8} required type={showPassword ? 'text' : 'password'} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Re-enter your password" />
                </span>
              </label>
            )}

            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="button button-dark auth-submit" type="submit">
              {isSubmitting ? 'Please wait…' : isRegister ? 'Create account & verify email' : 'Sign in'}
              <ArrowRight size={17} />
            </button>
          </form>

          <p className="auth-demo-note"><ShieldCheck size={16} /> Supabase Auth handles your password and email verification. Student access is limited to @{UPES_STUDENT_EMAIL_DOMAIN} addresses.</p>
        </section>
      </div>
    </main>
  )
}
