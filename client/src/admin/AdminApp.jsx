import React, { Suspense, lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import AuthProvider from './auth/AuthProvider'
import LoginPage from './auth/LoginPage'
import RequireAdmin from './auth/RequireAdmin'
import Spinner from './components/Spinner'
import ToastProvider from './components/Toast'
import { usePermission } from './hooks/usePermission'
import AdminLayout from './layout/AdminLayout'
import { modules } from './modules/registry'

const LAZY_MODULES = modules.map((mod) => ({
  ...mod,
  Component: lazy(mod.component),
}))

function ModuleLoader() {
  return (
    <div className="flex min-h-[320px] items-center justify-center rounded-2xl border border-sky-900/15 bg-[#EDF4FA]">
      <div className="flex flex-col items-center gap-3">
        <Spinner size="md" label="Loading module" />
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-sky-900/65">
          Loading module…
        </p>
      </div>
    </div>
  )
}

function ModuleRoute({ permission, Component }) {
  const { can } = usePermission()

  if (!can(permission)) {
    return (
      <div className="rounded-2xl border border-rose-300 bg-[#EDF4FA] p-8 text-center">
        <h2 className="text-base font-semibold text-sky-950">Module restricted</h2>
        <p className="mt-1 text-sm text-sky-900/75">
          Your administrator role does not include access to this module.
        </p>
      </div>
    )
  }

  return (
    <Suspense fallback={<ModuleLoader />}>
      <Component />
    </Suspense>
  )
}

export default function AdminApp() {
  const defaultPath = LAZY_MODULES[0]?.path || 'registrations'

  return (
    <AuthProvider>
      <ToastProvider>
        <Routes>
          <Route path="login" element={<LoginPage />} />

          <Route element={<RequireAdmin />}>
            <Route element={<AdminLayout />}>
              <Route index element={<Navigate to={defaultPath} replace />} />
              {LAZY_MODULES.map((mod) => (
                <Route
                  key={mod.id}
                  path={mod.path}
                  element={
                    <ModuleRoute
                      permission={mod.permission}
                      Component={mod.Component}
                    />
                  }
                />
              ))}
              <Route path="*" element={<Navigate to={defaultPath} replace />} />
            </Route>
          </Route>
        </Routes>
      </ToastProvider>
    </AuthProvider>
  )
}
