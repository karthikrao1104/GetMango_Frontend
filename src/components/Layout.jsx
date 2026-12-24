import { Menu, ShoppingBag, User, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { ROUTES, STORE_NAME } from '../config/siteConfig.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useCart } from '../context/CartContext.jsx'
import { useStore } from '../context/StoreContext.jsx'
import { BrandMark } from './BrandMark.jsx'

export function Layout({ children }) {
  const { settings } = useStore()
  const { user, isAuthenticated } = useAuth()
  const { cart } = useCart()
  const [menuOpen, setMenuOpen] = useState(false)

  const closeMenu = () => setMenuOpen(false)
  const totalBoxes = cart?.total_boxes || 0

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      {settings.show_sample_notice && settings.sample_notice_text ? (
        <div className="sample-banner" role="status">
          {settings.sample_notice_text}
        </div>
      ) : null}

      <header className="site-header">
        <div className="container header-inner">
          <Link to={ROUTES.home} className="brand-link" onClick={closeMenu}>
            <BrandMark size={36} />
            <span className="brand-wordmark">{STORE_NAME}</span>
          </Link>

          <nav className="nav-desktop" aria-label="Primary navigation">
            <NavLink to={ROUTES.shop} className="nav-link">
              Shop
            </NavLink>
            <NavLink to={ROUTES.farm} className="nav-link">
              Our Farm
            </NavLink>
            <NavLink to={ROUTES.orders} className="nav-link">
              My Orders
            </NavLink>
            {user?.permissions?.can_access_console ? (
              <NavLink
                to="/manage"
                className="btn btn-primary btn-sm"
                style={{ minHeight: 36, padding: '6px 13px' }}
              >
                {user.is_superuser ? 'Admin Console' : 'Manager Console'}
              </NavLink>
            ) : null}
            <NavLink to={isAuthenticated ? ROUTES.account : ROUTES.login} className="nav-link">
              {isAuthenticated ? (user?.full_name?.split(' ')[0] || 'Account') : 'Sign in'}
            </NavLink>
          </nav>

          <div className="header-actions">
            <Link
              to={ROUTES.cart}
              className="cart-pill"
              aria-label={`Cart with ${totalBoxes} box${totalBoxes === 1 ? '' : 'es'}`}
              onClick={closeMenu}
            >
              <ShoppingBag size={18} aria-hidden="true" />
              <span>Cart</span>
              <span className="cart-count" aria-live="polite">
                {totalBoxes}
              </span>
            </Link>

            <button
              type="button"
              className="mobile-menu-btn"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-menu"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            </button>
          </div>
        </div>

        <nav
          id="mobile-nav-menu"
          className={`nav-mobile ${menuOpen ? 'open' : ''}`}
          aria-label="Mobile navigation"
        >
          <NavLink to={ROUTES.shop} className="nav-link" onClick={closeMenu}>
            Shop mangoes
          </NavLink>
          <NavLink to={ROUTES.farm} className="nav-link" onClick={closeMenu}>
            Our Farm
          </NavLink>
          <NavLink to={ROUTES.orders} className="nav-link" onClick={closeMenu}>
            My Orders
          </NavLink>
          <NavLink to={ROUTES.help} className="nav-link" onClick={closeMenu}>
            Delivery &amp; Help
          </NavLink>
          {user?.permissions?.can_access_console ? (
            <NavLink to="/manage" className="nav-link" onClick={closeMenu} style={{ fontWeight: 800, color: 'var(--green)' }}>
              {user.is_superuser ? 'Open Admin Console' : 'Open Manager Console'}
            </NavLink>
          ) : null}
          <NavLink
            to={isAuthenticated ? ROUTES.account : ROUTES.login}
            className="nav-link"
            onClick={closeMenu}
          >
            <User size={16} aria-hidden="true" style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
            {isAuthenticated ? `Account (${user?.full_name || user?.email})` : 'Sign in / Create account'}
          </NavLink>
        </nav>
      </header>

      <main id="main-content" tabIndex={-1}>
        {children}
      </main>

      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <BrandMark size={32} inverted />
                <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 700, color: '#FFF9ED' }}>
                  {STORE_NAME}
                </span>
              </div>
              <p style={{ color: 'rgba(255,249,237,0.86)', maxWidth: '40ch', fontSize: '0.94rem' }}>
                Mangoes from our family farm in India. Cash on Delivery only — nothing is paid online, and we call to confirm every order.
              </p>
              {settings.business_details ? (
                <p style={{ color: 'rgba(255,249,237,0.78)', fontSize: '0.88rem', whiteSpace: 'pre-line' }}>
                  {settings.business_details}
                </p>
              ) : null}
            </div>

            <div>
              <h3 style={{ color: '#FFF9ED', fontSize: '1.02rem', marginBottom: 10 }}>Store</h3>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 7, fontSize: '0.93rem' }}>
                <li><Link to={ROUTES.shop}>Shop mangoes</Link></li>
                <li><Link to={ROUTES.farm}>Our Farm</Link></li>
                <li><Link to={ROUTES.orders}>My Orders</Link></li>
                <li><Link to={ROUTES.help}>Delivery, cancellation &amp; privacy</Link></li>
              </ul>
            </div>

            <div>
              <h3 style={{ color: '#FFF9ED', fontSize: '1.02rem', marginBottom: 10 }}>Contact</h3>
              {settings.has_contact_details ? (
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 7, fontSize: '0.93rem' }}>
                  {settings.support_phone ? (
                    <li>
                      <a href={`tel:${settings.support_phone.replace(/\s+/g, '')}`}>
                        {settings.support_phone}
                      </a>
                    </li>
                  ) : null}
                  {settings.support_email ? (
                    <li>
                      <a href={`mailto:${settings.support_email}`}>{settings.support_email}</a>
                    </li>
                  ) : null}
                  {settings.instagram_url ? (
                    <li>
                      <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer">
                        {settings.instagram_display_name || STORE_NAME} on Instagram
                      </a>
                    </li>
                  ) : null}
                </ul>
              ) : (
                <p style={{ color: 'rgba(255,249,237,0.76)', fontSize: '0.88rem' }}>
                  Support phone, email, and Instagram links will appear here once configured by the farm owner.
                </p>
              )}
            </div>
          </div>

          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} {STORE_NAME}. All rights reserved.</span>
            <span>All prices in INR · Dates shown in IST</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
