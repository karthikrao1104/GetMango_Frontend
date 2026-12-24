import {
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingBag,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { manageApi } from '../api/client.js'
import { ROUTES, STORE_NAME } from '../config/siteConfig.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useStore } from '../context/StoreContext.jsx'
import { BrandMark } from './BrandMark.jsx'
import { OrderSessionToggle } from './OrderSessionToggle.jsx'

export function ManageLayout({ children }) {
  const { user, logout } = useAuth()
  const { settings } = useStore()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [awaitingCount, setAwaitingCount] = useState(0)
  const [orderingOpen, setOrderingOpen] = useState(Boolean(settings.ordering_open))

  const perms = user?.permissions || {}
  const isAdmin = Boolean(user?.is_superuser || perms.can_manage_team)

  useEffect(() => {
    setOrderingOpen(Boolean(settings.ordering_open))
  }, [settings.ordering_open])

  useEffect(() => {
    let active = true
    manageApi
      .overview()
      .then((d) => {
        if (!active) return
        setAwaitingCount(d?.counts?.awaiting_call || 0)
        if (typeof d?.ordering_open === 'boolean') {
          setOrderingOpen(d.ordering_open)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const close = () => setSidebarOpen(false)

  const handleLogout = async () => {
    await logout()
    navigate(ROUTES.login, { replace: true })
  }

  return (
    <div className="mc-shell">
      <div className={`mc-backdrop ${sidebarOpen ? 'open' : ''}`} onClick={close} aria-hidden="true" />

      <aside className={`mc-sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Console navigation">
        <Link to="/manage" className="mc-brand" onClick={close}>
          <BrandMark size={38} inverted />
          <div>
            <div className="mc-brand-title">{STORE_NAME}</div>
            <span className="mc-role-chip">{isAdmin ? 'Super Admin' : 'Manager'}</span>
          </div>
        </Link>

        <OrderSessionToggle
          variant="sidebar"
          orderingOpen={orderingOpen}
          onChange={(u) => setOrderingOpen(Boolean(u.ordering_open))}
        />

        <nav className="mc-nav">
          <NavLink to="/manage" end className="mc-nav-link" onClick={close}>
            <span className="mc-nav-link-inner">
              <LayoutDashboard size={18} aria-hidden="true" />
              Overview
            </span>
          </NavLink>

          <NavLink to="/manage/orders" className="mc-nav-link" onClick={close}>
            <span className="mc-nav-link-inner">
              <ShoppingBag size={18} aria-hidden="true" />
              Orders
            </span>
            {awaitingCount > 0 ? <span className="mc-nav-badge">{awaitingCount}</span> : null}
          </NavLink>

          {perms.can_view_customers ? (
            <NavLink to="/manage/customers" className="mc-nav-link" onClick={close}>
              <span className="mc-nav-link-inner">
                <Users size={18} aria-hidden="true" />
                Customers
              </span>
            </NavLink>
          ) : null}

          {perms.can_manage_catalog ? (
            <NavLink to="/manage/catalog" className="mc-nav-link" onClick={close}>
              <span className="mc-nav-link-inner">
                <Package size={18} aria-hidden="true" />
                Catalog &amp; Stock
              </span>
            </NavLink>
          ) : null}

          {isAdmin ? (
            <>
              <NavLink to="/manage/settings" className="mc-nav-link" onClick={close}>
                <span className="mc-nav-link-inner">
                  <Settings size={18} aria-hidden="true" />
                  Store Settings
                </span>
              </NavLink>
              <NavLink to="/manage/team" className="mc-nav-link" onClick={close}>
                <span className="mc-nav-link-inner">
                  <ShieldCheck size={18} aria-hidden="true" />
                  Managers &amp; Users
                </span>
              </NavLink>
            </>
          ) : null}
        </nav>

        <div className="mc-sidebar-foot">
          <div className="mc-user-box">
            <div className="mc-user-name">{user?.full_name || 'Staff'}</div>
            <div className="mc-user-email">{user?.email}</div>
          </div>
          <Link to={ROUTES.home} className="mc-foot-btn" onClick={close}>
            <ExternalLink size={16} aria-hidden="true" />
            View storefront
          </Link>
          <button type="button" className="mc-foot-btn" onClick={handleLogout}>
            <LogOut size={16} aria-hidden="true" />
            Sign out
          </button>
        </div>
      </aside>

      <div className="mc-main">
        <div className="mc-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <BrandMark size={30} inverted />
            <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>
              {STORE_NAME} · {isAdmin ? 'Admin' : 'Manager'}
            </strong>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen((p) => !p)}
            aria-label={sidebarOpen ? 'Close menu' : 'Open menu'}
            style={{
              background: 'rgba(255,249,237,0.14)',
              border: 0,
              color: '#FFF9ED',
              width: 40,
              height: 40,
              borderRadius: 10,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        <main className="mc-content">{children}</main>
      </div>
    </div>
  )
}
