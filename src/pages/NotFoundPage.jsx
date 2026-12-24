import { Link } from 'react-router-dom'
import { ROUTES } from '../config/siteConfig.js'

export function NotFoundPage() {
  return (
    <div className="container section" style={{ textAlign: 'center', padding: '72px 20px' }}>
      <div className="hero-eyebrow" style={{ justifyContent: 'center' }}>404</div>
      <h1>We couldn&rsquo;t find that page</h1>
      <p style={{ color: 'var(--muted)', maxWidth: '46ch', margin: '0 auto 24px' }}>
        The link may be outdated or mistyped. Head back to the orchard storefront to browse available mangoes.
      </p>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
        <Link to={ROUTES.home} className="btn btn-primary">
          Go home
        </Link>
        <Link to={ROUTES.shop} className="btn btn-outline">
          Shop mangoes
        </Link>
      </div>
    </div>
  )
}
