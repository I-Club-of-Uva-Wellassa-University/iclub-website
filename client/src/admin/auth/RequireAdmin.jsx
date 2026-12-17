import React from 'react'
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { LogOut, ShieldAlert } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import Spinner from '../components/Spinner'

/**
 * Route guard for `/admin/*`.
 *
 * - Waits for auth verification before rendering to avoid login flash.
 * - Redirects unauthenticated visitors to `/admin/login`.
 * - Displays an explicit "You do not have access" screen with Sign out
 *   for authenticated accounts that are not listed in `admins/{uid}`.
 *
 * Note: UI guards are UX only; Firestore security rules enforce real access control.
 */
export default function RequireAdmin({ children }) {
  const { user, isAdmin, loading, signOut } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#D8E7F3] text-sky-950">
        <div className="flex flex-col items-center gap-3">
          <Spinner size="lg" label="Checking admin access" />
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-sky-900/65">
            Checking access…
          </p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/admin/login" state={{ from: location.pathname }} replace />
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#D8E7F3] px-4 text-sky-950">
        <div className="w-full max-w-md rounded-2xl border border-rose-300 bg-[#EDF4FA] p-7 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-rose-300 bg-rose-50 text-rose-600">
            <ShieldAlert size={24} aria-hidden="true" />
          </div>

          <h1 className="text-xl font-semibold text-sky-950">You do not have access</h1>
          <p className="mt-2 text-sm leading-relaxed text-sky-900/80">
            Signed in as{' '}
            <span className="font-medium text-sky-950">{user.email}</span>, but this
            account is not registered as an iClub administrator.
          </p>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-900 px-5 py-2.5 text-sm font-semibold text-sky-50 transition-colors hover:bg-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
            >
              <LogOut size={16} aria-hidden="true" />
              Sign out
            </button>
            <Link
              to="/"
              className="inline-flex items-center justify-center rounded-xl border border-sky-900/15 bg-[#E1EDF7] px-5 py-2.5 text-sm font-medium text-sky-950 transition-colors hover:bg-sky-300/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
            >
              Return to site
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return children || <Outlet />
}
