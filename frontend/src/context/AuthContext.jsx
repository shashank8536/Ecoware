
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

      if (!token || !token.trim()) {
        removeToken()
        if (isMounted) {
          setUser(null)
          setLoading(false)
        }
        return
      }

      try {
        const response = await authAPI.getMe()
        const fetchedUser = response?.user

        if (!fetchedUser || !fetchedUser.role || fetchedUser.isActive === false) {
          throw new Error('Invalid or inactive user session.')
        }

        if (isMounted) {
          setUser(fetchedUser)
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

    const handleStorageChange = (event) => {
      if (event.key === null || event.key === 'ecoware_token') {
        const nextToken = getToken()
        if (!nextToken || !nextToken.trim()) {
          if (isMounted) {
            setUser(null)
            setLoading(false)
          }
        } else {
          restoreSession()
        }
      }
    }

    window.addEventListener('ecoware:unauthorized', handleUnauthorized)
    window.addEventListener('storage', handleStorageChange)

    return () => {
      isMounted = false
      window.removeEventListener('ecoware:unauthorized', handleUnauthorized)
      window.removeEventListener('storage', handleStorageChange)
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
    isAuthenticated: Boolean(user && getToken()?.trim()),
    login,
    register,
    logout,
    refreshUser,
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
