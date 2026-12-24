import { Navigate, useLocation } from 'react-router-dom'
import { ROUTES } from '../config/siteConfig.js'
import { useAuth } from '../context/AuthContext.jsx'

export function ProtectedRoute({ children }) {
  const { isAuthenticated, authReady } = useAuth()
  const location = useLocation()

  if (!authReady) {
    return (
      <div className="container section">
        <div className="skeleton" style={{ height: 32, width: 220, marginBottom: 16 }} />
        <div className="skeleton" style={{ height: 180, width: '100%' }} />
      </div>
    )
  }

  if (!isAuthenticated) {
    const nextPath = `${location.pathname}${location.search}`
    return <Navigate to={`${ROUTES.login}?next=${encodeURIComponent(nextPath)}`} replace />
  }

  return children
}
