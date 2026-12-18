import { Suspense, lazy } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom' //imports to app

const Site = lazy(() => import('./Site'))
const Register = lazy(() => import('./pages/Register'))
const AdminApp = lazy(() => import('./admin/AdminApp'))

const Splash = () => <div className="fixed inset-0 bg-sky-950" />

const App = () => (
    <BrowserRouter>
        <Suspense fallback={<Splash />}>
            <Routes>
                <Route path="/admin/*" element={<AdminApp />} />
                <Route path="/register" element={<Register />} />
                <Route path="/" element={<Site />} />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </Suspense>
    </BrowserRouter>
)

export default App