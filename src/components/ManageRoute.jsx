import { Link, Navigate, useLocation } from 'react-router-dom'
import { ROUTES } from '../config/siteConfig.js'
import { useAuth } from '../context/AuthContext.jsx'

export function ManageRoute({ children, requireAdmin = false, requirePerm = '' }) {
  const { user, isAuthenticated, authReady } = useAuth()
  const location = useLocation()

  if (!authReady) {
    return (
      <div style={{ minHeight: '100svh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F6F1E6' }}>
        <div className="skeleton" style={{ width: 280, height: 42 }} />
      </div>
    )
  }

  if (!isAuthenticated) {
    const nextPath = `${location.pathname}${location.search}`
    return <Navigate to={`${ROUTES.login}?next=${encodeURIComponent(nextPath)}`} replace />
  }

  const perms = user?.permissions || {}
  const canAccess = Boolean(perms.can_access_console)
  const adminOk = !requireAdmin || Boolean(user?.is_superuser || perms.can_manage_team)
  const permOk = !requirePerm || Boolean(perms[requirePerm])

  if (!canAccess || !adminOk || !permOk) {
    return (
      <div style={{ minHeight: '100svh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F6F1E6', padding: 20 }}>
        <div className="panel" style={{ maxWidth: 460, textAlign: 'center' }}>
          <h1>Access restricted</h1>
          <p style={{ color: 'var(--muted)' }}>
            {canAccess
              ? 'Your manager account does not have permission to view this section. Ask the Admin to enable access.'
              : 'This console is reserved for Get Mango managers and admins.'}
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            {canAccess ? (
              <Link to="/manage" className="btn btn-primary btn-sm">
                Back to Console
              </Link>
            ) : (
              <Link to={ROUTES.home} className="btn btn-primary btn-sm">
                Go to storefront
              </Link>
            )}
          </div>
        </div>
      </div>
    )
  }

  return children
}
