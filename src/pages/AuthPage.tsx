import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, BadgeCheck, Eye, EyeOff, GraduationCap, Leaf, LockKeyhole, Mail, ShieldCheck } from 'lucide-react'
import { usePlatformSettings } from '../store/platformSettings'
import { useStudentSession } from '../store/studentSession'
import { isValidUpesStudentEmail, UPES_STUDENT_EMAIL_DOMAIN } from '../utils/studentEmail'

type AuthPageProps = {
  mode: 'login' | 'register'
}

const campuses = ['UPES Dehradun (Bidholi Campus)', 'UPES Dehradun (Kandoli Campus)']

function suggestedName(email: string) {
  return email
    .split('@')[0]
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

export default function AuthPage({ mode }: AuthPageProps) {
  const isRegister = mode === 'register'
  const navigate = useNavigate()
  const location = useLocation()
  const student = useStudentSession((state) => state.student)
  const beginVerification = useStudentSession((state) => state.beginVerification)
  const commissionPercent = usePlatformSettings((state) => state.commissionPercent)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [studentId, setStudentId] = useState('')
  const [university, setUniversity] = useState(campuses[0])
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  if (student) return <Navigate to="/dashboard" replace />

  const submit = (event: FormEvent<HTMLFormElement>) => {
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
    if (isRegister && !studentId.trim()) {
      setError('Enter your student ID to continue.')
      return
    }

    beginVerification({
      fullName: isRegister ? fullName.trim() : suggestedName(email),
      email: email.trim().toLowerCase(),
      university,
    })
    navigate('/verify', { state: location.state })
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
            <span className="auth-eyebrow">Student sharing · demonstration</span>
            <h1>Rent Smart.<br />Earn More.<br /><span>Waste Less.</span></h1>
            <p>Explore a demonstration of campus rentals for cameras, study gear, cycles, and dorm essentials.</p>
          </div>
          <div className="auth-hero-stats">
            <div><GraduationCap size={21} /><strong>@{UPES_STUDENT_EMAIL_DOMAIN}</strong><span>Demo email check</span></div>
            <div><Leaf size={21} /><strong>Free listing</strong><span>{commissionPercent}% demo rental commission</span></div>
            <div><BadgeCheck size={21} /><strong>Campus handoff</strong><span>UPES demonstration</span></div>
          </div>
        </section>

        <section className="auth-form-card">
          <header className="auth-form-heading">
            <div>
              <span className="auth-eyebrow">CampusLoop student access</span>
              <h2>{isRegister ? 'Create Account' : 'Welcome Back'}</h2>
              <p>{isRegister ? 'Preview student registration for UPES Dehradun.' : 'Sign in to your demonstration student account.'}</p>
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
                <label className="form-field">
                  <span>Student ID <small>Used for this demo form only; not saved</small></span>
                  <input required value={studentId} onChange={(event) => setStudentId(event.target.value)} placeholder="Enter your student ID" />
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
              {isRegister ? 'Continue to demo verification' : 'Sign in and verify'}
              <ArrowRight size={17} />
            </button>
          </form>

          <p className="auth-demo-note"><ShieldCheck size={16} /> Demo only. No real account or email is verified; passwords and student IDs are never saved. Demo profile details are stored locally.</p>
        </section>
      </div>
    </main>
  )
}
