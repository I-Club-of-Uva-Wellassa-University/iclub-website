import React, { useEffect, useMemo } from 'react'
import { NavLink } from 'react-router-dom'
import {
  Calendar,
  FileText,
  LayoutGrid,
  Megaphone,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Shield,
  Users,
  X,
} from 'lucide-react'
import { modules } from '../modules/registry'
import { usePermission } from '../hooks/usePermission'
import { cn } from '@/lib/utils'

const MARK_PATH =
  'M453.4 460.2 L349.9 460 L324.6 492.6 L323.3 460.5 L285.1 498.4 L347.9 499.4 L293.1 575.4 L369.6 575.6 L392.8 543.5 L360.5 542.9 L391.2 499.1 L425.6 498.6 Z'

const ICON_MAP = {
  Users,
  Calendar,
  Megaphone,
  FileText,
  Settings,
  Shield,
  LayoutGrid,
}

export default function Sidebar({
  mobileOpen,
  onMobileClose,
  collapsed,
  onToggleCollapse,
}) {
  const { can } = usePermission()

  useEffect(() => {
    if (!mobileOpen) return undefined
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onMobileClose?.()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mobileOpen, onMobileClose])

  const groupedModules = useMemo(() => {
    const allowed = modules.filter((mod) => can(mod.permission))
    const groups = new Map()
    for (const mod of allowed) {
      const groupName = mod.group || 'General'
      if (!groups.has(groupName)) groups.set(groupName, [])
      groups.get(groupName).push(mod)
    }
    return Array.from(groups.entries())
  }, [can])

  const renderNav = (isCompact) => (
    <nav aria-label="Admin modules" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {groupedModules.map(([groupName, items]) => (
        <div key={groupName}>
          {!isCompact && (
            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-300/60">
              {groupName}
            </p>
          )}
          <ul className="space-y-1">
            {items.map((mod) => {
              const Icon = ICON_MAP[mod.icon] || LayoutGrid
              return (
                <li key={mod.id}>
                  <NavLink
                    to={`/admin/${mod.path}`}
                    onClick={() => onMobileClose?.()}
                    title={isCompact ? mod.label : undefined}
                    className={({ isActive }) =>
                      cn(
                        'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aqua-400',
                        isCompact && 'justify-center px-2',
                        isActive
                          ? 'border border-aqua-400/30 bg-sky-900 text-aqua-300'
                          : 'border border-transparent text-sky-50/75 hover:bg-sky-900/60 hover:text-white',
                      )
                    }
                  >
                    <Icon size={18} className="shrink-0" aria-hidden="true" />
                    {!isCompact && <span className="truncate">{mod.label}</span>}
                  </NavLink>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        aria-label="Sidebar navigation"
        className={cn(
          'hidden shrink-0 flex-col border-r border-sky-900 bg-sky-950 text-sky-50 transition-[width] duration-200 lg:flex',
          collapsed ? 'w-[76px]' : 'w-64',
        )}
      >
        <div
          className={cn(
            'flex h-16 items-center border-b border-sky-900 px-3.5',
            collapsed ? 'justify-center' : 'justify-between',
          )}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-aqua-400/25 bg-sky-900">
              <svg viewBox="281 456 177 124" className="h-4 w-6" fill="none" aria-hidden="true">
                <path
                  d={MARK_PATH}
                  fill="#89CBDB"
                  stroke="#4FB3DA"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">iClub Admin</p>
                <p className="truncate text-[10px] font-medium uppercase tracking-[0.18em] text-aqua-400">
                  UWU · ICT
                </p>
              </div>
            )}
          </div>

          {!collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-sky-300/70 transition-colors hover:bg-sky-900 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aqua-400"
            >
              <PanelLeftClose size={17} />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="flex justify-center border-b border-sky-900/70 py-2.5">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-800 bg-sky-900/70 text-aqua-300 transition-colors hover:bg-sky-900 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aqua-400"
            >
              <PanelLeftOpen size={17} />
            </button>
          </div>
        )}

        {renderNav(collapsed)}

        {!collapsed && (
          <div className="border-t border-sky-900 p-3">
            <div className="rounded-xl border border-sky-800/80 bg-sky-900/50 px-3 py-2.5">
              <p className="text-[11px] font-medium text-sky-50">iClub Admin Portal</p>
              <p className="mt-0.5 text-[11px] text-sky-300/75">
                Modules registered in{' '}
                <code className="font-mono text-aqua-300">registry.js</code>
              </p>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile & tablet drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="presentation">
          <div
            aria-hidden="true"
            onClick={onMobileClose}
            className="fixed inset-0 bg-sky-950/50 backdrop-blur-xs"
          />
          <aside
            aria-label="Mobile navigation"
            className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-sky-900 bg-sky-950 text-sky-50 shadow-xl"
          >
            <div className="flex h-16 items-center justify-between border-b border-sky-900 px-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-aqua-400/25 bg-sky-900">
                  <svg viewBox="281 456 177 124" className="h-4 w-6" fill="none" aria-hidden="true">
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
                  <p className="text-sm font-semibold text-white">iClub Admin</p>
                  <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-aqua-400">
                    UWU · ICT
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onMobileClose}
                aria-label="Close navigation menu"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-sky-300/75 hover:bg-sky-900 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aqua-400"
              >
                <X size={18} />
              </button>
            </div>

            {renderNav(false)}
          </aside>
        </div>
      )}
    </>
  )
}
