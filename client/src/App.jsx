import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import useLaunch from './lib/useLaunch'
import ComingSoon from './pages/ComingSoon'

// the real website and the admin panel are only downloaded when they are needed
const Site = lazy(() => import('./Site'))
const Admin = lazy(() => import('./pages/Admin'))

// developers: add ?preview to the address while running `npm run dev` to see the site before launch
const PREVIEW = import.meta.env.DEV && new URLSearchParams(window.location.search).has('preview')

const Splash = () => <div className="fixed inset-0 bg-sky-950" />

const Public = () => {
  const { status, connected } = useLaunch()
  const [sawTeaser, setSawTeaser] = useState(false) // true once this visitor has been shown the teaser
  const [revealed, setRevealed] = useState(false) // true once the "We’re live" moment has finished

  useEffect(() => {
    if (status === 'waiting') {
      setSawTeaser(true)
      setRevealed(false)
    }
  }, [status])

  // while waiting, quietly download the real site (spread out, so the venue Wi-Fi is not hit all at once)
  useEffect(() => {
    if (status !== 'waiting') return undefined
    const t = setTimeout(() => import('./Site'), 2000 + Math.random() * 12000)
    return () => clearTimeout(t)
  }, [status])

  const done = useCallback(() => setRevealed(true), [])
  const live = PREVIEW || status === 'live'

  // already launched when they arrived, or the teaser has finished its "live" moment
  if (live && (PREVIEW || !sawTeaser || revealed)) {
    return (
      <Suspense fallback={<Splash />}>
        <Site />
      </Suspense>
    )
  }
  if (status === 'loading') return <Splash />
  return <ComingSoon live={live} connected={connected} onLaunched={done} />
}

const App = () => {
  const onAdmin = window.location.pathname.replace(/\/+$/, '') === '/admin'
  if (onAdmin) {
    return (
      <Suspense fallback={<Splash />}>
        <Admin />
      </Suspense>
    )
  }
  return <Public />
}

export default App