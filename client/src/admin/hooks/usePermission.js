import { useCallback } from 'react'
import { useAuth } from '../hooks/useAuth'

/**
 * Central permission gate for the admin dashboard.
 *
 * Today every verified admin (`isAdmin === true`) is granted all permissions.
 * When `admins/{uid}` adds a `role` field later, only this hook needs to map
 * roles to permission keys (`registrations.view`, `registrations.accept`, etc.).
 *
 * Note: UI permission checks only improve UX; real authorization is enforced
 * by Firestore security rules on the backend.
 */
export function usePermission() {
  const { user, isAdmin } = useAuth()

  const can = useCallback(
    (permissionKey) => {
      if (!user || !isAdmin) return false
      if (!permissionKey) return true

      // Future role-based map can inspect `user.role` here.
      return true
    },
    [user, isAdmin],
  )

  return { can }
}
