import axios from 'axios'

export const SESSION_EXPIRED = 'incidenthub:session-expired'

// Normally the API shares the page's own address: Vite passes /api on during
// development, and Vercel does in production. Set VITE_API_URL only to call a
// backend on another domain directly.
const apiOrigin = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')

const client = axios.create({
  baseURL: `${apiOrigin}/api`,
  withCredentials: true,
  // Free hosting can take about a minute to wake up.
  timeout: 90000,
})

// Every API call returns { message, data } on success, and throws an Error
// with a readable message on failure, so pages never deal with Axios details.
client.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status
    const isAuthCall = error.config?.url?.startsWith('/auth/')
    if (status === 401 && !isAuthCall) window.dispatchEvent(new Event(SESSION_EXPIRED))

    const message =
      error.response?.data?.message ?? 'Could not reach the server. Check that it is running.'
    return Promise.reject(Object.assign(new Error(message), { status }))
  },
)

export const api = {
  me: () => client.get('/auth/me'),
  login: (body) => client.post('/auth/login', body),
  register: (body) => client.post('/auth/register', body),
  logout: () => client.post('/auth/logout'),

  dashboard: () => client.get('/dashboard'),
  engineers: () => client.get('/users', { params: { role: 'Engineer' } }),

  services: () => client.get('/services'),
  service: (id) => client.get(`/services/${id}`),
  createService: (body) => client.post('/services', body),
  updateService: (id, body) => client.patch(`/services/${id}`, body),
  resolvedIncidents: (serviceId) => client.get(`/services/${serviceId}/resolved-incidents`),

  incidents: (params) => client.get('/incidents', { params }),
  incident: (id) => client.get(`/incidents/${id}`),
  createIncident: (body) => client.post('/incidents', body),
  editIncident: (id, body) => client.patch(`/incidents/${id}`, body),
  assignIncident: (id, assignedTo) => client.patch(`/incidents/${id}/assign`, { assignedTo }),
  changeStatus: (id, body) => client.patch(`/incidents/${id}/status`, body),
  updates: (id) => client.get(`/incidents/${id}/updates`),
  addNote: (id, message) => client.post(`/incidents/${id}/updates`, { message }),
}
