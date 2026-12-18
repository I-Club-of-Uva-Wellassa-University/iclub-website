import React, { useEffect, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { AlertCircle, ArrowLeft, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import Spinner from '../components/Spinner'

const MARK_PATH =
  'M453.4 460.2 L349.9 460 L324.6 492.6 L323.3 460.5 L285.1 498.4 L347.9 499.4 L293.1 575.4 L369.6 575.6 L392.8 543.5 L360.5 542.9 L391.2 499.1 L425.6 498.6 Z'

const MAX_FAILED_ATTEMPTS = 5
const COOLDOWN_SECONDS = 15

function mapAuthError(err) {
  const code = err?.code || ''
  if (code === 'not-admin') {
    return 'This account does not have admin access.'
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found' ||
    code === 'auth/invalid-email'
  ) {
    return 'Wrong email or password.'
  }
  if (code === 'auth/network-request-failed') {
    return 'No connection. Please check your network and try again.'
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many failed attempts. Please wait a moment before trying again.'
  }
  return 'Unable to sign in right now. Please try again.'
}

export default function LoginPage() {
  const { user, isAdmin, loading, signIn } = useAuth()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [failedAttempts, setFailedAttempts] = useState(0)
  const [cooldownLeft, setCooldownLeft] = useState(0)

  useEffect(() => {
    if (cooldownLeft <= 0) return undefined
    const timer = setInterval(() => {
      setCooldownLeft((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [cooldownLeft])

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#D8E7F3] text-sky-950">
        <Spinner size="lg" label="Checking admin session" />
      </div>
    )
  }

  if (user) {
    const target = isAdmin
      ? location.state?.from || '/admin/registrations'
      : '/admin/registrations'
    return <Navigate to={target} replace />
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (cooldownLeft > 0 || submitting) return

    const trimmedEmail = email.trim()
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Enter a valid email address.')
      return
    }
    if (!password) {
      setError('Enter your password.')
      return
    }

    setError('')
    setSubmitting(true)

    try {
      await signIn(trimmedEmail, password)
      setFailedAttempts(0)
    } catch (err) {
      const nextFails = failedAttempts + 1
      setFailedAttempts(nextFails)
      if (nextFails >= MAX_FAILED_ATTEMPTS) {
        setCooldownLeft(COOLDOWN_SECONDS)
        setFailedAttempts(0)
        setError(`Too many failed attempts. Wait ${COOLDOWN_SECONDS}s before retrying.`)
      } else {
        setError(mapAuthError(err))
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-gradient-to-b from-[#CEE0EE] to-[#E1EDF6] px-4 py-8 text-sky-950 sm:px-6">
      <div className="w-full max-w-[410px]">
        <main className="rounded-2xl border border-sky-900/15 bg-[#EDF4FA] p-6 shadow-sm sm:p-8">
          <div className="mb-7 flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-950">
              <svg viewBox="281 456 177 124" className="h-5 w-7" fill="none" aria-hidden="true">
                <path
                  d={MARK_PATH}
                  fill="#89CBDB"
                  stroke="#4FB3DA"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-sky-800">
                iClub · UWU
              </p>
              <h1 className="text-xl font-semibold tracking-tight text-sky-950 sm:text-2xl">
                Admin Login
              </h1>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0 text-rose-600" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="mb-1.5 block text-xs font-medium text-sky-950"
              >
                Email
              </label>
              <div className="relative">
                <Mail
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sky-900/50"
                />
                <input
                  id="admin-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  spellCheck={false}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@iclub.uwu.ac.lk"
                  className="h-11 w-full rounded-xl border border-sky-900/15 bg-[#F6FAFD] pr-4 pl-10 text-sm text-sky-950 placeholder:text-sky-900/40 transition-colors focus:border-sky-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-700/15"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-xs font-medium text-sky-950"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sky-900/50"
                />
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="h-11 w-full rounded-xl border border-sky-900/15 bg-[#F6FAFD] pr-11 pl-10 text-sm text-sky-950 placeholder:text-sky-900/40 transition-colors focus:border-sky-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-700/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-sky-900/55 transition-colors hover:bg-sky-900/10 hover:text-sky-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || cooldownLeft > 0}
              className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-sky-900 px-5 text-sm font-semibold text-sky-50 transition-colors hover:bg-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-55"
            >
              {submitting ? (
                <>
                  <Spinner size="xs" label="Signing in" />
                  Signing in…
                </>
              ) : cooldownLeft > 0 ? (
                `Wait ${cooldownLeft}s`
              ) : (
                'Sign in'
              )}
            </button>
          </form>

          <div className="mt-6 border-t border-sky-900/10 pt-4 text-xs">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sky-900/70 transition-colors hover:text-sky-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
            >
              <ArrowLeft size={13} aria-hidden="true" />
              Back to site
            </Link>
          </div>
        </main>
      </div>
    </div>
  )
}
