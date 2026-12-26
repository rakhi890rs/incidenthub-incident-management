import { useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Loading } from '../components/States.jsx'
import { useAuth } from '../hooks/useAuth.js'

// These guards only decide what to show. The backend checks every request
// itself, so skipping them in the browser gives nobody extra access.

// Shown while we find out who is logged in. After a few seconds it explains the
// wait, because free hosting puts the server to sleep when nobody uses it.
function Opening() {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 4000)
    return () => clearTimeout(timer)
  }, [])
  return (
    <Loading
      label={slow ? 'Waking up the server. This can take about a minute.' : 'Opening IncidentHub'}
    />
  )
}

export function RequireLogin() {
  const { user, checking } = useAuth()
  const location = useLocation()
  if (checking) return <Opening />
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
  if (checking) return <Opening />
  // After logging in, go back to the page the user first asked for.
  if (user) return <Navigate to={location.state?.from ?? '/'} replace />
  return <Outlet />
}
