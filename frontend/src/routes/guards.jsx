import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Loading } from '../components/States.jsx'
import { useAuth } from '../hooks/useAuth.js'

// These guards only decide what to show. The backend checks every request
// itself, so skipping them in the browser gives nobody extra access.

export function RequireLogin() {
  const { user, checking } = useAuth()
  const location = useLocation()
  if (checking) return <Loading label="Opening IncidentHub" />
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  return <Outlet />
}

export function RequireAdmin() {
  const { isAdmin } = useAuth()
  return isAdmin ? <Outlet /> : <Navigate to="/services" replace />
}

export function GuestOnly() {
  const { user, checking } = useAuth()
  const location = useLocation()
  if (checking) return <Loading label="Opening IncidentHub" />
  // After logging in, go back to the page the user first asked for.
  if (user) return <Navigate to={location.state?.from ?? '/'} replace />
  return <Outlet />
}
