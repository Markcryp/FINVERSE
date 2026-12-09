import { useState } from 'react'
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import './auth.css'

export default function Register({ onSwitch }) {
  const { register } = useAuth()

  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (password.length < 8) {
      setError('Your password must have at least 8 characters.')
      return
    }

    if (password !== confirmPassword) {
      setError('Your passwords do not match.')
      return
    }

    setSubmitting(true)

    try {
      await register({
        username,
        email,
        password,
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-screen">
      <div className="auth-glow auth-glow-one" />
      <div className="auth-glow auth-glow-two" />

      <section className="auth-card auth-card-register">
        <div className="auth-brand">
          <div className="auth-brand-icon">F</div>
          <span>FINVERSE<span>.</span></span>
        </div>

        <div className="auth-heading">
          <div className="auth-eyebrow">
            <Sparkles size={14} />
            START YOUR JOURNEY
          </div>

          <h1>Create your <span>universe.</span></h1>
          <p>Build better money habits, one step at a time.</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <label htmlFor="register-username">Username</label>

          <div className="auth-input-wrap">
            <UserRound size={18} />
            <input
              id="register-username"
              type="text"
              placeholder="Choose a username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
              minLength={3}
              maxLength={50}
              required
            />
          </div>

          <label htmlFor="register-email">Email address</label>

          <div className="auth-input-wrap">
            <Mail size={18} />
            <input
              id="register-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <label htmlFor="register-password">Password</label>

          <div className="auth-input-wrap">
            <LockKeyhole size={18} />
            <input
              id="register-password"
              type={showPassword ? 'text' : 'password'}
              placeholder="At least 8 characters"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
            />

            <button
              type="button"
              className="auth-password-toggle"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <label htmlFor="register-confirm">Confirm password</label>

          <div className="auth-input-wrap">
            <LockKeyhole size={18} />
            <input
              id="register-confirm"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password again"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              autoComplete="new-password"
              required
            />
          </div>

          {error && (
            <div className="auth-error">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="auth-submit"
            disabled={submitting}
          >
            {submitting ? 'Creating account...' : 'Create my account'}
            {!submitting && <ArrowRight size={18} />}
          </button>
        </form>

        <div className="auth-switch">
          Already have an account?
          <button onClick={onSwitch}>Sign in</button>
        </div>

        <div className="auth-security">
          <ShieldCheck size={16} />
          Your financial information stays private
        </div>
      </section>

      <div className="auth-footer">
        FINVERSE · YOUR MONEY, YOUR UNIVERSE
      </div>
    </main>
  )
}