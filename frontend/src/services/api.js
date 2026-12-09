
import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Attach the CSRF token to state-changing requests.
api.interceptors.request.use((config) => {
  const csrfToken = sessionStorage.getItem('finverse_csrf_token')

  if (
    csrfToken &&
    ['post', 'put', 'patch', 'delete'].includes(
      config.method?.toLowerCase()
    )
  ) {
    config.headers['X-CSRFToken'] = csrfToken
  }

  return config
})

// Obtain a CSRF token and its matching cookie before protected requests.
export async function initializeCSRF() {
  const response = await api.get('/api/auth/csrf')
  const token = response.data.csrf_token

  sessionStorage.setItem('finverse_csrf_token', token)

  return token
}

export default api
