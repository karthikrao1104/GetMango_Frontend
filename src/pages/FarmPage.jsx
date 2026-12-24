import { Link } from 'react-router-dom'
import { ROUTES } from '../config/siteConfig.js'
import { useStore } from '../context/StoreContext.jsx'

export function FarmPage() {
  const { settings } = useStore()

  return (
    <div className="container section">
      <div className="story-split" style={{ marginBottom: 40 }}>
        <div>
          <div className="hero-eyebrow">Our family mango farm</div>
          <h1>Growing mangoes for Indian homes</h1>
          <p style={{ color: 'var(--muted)', fontSize: '1.06rem' }}>
            {settings.farm_story ||
              'Our family has been supplying our mango harvest to factories. Get Mango is our first step toward sending mango boxes straight to households with an honest, personal Cash on Delivery order flow.'}
          </p>
          <p style={{ color: 'var(--muted)' }}>
            Because harvest availability and pack quantities change through the season, every online order starts as an estimate. We personally call you to confirm your boxes, delivery timing, and final amount before anything is packed.
          </p>
          <Link to={ROUTES.shop} className="btn btn-primary" style={{ marginTop: 8 }}>
            Explore available harvest
          </Link>
        </div>
        <div className="story-media">
          <img
            src="/images/orchard-story.jpg"
            alt="Editorial illustration of leafy mango trees and harvested crates in golden light"
            width="1280"
            height="720"
          />
          {settings.show_sample_notice ? (
            <p className="field-hint" style={{ padding: '8px 12px', margin: 0, background: 'var(--surface)' }}>
              Illustrative artwork shown during setup. Replace with real farm photos before launch.
            </p>
          ) : null}
        </div>
      </div>

      <div className="steps-list">
        <div className="step-item">
          <h3>No hidden online payments</h3>
          <p style={{ color: 'var(--muted)', marginBottom: 0 }}>
            We take Cash on Delivery only. No card numbers, UPI handles, or wallet details are ever collected on this website.
          </p>
        </div>
        <div className="step-item">
          <h3>Clear pack weights</h3>
          <p style={{ color: 'var(--muted)', marginBottom: 0 }}>
            Every pack shows its weight in kg and its price per kg so families can compare box sizes fairly. We only note exact fruit count when reliably known.
          </p>
        </div>
        <div className="step-item">
          <h3>Honest availability</h3>
          <p style={{ color: 'var(--muted)', marginBottom: 0 }}>
            Each pack size has its own allocated box count. If a variety is out of season or orders are closed, we say so plainly.
          </p>
        </div>
      </div>
    </div>
  )
}
