import React, { useEffect, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { setDoc, serverTimestamp } from 'firebase/firestore'
import { app, statusRef } from '../lib/firebase'
import useLaunch from '../lib/useLaunch'

const auth = getAuth(app)

const Shell = ({ children }) => (
  <main className="relative min-h-screen overflow-hidden bg-sky-950 px-6 py-10 text-white md:px-10">
    <div
      className="pointer-events-none absolute -left-40 -top-40 h-[60vmax] w-[60vmax] rounded-full"
      style={{ background: 'radial-gradient(circle, rgba(28,130,237,0.22), transparent 65%)' }}
    />
    <div
      className="pointer-events-none absolute -bottom-40 -right-40 h-[50vmax] w-[50vmax] rounded-full"
      style={{ background: 'radial-gradient(circle, rgba(34,170,214,0.2), transparent 65%)' }}
    />
    <div className="relative mx-auto max-w-6xl">{children}</div>
  </main>
)

// ── sign in ─────────────────────────────────────────────────────────────────
const Login = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password)
    } catch (err) {
      setError(
        err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found'
          ? 'Wrong email or password.'
          : 'Could not sign in. Check the connection and try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <Shell>
      <form onSubmit={submit} className="mx-auto mt-[12vh] max-w-sm rounded-3xl border border-white/10 bg-white/5 p-8 backdrop-blur-xl">
        <p className="text-xs font-medium uppercase tracking-[0.4em] text-aqua-400">iClub</p>
        <h1 className="mt-3 text-3xl font-bold">Launch control</h1>
        <p className="mt-2 text-sm text-night-400">Sign in with the admin account.</p>

        <label className="mt-6 block text-sm text-night-400">
          Email
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none focus:border-aqua-400"
          />
        </label>
        <label className="mt-4 block text-sm text-night-400">
          Password
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none focus:border-aqua-400"
          />
        </label>

        {error && <p className="mt-4 text-sm text-red-300">{error}</p>}

        <button
          type="submit"
          disabled={busy}
          className="mt-6 h-12 w-full rounded-full bg-gradient-to-r from-cyan-100 to-cyan-300 font-medium text-sky-950 disabled:opacity-60"
        >
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </Shell>
  )
}

// ── press and hold, so it can never be launched by accident ─────────────────
const HoldButton = ({ label, busyLabel, onDone, busy, holdMs = 1300, className = '', fill = 'bg-white/40' }) => {
  const [p, setP] = useState(0)
  const raf = useRef(0)
  const t0 = useRef(0)

  const stop = () => {
    cancelAnimationFrame(raf.current)
    setP(0)
  }
  const tick = (now) => {
    const k = Math.min(1, (now - t0.current) / holdMs)
    setP(k)
    if (k >= 1) {
      setP(0)
      onDone()
    } else {
      raf.current = requestAnimationFrame(tick)
    }
  }
  const start = () => {
    if (busy) return
    t0.current = performance.now()
    cancelAnimationFrame(raf.current)
    raf.current = requestAnimationFrame(tick)
  }
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  return (
    <button
      type="button"
      disabled={busy}
      onPointerDown={(e) => {
        e.preventDefault()
        start()
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault()
          start()
        }
      }}
      onKeyUp={(e) => (e.key === ' ' || e.key === 'Enter') && stop()}
      onContextMenu={(e) => e.preventDefault()}
      className={`relative h-20 w-full touch-none select-none overflow-hidden rounded-2xl text-xl font-bold disabled:opacity-60 ${className}`}
    >
      <span className={`absolute inset-y-0 left-0 ${fill}`} style={{ width: `${p * 100}%` }} />
      <span className="relative">{busy ? busyLabel : p > 0 ? 'Keep holding…' : label}</span>
    </button>
  )
}

// ── the control panel ───────────────────────────────────────────────────────
const Panel = ({ user }) => {
  const { status, connected, data } = useLaunch()
  const live = status === 'live'

  const [busy, setBusy] = useState(false)
  const [slow, setSlow] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [url, setUrl] = useState(() => localStorage.getItem('iclub-qr-url') || window.location.origin)
  const qrWrap = useRef(null)

  useEffect(() => {
    localStorage.setItem('iclub-qr-url', url)
  }, [url])

  const send = async (launched) => {
    setBusy(true)
    setError('')
    const timer = setTimeout(() => setSlow(true), 4000)
    try {
      await setDoc(statusRef, { launched, updatedAt: serverTimestamp(), by: user.email })
    } catch (err) {
      setError(
        err.code === 'permission-denied'
          ? 'This account is not allowed to change the launch status. Check the user ID in your Firestore rules.'
          : 'Could not reach the server. Check the connection and try again.',
      )
    } finally {
      clearTimeout(timer)
      setBusy(false)
      setSlow(false)
    }
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* clipboard not available */
    }
  }

  const downloadQr = () => {
    const svg = qrWrap.current?.querySelector('svg')
    if (!svg) return
    const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'iclub-qr.svg'
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const isLocalhost = /^(https?:\/\/)?(localhost|127\.0\.0\.1)/.test(url)
  const changedAt = data?.updatedAt?.toDate?.()

  return (
    <Shell>
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.4em] text-aqua-400">iClub</p>
          <h1 className="mt-1 text-2xl font-bold md:text-3xl">Launch control</h1>
        </div>
        <button
          type="button"
          onClick={() => signOut(auth)}
          className="rounded-full border border-white/15 px-5 py-2 text-sm text-night-400 transition-colors hover:text-white"
        >
          Sign out
        </button>
      </header>

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-start">
        {/* QR code */}
        <section className="text-center">
          <div className="mx-auto w-full max-w-[34rem] rounded-[2rem] bg-white p-5 shadow-[0_0_120px_rgba(95,212,240,0.18)] sm:p-7">
            <div ref={qrWrap}>
              <QRCodeSVG
                value={url || ' '}
                size={640}
                level="M"
                bgColor="#FFFFFF"
                fgColor="#04202E"
                style={{ display: 'block', width: '100%', height: 'auto' }}
              />
            </div>
          </div>
          <p className="mt-6 text-2xl font-bold md:text-3xl">Scan to join the launch</p>
          <p className="mt-1 break-all font-mono text-sm text-aqua-400">{url.replace(/^https?:\/\//, '')}</p>
        </section>

        {/* controls */}
        <section className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl md:p-8">
          {/* status */}
          <div className="flex items-center gap-3">
            <span className="relative flex h-3 w-3">
              {live && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />}
              <span
                className={`relative inline-flex h-3 w-3 rounded-full ${
                  live ? 'bg-emerald-400' : status === 'loading' ? 'bg-night-400' : 'bg-amber-400'
                }`}
              />
            </span>
            <span className="font-mono text-sm uppercase tracking-[0.3em]">
              {live ? 'Live' : status === 'loading' ? 'Connecting' : 'Waiting for launch'}
            </span>
          </div>
          <p className="mt-2 text-sm text-night-400">
            {live
              ? 'Everyone who opens the site sees the real website.'
              : 'Everyone who opens the site sees the “launching soon” page.'}
          </p>
          {changedAt && (
            <p className="mt-1 text-xs text-night-400/70">
              Last change: {changedAt.toLocaleString()} · {data.by}
            </p>
          )}
          {!connected && (
            <p className="mt-3 text-sm text-amber-300">
              Offline right now. Changes are sent automatically when the connection returns.
            </p>
          )}

          {/* launch */}
          <div className="mt-8">
            {live ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => window.confirm('Send everyone back to the “launching soon” page?') && send(false)}
                className="h-14 w-full rounded-2xl border border-white/20 text-white transition-colors hover:bg-white/10 disabled:opacity-60"
              >
                {busy ? 'Sending…' : 'Back to “launching soon”'}
              </button>
            ) : (
              <HoldButton
                label="Hold to launch"
                busyLabel="Launching…"
                busy={busy}
                onDone={() => send(true)}
                className="bg-gradient-to-r from-[#1C82ED] to-[#5FD4F0] text-sky-950 shadow-[0_0_60px_rgba(95,212,240,0.3)]"
              />
            )}
            {slow && <p className="mt-3 text-sm text-amber-300">Still sending… check the Wi-Fi. It goes out as soon as the connection is back.</p>}
            {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
          </div>

          {/* QR address */}
          <div className="mt-10 border-t border-white/10 pt-6">
            <label className="block text-sm text-night-400">
              Address in the QR code
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value.trim())}
                className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 font-mono text-sm text-white outline-none focus:border-aqua-400"
              />
            </label>
            {isLocalhost && (
              <p className="mt-2 text-sm text-amber-300">
                Phones cannot open “localhost”. Open this page on your real website address (or use your computer’s
                network address while testing).
              </p>
            )}
            <div className="mt-4 flex gap-3">
              <button type="button" onClick={copy} className="rounded-full border border-white/15 px-5 py-2 text-sm hover:bg-white/10">
                {copied ? 'Copied' : 'Copy link'}
              </button>
              <button type="button" onClick={downloadQr} className="rounded-full border border-white/15 px-5 py-2 text-sm hover:bg-white/10">
                Download QR
              </button>
            </div>
          </div>
        </section>
      </div>
    </Shell>
  )
}

const Admin = () => {
  const [user, setUser] = useState(undefined) // undefined = still checking

  useEffect(() => onAuthStateChanged(auth, setUser), [])

  if (user === undefined) return <div className="fixed inset-0 bg-sky-950" />
  if (!user) return <Login />
  return <Panel user={user} />
}

export default Admin