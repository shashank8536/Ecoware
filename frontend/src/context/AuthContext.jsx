
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react'

import {
  authAPI,
  getToken,
  saveToken,
  removeToken,
} from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // Restore the authenticated session after page refresh
  useEffect(() => {
    let isMounted = true

    const restoreSession = async () => {
      const token = getToken()

      if (!token) {
        if (isMounted) setLoading(false)
        return
      }

      try {
        const response = await authAPI.getMe()

        if (isMounted) {
          setUser(response.user)
        }
      } catch (error) {
        console.error('Session restoration failed:', error.message)
        removeToken()

        if (isMounted) {
          setUser(null)
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    restoreSession()

    const handleUnauthorized = () => {
      removeToken()
      if (isMounted) {
        setUser(null)
        setLoading(false)
      }
    }

    window.addEventListener('ecoware:unauthorized', handleUnauthorized)

    return () => {
      isMounted = false
      window.removeEventListener('ecoware:unauthorized', handleUnauthorized)
    }
  }, [])

  // Login user
  const login = async (credentials) => {
    const response = await authAPI.login(credentials)

    saveToken(response.token)
    setUser(response.user)

    return response
  }

  // Register Citizen
  const register = async (userData) => {
    const response = await authAPI.register(userData)

    saveToken(response.token)
    setUser(response.user)

    return response
  }

  // Refresh authenticated user profile from backend
  const refreshUser = async () => {
    const response = await authAPI.getMe()
    if (response.user) {
      setUser(response.user)
    }
    return response.user
  }

  // Logout user
  const logout = () => {
    removeToken()
    setUser(null)
  }

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user),
    login,
    register,
    logout,
    refreshUser,
    setUser,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

// Custom hook to access authentication
export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}

export default AuthContext
