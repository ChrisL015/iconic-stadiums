import { useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { apiFetch } from '../api'
import { getCurrentUser, saveToken } from '../auth'
import './Login.css'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const NAME_MAX = 50
const PASSWORD_MIN = 8
const PASSWORD_MAX = 72 // matches the backend (bcrypt only uses 72 bytes)

function validate(mode, { name, email, password }) {
  const errors = {}
  if (mode === 'signup') {
    if (!name.trim()) errors.name = 'Enter your name.'
    else if (name.trim().length > NAME_MAX) errors.name = `Keep your name to ${NAME_MAX} characters or fewer.`
  }
  if (!email.trim()) errors.email = 'Enter your email address.'
  else if (!EMAIL_PATTERN.test(email.trim())) errors.email = 'Enter a valid email address, like name@example.com.'
  if (!password) errors.password = 'Enter your password.'
  else if (mode === 'signup' && password.length < PASSWORD_MIN) {
    errors.password = `Use at least ${PASSWORD_MIN} characters.`
  } else if (mode === 'signup' && password.length > PASSWORD_MAX) {
    errors.password = `Use ${PASSWORD_MAX} characters or fewer.`
  }
  return errors
}

// How long the success message shows before moving on.
const SUCCESS_DELAY = 1800

const PAGE_NAMES = {
  '/visits': 'your visited stadiums',
  '/admin': 'the Admin Dashboard',
  '/stadiums': 'the Stadium Explorer',
}

// After logging in: go back to the page that sent you here, otherwise
// admins go to the Admin Dashboard and everyone else to the Stadium Explorer.
function destination(role, from) {
  if (from && from !== '/login') return from
  return role === 'admin' ? '/admin' : '/stadiums'
}

function Field({ id, label, error, hint, children }) {
  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label fw-semibold">{label}</label>
      {children}
      {error ? (
        <div id={`${id}-error`} className="invalid-feedback d-block">{error}</div>
      ) : (
        hint && <div id={`${id}-hint`} className="form-text">{hint}</div>
      )}
    </div>
  )
}

export default function Login() {
  const location = useLocation()
  const navigate = useNavigate()
  const from = location.state?.from

  const [mode, setMode] = useState('login')
  const [values, setValues] = useState({ name: '', email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [success, setSuccess] = useState(null) // { title, message, to } once logged in

  // Show the success message for a moment, then move on.
  useEffect(() => {
    if (!success) return
    window.scrollTo({ top: 0 })
    const timer = setTimeout(() => navigate(success.to, { replace: true }), SUCCESS_DELAY)
    return () => clearTimeout(timer)
  }, [success, navigate])

  const user = getCurrentUser()
  if (user && !submitting) return <Navigate to={destination(user.role, from)} replace />

  if (success) {
    return (
      <section className="auth-page">
        <div className="auth-card auth-success" role="status" aria-live="polite">
          <svg className="auth-success__icon" viewBox="0 0 52 52" aria-hidden="true">
            <circle cx="26" cy="26" r="24" />
            <path d="M15 27 l7 7 l15 -16" />
          </svg>
          <h1 className="auth-title">{success.title}</h1>
          <p className="auth-subtitle mb-3">{success.message}</p>
          <div className="auth-progress" aria-hidden="true">
            <span style={{ animationDuration: `${SUCCESS_DELAY}ms` }} />
          </div>
          <button type="button" className="auth-link mt-3" onClick={() => navigate(success.to, { replace: true })}>
            Go now
          </button>
        </div>
      </section>
    )
  }

  const isSignup = mode === 'signup'

  function switchMode(next) {
    setMode(next)
    setErrors({})
    setServerError(null)
  }

  function handleChange(e) {
    const { name, value } = e.target
    setValues((v) => ({ ...v, [name]: value }))
    if (errors[name]) setErrors((errs) => ({ ...errs, [name]: undefined }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const found = validate(mode, values)
    setErrors(found)
    setServerError(null)
    if (Object.keys(found).length) return

    const email = values.email.trim().toLowerCase()
    const body = isSignup
      ? { name: values.name.trim(), email, password: values.password }
      : { email, password: values.password }

    setSubmitting(true)
    try {
      const data = await apiFetch(`/api/auth/${mode}`, { method: 'POST', body })
      if (!data?.token || !saveToken(data.token)) {
        throw new Error('Could not save your login. Check that your browser allows site storage.')
      }
      const to = destination(getCurrentUser()?.role, from)
      const firstName = data.user?.name?.split(' ')[0]
      const greeting = firstName ? (isSignup ? `Welcome, ${firstName}! ` : `Welcome back, ${firstName}! `) : ''
      setSuccess({
        title: isSignup ? 'Account created successfully!' : 'Login successful!',
        message: `${greeting}Taking you to ${PAGE_NAMES[to] ?? 'the next page'}...`,
        to,
      })
    } catch (err) {
      setServerError(err.message)
      setSubmitting(false)
    }
  }

  const inputClass = (field) => `form-control${errors[field] ? ' is-invalid' : ''}`
  const describedBy = (field) => (errors[field] ? `${field}-error` : undefined)

  return (
    <section className="auth-page">
      <h1 className="auth-title">Welcome to Iconic Stadiums</h1>
      <p className="auth-subtitle">
        {isSignup
          ? 'Create an account to keep track of the stadiums you have visited.'
          : 'Log in to see your visited stadiums.'}
      </p>

      <div className="auth-card">
        <div className="auth-switch" role="group" aria-label="Choose log in or sign up">
          <button type="button" aria-pressed={!isSignup} onClick={() => switchMode('login')}>
            Log in
          </button>
          <button type="button" aria-pressed={isSignup} onClick={() => switchMode('signup')}>
            Sign up
          </button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {isSignup && (
            <Field id="name" label="Name" error={errors.name}>
              <input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                maxLength={NAME_MAX}
                className={inputClass('name')}
                value={values.name}
                onChange={handleChange}
                aria-invalid={!!errors.name}
                aria-describedby={describedBy('name')}
              />
            </Field>
          )}

          <Field id="email" label="Email" error={errors.email}>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              className={inputClass('email')}
              value={values.email}
              onChange={handleChange}
              aria-invalid={!!errors.email}
              aria-describedby={describedBy('email')}
            />
          </Field>

          <Field
            id="password"
            label="Password"
            error={errors.password}
            hint={isSignup ? `At least ${PASSWORD_MIN} characters.` : null}
          >
            <div className="input-group has-validation">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                className={inputClass('password')}
                value={values.password}
                onChange={handleChange}
                aria-invalid={!!errors.password}
                aria-describedby={errors.password ? 'password-error' : isSignup ? 'password-hint' : undefined}
              />
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => setShowPassword((s) => !s)}
                aria-pressed={showPassword}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </Field>

          {serverError && (
            <div className="alert alert-danger py-2" role="alert">
              {serverError}
            </div>
          )}

          <button type="submit" className="auth-submit" disabled={submitting}>
            {submitting
              ? isSignup ? 'Creating account...' : 'Logging in...'
              : isSignup ? 'Create account' : 'Log in'}
          </button>

          <p className="auth-footnote">
            {isSignup ? 'Already have an account?' : 'New here?'}{' '}
            <button type="button" className="auth-link" onClick={() => switchMode(isSignup ? 'login' : 'signup')}>
              {isSignup ? 'Log in' : 'Create an account'}
            </button>
          </p>
        </form>
      </div>
    </section>
  )
}
