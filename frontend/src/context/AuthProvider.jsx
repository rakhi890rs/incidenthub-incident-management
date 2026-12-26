import { useEffect, useMemo, useState } from 'react'
import { api, SESSION_EXPIRED } from '../api/client.js'
import { useToast } from '../hooks/useToast.js'
import { AuthContext } from './contexts.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(true)
  const toast = useToast()

  // JavaScript cannot read the httpOnly cookie, so on every page load we ask
  // the backend who is logged in.
  useEffect(() => {
    api
      .me()
      .then(({ data }) => setUser(data))
      .catch((error) => {
        if (error.status !== 401) toast(error.message, 'error')
      })
      .finally(() => setChecking(false))
  }, [toast])

  useEffect(() => {
    const onExpired = () => {
      setUser(null)
      toast('Your session has ended. Please log in again', 'error')
    }
    window.addEventListener(SESSION_EXPIRED, onExpired)
    return () => window.removeEventListener(SESSION_EXPIRED, onExpired)
  }, [toast])

  const value = useMemo(
    () => ({
      user,
      checking,
      isAdmin: user?.role === 'Admin',
      login: async (body) => setUser((await api.login(body)).data),
      register: async (body) => setUser((await api.register(body)).data),
      logout: async () => {
        await api.logout()
        setUser(null)
      },
    }),
    [user, checking],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
