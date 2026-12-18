import React, { useCallback, useEffect, useState } from 'react'
import { AuthContext } from './authContext'
import { adminSignIn, adminSignOut, onAdminChange } from '../services/adminService'

export default function AuthProvider({ children }) {
  const [authState, setAuthState] = useState({
    user: null,
    isAdmin: false,
    loading: true,
  })

  useEffect(() => {
    const unsubscribe = onAdminChange((user, isAdmin) => {
      setAuthState({
        user: user || null,
        isAdmin: Boolean(user && isAdmin),
        loading: false,
      })
    })
    return unsubscribe
  }, [])

  const signIn = useCallback(async (email, password, options) => {
    return adminSignIn(email, password, options)
  }, [])

  const signOut = useCallback(async () => {
    await adminSignOut()
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user: authState.user,
        isAdmin: authState.isAdmin,
        loading: authState.loading,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
