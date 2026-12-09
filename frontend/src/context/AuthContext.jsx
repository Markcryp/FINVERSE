
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'

import api, { initializeCSRF } from '../services/api'

const AuthContext = createContext(null)

function normalizeUser(user) {
  if (!user) return null

  const emailName = user.email
    ? user.email.split('@')[0]
    : ''

  const rawName =
    user.full_name ||
    user.fullName ||
    user.name ||
    emailName ||
    user.username ||
    'User'

  const displayName = String(rawName)
    .replace(/[._-]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (letter) => letter.toUpperCase())

  return {
    ...user,
    displayName,
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState('')

  const refreshUser = useCallback(async () => {
    const response = await api.get('/api/auth/me')

    const currentUser = normalizeUser(response.data.user)

    setUser(currentUser)

    return currentUser
  }, [])

  useEffect(() => {
    let active = true

    async function initialize() {
      try {
        await initializeCSRF()

        const response = await api.get('/api/auth/me')

        if (active) {
          setUser(normalizeUser(response.data.user))
        }
      } catch (error) {
        if (active) {
          setUser(null)
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    initialize()

    return () => {
      active = false
    }
  }, [])

  const login = useCallback(async (credentials) => {
    setAuthError('')

    try {
      // Get a valid token before logging in.
      await initializeCSRF()

      const response = await api.post(
        '/api/auth/login',
        credentials
      )

      // Login clears the Flask session, so obtain a new CSRF token.
      await initializeCSRF()

      const currentUser = normalizeUser(response.data.user)

      setUser(currentUser)

      return currentUser
    } catch (error) {
      const message =
        error.response?.data?.error ||
        error.response?.data?.message ||
        'Unable to log in. Please try again.'

      setAuthError(message)
      throw new Error(message)
    }
  }, [])

  const register = useCallback(async (details) => {
    setAuthError('')

    try {
      // Get a valid token before creating the account.
      await initializeCSRF()

      const response = await api.post(
        '/api/auth/register',
        details
      )

      // Registration also creates a new Flask session.
      await initializeCSRF()

      const currentUser = normalizeUser(response.data.user)

      setUser(currentUser)

      return currentUser
    } catch (error) {
      const message =
        error.response?.data?.error ||
        error.response?.data?.message ||
        'Unable to create your account. Please try again.'

      setAuthError(message)
      throw new Error(message)
    }
  }, [])

  const logout = useCallback(async () => {
    try {
      // Ensure logout has a fresh CSRF token.
      await initializeCSRF()

      await api.post('/api/auth/logout')
    } finally {
      setUser(null)
      setAuthError('')

      sessionStorage.removeItem('finverse_csrf_token')

      // Prepare a fresh token for the next login.
      await initializeCSRF().catch(() => {})
    }
  }, [])

  const value = useMemo(() => ({
    user,
    loading,
    authError,
    login,
    register,
    logout,
    refreshUser,
  }), [
    user,
    loading,
    authError,
    login,
    register,
    logout,
    refreshUser,
  ])

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}
