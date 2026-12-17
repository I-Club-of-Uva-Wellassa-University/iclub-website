import { Suspense, lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'

const Site = lazy(() => import('./Site'))
const AdminApp = lazy(() => import('./admin/AdminApp'))

const Splash = () => <div className="fixed inset-0 bg-sky-950" />
const AdminSplash = () => <div className="fixed inset-0 bg-[#D8E7F3]" />

const App = () => (
  <BrowserRouter>
    <Routes>
      <Route
        path="/admin/*"
        element={
          <Suspense fallback={<AdminSplash />}>
            <AdminApp />
          </Suspense>
        }
      />
      <Route
        path="*"
        element={
          <Suspense fallback={<Splash />}>
            <Site />
          </Suspense>
        }
      />
    </Routes>
  </BrowserRouter>
)

export default App