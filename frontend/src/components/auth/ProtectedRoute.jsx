import { LoaderCircle } from 'lucide-react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { getToken } from '../../services/api'

function getRoleRedirectPath(role) {
  switch (role?.toUpperCase()) {
    case 'CITIZEN':
      return '/citizen'
    case 'STAFF':
      return '/staff'
    case 'ADMIN':
    case 'SUPERVISOR':
      return '/admin'
    default:
      return '/login'
  }
}

function ProtectedRoute({ allowedRoles = [], children }) {
  const { user, loading, isAuthenticated } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-primary-light/20">
        <LoaderCircle className="h-9 w-9 animate-spin text-primary" />
        <p className="text-sm font-medium text-primary-ink">
          Verifying your access...
        </p>
      </div>
    )
  }

  const hasToken = Boolean(getToken()?.trim())

  if (!hasToken || !isAuthenticated || !user || !user.role || user.isActive === false) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  const userRole = user.role?.toUpperCase()
  if (allowedRoles.length > 0 && !allowedRoles.includes(userRole)) {
    return <Navigate to={getRoleRedirectPath(userRole)} replace />
  }

  return children
}

export default ProtectedRoute
