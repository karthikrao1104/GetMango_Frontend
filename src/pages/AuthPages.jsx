import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { authApi } from '../api/client.js'
import { GoogleSignInButton } from '../components/GoogleSignInButton.jsx'
import { PasswordInput } from '../components/PasswordInput.jsx'
import { ROUTES } from '../config/siteConfig.js'
import { useAuth } from '../context/AuthContext.jsx'
import { isSafeInternalPath } from '../lib/format.js'

function getNextPath(searchParams) {
  const raw = searchParams.get('next') || ''
  return isSafeInternalPath(raw) ? raw : ROUTES.orders
}

function mapFieldErrors(fields) {
  const out = {}
  if (!fields) return out
  Object.entries(fields).forEach(([k, v]) => {
    out[k] = Array.isArray(v) ? v.join(' ') : String(v)
  })
  return out
}

export function LoginPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { login } = useAuth()
  const nextPath = getNextPath(searchParams)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting) return
    setError('')
    setSubmitting(true)
    try {
      const signedIn = await login(email, password)
      const isConsoleUser = Boolean(signedIn?.permissions?.can_access_console)
      if (isConsoleUser) {
        const rawNext = searchParams.get('next') || ''
        const dest = isSafeInternalPath(rawNext) && rawNext.startsWith('/manage') ? rawNext : '/manage'
        navigate(dest, { replace: true })
      } else {
        navigate(nextPath, { replace: true })
      }
    } catch (err) {
      setError(
        err?.fields?.non_field_errors?.[0] ||
          err?.message ||
          'Incorrect email or password. Please try again.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="container">
      <div className="auth-shell panel">
        <h1>Sign in</h1>
        <p style={{ color: 'var(--muted)', marginBottom: 18 }}>
          Sign in with your email to shop, track Cash on Delivery orders, or access your Manager / Admin console.
        </p>

        {error ? (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field">
            <label htmlFor="login-email">Email address</label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="login-password">Password</label>
            <PasswordInput
              id="login-password"
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <GoogleSignInButton
          text="continue_with"
          onError={(msg) => setError(msg)}
          onSuccess={() => navigate(nextPath, { replace: true })}
        />

        <div style={{ marginTop: 18, fontSize: '0.92rem', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <Link to={ROUTES.forgotPassword}>Forgot your password?</Link>
          <span>
            New to Get Mango?{' '}
            <Link to={`${ROUTES.register}${searchParams.get('next') ? `?next=${encodeURIComponent(nextPath)}` : ''}`}>
              Create an account
            </Link>
          </span>
        </div>
      </div>
    </div>
  )
}

export function RegisterPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { register } = useAuth()
  const nextPath = getNextPath(searchParams)

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting) return
    setError('')
    setFieldErrors({})
    if (password !== passwordConfirm) {
      setFieldErrors({ password_confirm: 'Passwords do not match.' })
      return
    }
    setSubmitting(true)
    try {
      await register({
        full_name: fullName,
        email,
        password,
        password_confirm: passwordConfirm,
      })
      navigate(nextPath, { replace: true })
    } catch (err) {
      const mapped = mapFieldErrors(err?.fields)
      setFieldErrors(mapped)
      setError(
        mapped.email ||
          err?.message ||
          'We could not create your account. Please check the highlighted fields.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="container">
      <div className="auth-shell panel">
        <h1>Create account</h1>
        <p style={{ color: 'var(--muted)', marginBottom: 18 }}>
          One account per email address. We&rsquo;ll ask for your mobile number at checkout.
        </p>

        {error ? (
          <div className="alert alert-error" role="alert">
            {error}
            {fieldErrors.email ? (
              <div style={{ marginTop: 8 }}>
                <Link to={ROUTES.login}>Sign in</Link> · <Link to={ROUTES.forgotPassword}>Reset password</Link>
              </div>
            ) : null}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field">
            <label htmlFor="reg-name">Full name</label>
            <input
              id="reg-name"
              name="full_name"
              type="text"
              autoComplete="name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              aria-invalid={fieldErrors.full_name ? 'true' : undefined}
            />
            {fieldErrors.full_name ? <span className="field-error">{fieldErrors.full_name}</span> : null}
          </div>

          <div className="field">
            <label htmlFor="reg-email">Email address</label>
            <input
              id="reg-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={fieldErrors.email ? 'true' : undefined}
            />
            {fieldErrors.email ? <span className="field-error">{fieldErrors.email}</span> : null}
          </div>

          <div className="field">
            <label htmlFor="reg-password">Password</label>
            <PasswordInput
              id="reg-password"
              name="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={fieldErrors.password}
            />
            <span className="field-hint">At least 4 characters.</span>
            {fieldErrors.password ? <span className="field-error">{fieldErrors.password}</span> : null}
          </div>

          <div className="field">
            <label htmlFor="reg-password-confirm">Confirm password</label>
            <PasswordInput
              id="reg-password-confirm"
              name="password_confirm"
              autoComplete="new-password"
              value={passwordConfirm}
              onChange={(e) => setPasswordConfirm(e.target.value)}
              error={fieldErrors.password_confirm}
            />
            {fieldErrors.password_confirm ? (
              <span className="field-error">{fieldErrors.password_confirm}</span>
            ) : null}
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <GoogleSignInButton
          text="signup_with"
          onError={(msg) => setError(msg)}
          onSuccess={() => navigate(nextPath, { replace: true })}
        />

        <p style={{ marginTop: 18, fontSize: '0.92rem', marginBottom: 0 }}>
          Already have an account?{' '}
          <Link to={`${ROUTES.login}${searchParams.get('next') ? `?next=${encodeURIComponent(nextPath)}` : ''}`}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [sentMessage, setSentMessage] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting) return
    setError('')
    setSubmitting(true)
    try {
      const data = await authApi.requestPasswordReset(email)
      setSentMessage(
        data?.detail ||
          'If an account exists for that email address, we have sent a password reset link.'
      )
    } catch (err) {
      setError(err?.message || 'Could not process your request right now.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="container">
      <div className="auth-shell panel">
        <h1>Reset password</h1>
        <p style={{ color: 'var(--muted)', marginBottom: 18 }}>
          Enter your email address and we&rsquo;ll send a single-use password reset link if an account exists.
        </p>

        {sentMessage ? (
          <div className="alert alert-success" role="status">
            {sentMessage}
          </div>
        ) : null}
        {error ? <div className="alert alert-error" role="alert">{error}</div> : null}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field">
            <label htmlFor="reset-email">Email address</label>
            <input
              id="reset-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Sending…' : 'Send reset link'}
          </button>
        </form>

        <p style={{ marginTop: 18, fontSize: '0.92rem', marginBottom: 0 }}>
          <Link to={ROUTES.login}>Back to sign in</Link>
        </p>
      </div>
    </div>
  )
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const uid = searchParams.get('uid') || ''
  const token = searchParams.get('token') || ''

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState('')
  const [doneMessage, setDoneMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting) return
    setError('')
    setFieldErrors({})
    if (!uid || !token) {
      setError('This reset link is incomplete or invalid.')
      return
    }
    if (newPassword !== confirmPassword) {
      setFieldErrors({ new_password_confirm: 'Passwords do not match.' })
      return
    }
    setSubmitting(true)
    try {
      const data = await authApi.confirmPasswordReset({
        uid,
        token,
        new_password: newPassword,
        new_password_confirm: confirmPassword,
      })
      setDoneMessage(data?.detail || 'Your password has been updated. You can now sign in.')
    } catch (err) {
      setFieldErrors(mapFieldErrors(err?.fields))
      setError(err?.message || 'This password reset link is invalid or has expired.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="container">
      <div className="auth-shell panel">
        <h1>Choose a new password</h1>

        {doneMessage ? (
          <>
            <div className="alert alert-success" role="status">
              {doneMessage}
            </div>
            <Link to={ROUTES.login} className="btn btn-primary btn-block">
              Sign in
            </Link>
          </>
        ) : (
          <>
            {error ? <div className="alert alert-error" role="alert">{error}</div> : null}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="field">
                <label htmlFor="new-pw">New password</label>
                <PasswordInput
                  id="new-pw"
                  name="new_password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  error={fieldErrors.new_password}
                />
                {fieldErrors.new_password ? <span className="field-error">{fieldErrors.new_password}</span> : null}
              </div>
              <div className="field">
                <label htmlFor="new-pw-confirm">Confirm new password</label>
                <PasswordInput
                  id="new-pw-confirm"
                  name="new_password_confirm"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  error={fieldErrors.new_password_confirm}
                />
                {fieldErrors.new_password_confirm ? (
                  <span className="field-error">{fieldErrors.new_password_confirm}</span>
                ) : null}
              </div>
              <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
                {submitting ? 'Updating…' : 'Update password'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
