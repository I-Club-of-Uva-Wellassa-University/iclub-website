import React, { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { LogOut, Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { modules } from '../modules/registry'
import Spinner from '../components/Spinner'

export default function Topbar({
  onOpenMobileNav,
  sidebarCollapsed,
  onToggleDesktopSidebar,
}) {
  const { user, signOut } = useAuth()
  const location = useLocation()
  const [signingOut, setSigningOut] = useState(false)

  const currentModule = modules.find((mod) =>
    location.pathname.startsWith(`/admin/${mod.path}`),
  )

  const handleSignOut = async () => {
    if (signingOut) return
    setSigningOut(true)
    try {
      await signOut()
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-sky-900/15 bg-[#E6F0F8]/95 px-4 backdrop-blur-md sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        {/* Mobile & tablet drawer trigger */}
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-900/15 bg-[#EDF4FA] text-sky-950 transition-colors hover:border-sky-700/40 hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 lg:hidden"
        >
          <Menu size={18} />
        </button>

        {/* Desktop sidebar toggle (always accessible) */}
        <button
          type="button"
          onClick={onToggleDesktopSidebar}
          aria-label={sidebarCollapsed ? 'Open sidebar' : 'Close sidebar'}
          title={sidebarCollapsed ? 'Open sidebar' : 'Close sidebar'}
          className="hidden h-9 w-9 items-center justify-center rounded-xl border border-sky-900/15 bg-[#EDF4FA] text-sky-950 transition-colors hover:border-sky-700/40 hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 lg:flex"
        >
          {sidebarCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-sky-900/65">
            <span className="hidden sm:inline">Admin</span>
            <span className="hidden sm:inline" aria-hidden="true">/</span>
            <span className="truncate text-sm font-semibold text-sky-950">
              {currentModule?.label || 'Dashboard'}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        {user?.email && (
          <div className="hidden items-center gap-2 rounded-xl border border-sky-900/15 bg-[#EDF4FA] px-3 py-1.5 text-xs sm:flex">
            <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
            <span className="max-w-[190px] truncate font-medium text-sky-950">
              {user.email}
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="inline-flex items-center gap-1.5 rounded-xl border border-sky-900/15 bg-[#EDF4FA] px-3 py-1.5 text-xs font-medium text-sky-950 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 disabled:opacity-50"
        >
          {signingOut ? (
            <Spinner size="xs" label="Signing out" />
          ) : (
            <LogOut size={14} aria-hidden="true" />
          )}
          <span>Sign out</span>
        </button>
      </div>
    </header>
  )
}
