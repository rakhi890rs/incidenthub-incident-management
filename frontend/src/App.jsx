import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { Loading } from './components/States.jsx'
import AppLayout from './layouts/AppLayout.jsx'
import IncidentDetailsPage from './pages/IncidentDetailsPage.jsx'
import IncidentsPage from './pages/IncidentsPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import ManageServicesPage from './pages/ManageServicesPage.jsx'
import NewIncidentPage from './pages/NewIncidentPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import ServiceDetailsPage from './pages/ServiceDetailsPage.jsx'
import ServicesPage from './pages/ServicesPage.jsx'
import { GuestOnly, RequireAdmin, RequireLogin } from './routes/guards.jsx'

// The chart library is large, so it is downloaded only with the dashboard.
const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'))

export default function App() {
  return (
    <Routes>
      <Route element={<GuestOnly />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<RequireLogin />}>
        <Route element={<AppLayout />}>
          <Route
            index
            element={
              <Suspense fallback={<Loading />}>
                <DashboardPage />
              </Suspense>
            }
          />
          <Route path="/incidents" element={<IncidentsPage />} />
          <Route path="/incidents/new" element={<NewIncidentPage />} />
          <Route path="/incidents/:id" element={<IncidentDetailsPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/services/:id" element={<ServiceDetailsPage />} />
          <Route element={<RequireAdmin />}>
            <Route path="/manage/services" element={<ManageServicesPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  )
}
