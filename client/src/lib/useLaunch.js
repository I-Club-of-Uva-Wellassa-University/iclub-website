import { useEffect, useState } from 'react'
import { onSnapshot } from 'firebase/firestore'
import { statusRef } from './firebase'

// status: 'loading' (no answer yet) | 'waiting' (not launched) | 'live'
// connected: false while we only have cached data or the connection dropped
export default function useLaunch() {
  const [state, setState] = useState({ status: 'loading', connected: false, data: null })

  useEffect(() => {
    // if the server never answers, show the teaser instead of a blank screen
    const giveUp = setTimeout(
      () => setState((s) => (s.status === 'loading' ? { ...s, status: 'waiting' } : s)),
      6000,
    )

    const unsubscribe = onSnapshot(
      statusRef,
      { includeMetadataChanges: true },
      (snap) => {
        if (snap.metadata.fromCache) {
          // not confirmed by the server: keep what we know, just mark it as offline
          setState((s) => ({ ...s, connected: false }))
          return
        }
        clearTimeout(giveUp)
        const data = snap.exists() ? snap.data({ serverTimestamps: 'estimate' }) : null
        setState({ status: data?.launched === true ? 'live' : 'waiting', connected: true, data })
      },
      () =>
        setState((s) => ({ ...s, status: s.status === 'loading' ? 'waiting' : s.status, connected: false })),
    )

    return () => {
      clearTimeout(giveUp)
      unsubscribe()
    }
  }, [])

  return state
}