import { Suspense, lazy } from 'react'
// no changes with

const Site = lazy(() => import('./Site'))

const Splash = () => <div className="fixed inset-0 bg-sky-950" />

const App = () => (
    <Suspense fallback={<Splash />}>
      <Site />
    </Suspense>
)

export default App