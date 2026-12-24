import { ArrowRight, CheckCircle2, PhoneCall, Truck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { catalogApi } from '../api/client.js'
import { MangoBucketIntro } from '../components/MangoBucketIntro.jsx'
import { VarietyGridSkeleton } from '../components/Skeletons.jsx'
import { ROUTES } from '../config/siteConfig.js'
import { useStore } from '../context/StoreContext.jsx'
import { formatINR } from '../lib/format.js'

export function HomePage() {
  const { settings, error: settingsError, ordersPaused, refreshSettings } = useStore()
  const [varieties, setVarieties] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)

  const fetchHarvest = () => {
    setLoading(true)
    setLoadError(null)
    catalogApi
      .listVarieties({ page_size: 6 })
      .then((data) => {
        setVarieties(data?.results || [])
      })
      .catch((err) => {
        setLoadError(err?.message || 'Could not load the current harvest right now.')
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchHarvest()
  }, [])

  const availableVarieties = varieties.filter((v) => v.in_stock)

  return (
    <>
      <MangoBucketIntro />

      <section className="hero-section">
        <div className="container hero-grid">
          <div>
            <div className="hero-eyebrow">Direct from our Indian orchard</div>
            <h1>{settings.hero_headline || 'Mangoes from our family farm'}</h1>
            <p className="hero-lead">
              {settings.farm_tagline ||
                'Until now our harvest went to factories. Order mango boxes directly for your household, review your estimated total, and we will call to confirm before dispatch.'}
            </p>

            <div className="hero-cta-row">
              <Link to={ROUTES.shop} className="btn btn-primary">
                Shop mangoes
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link to={ROUTES.farm} className="btn btn-outline">
                Our family story
              </Link>
            </div>

            <div className="hero-trust-strip">
              <span className="hero-trust-item">
                <CheckCircle2 size={17} aria-hidden="true" />
                Cash on Delivery only
              </span>
              <span className="hero-trust-item">
                <PhoneCall size={17} aria-hidden="true" />
                We call to confirm
              </span>
              <span className="hero-trust-item">
                <Truck size={17} aria-hidden="true" />
                Nothing to pay now
              </span>
            </div>
          </div>

          <div className="hero-media">
            <img
              src="/images/hero-bucket.jpg"
              alt="Illustration of ripe golden mangoes overflowing from a wooden orchard bucket with deep green leaves"
              width="1152"
              height="864"
              fetchPriority="high"
            />
            {settings.show_sample_notice ? (
              <span className="hero-media-caption">Sample orchard illustration</span>
            ) : null}
          </div>
        </div>
      </section>

      {settingsError ? (
        <div className="container">
          <div className="alert alert-warn" role="alert">
            {settingsError}{' '}
            <button type="button" className="btn btn-sm btn-ghost" onClick={refreshSettings} style={{ marginLeft: 8 }}>
              Retry
            </button>
          </div>
        </div>
      ) : null}

      <section className="section section-warm" aria-labelledby="harvest-heading">
        <div className="container">
          <div className="section-head">
            <div>
              <h2 id="harvest-heading">Available harvest</h2>
              <p className="section-sub">
                Choose a variety to see pack sizes, estimated prices, and available boxes. Final amount is confirmed on our phone call.
              </p>
            </div>
            <Link to={ROUTES.shop} className="btn btn-outline btn-sm">
              Browse all varieties
            </Link>
          </div>

          {ordersPaused && !loading && !loadError ? (
            <div className="alert alert-info" role="status">
              <strong>Orders are currently paused.</strong>{' '}
              {settings.harvest_status_note ||
                'Our harvest is not open for online orders right now. You can still browse varieties and check back soon.'}
            </div>
          ) : null}

          {loading ? (
            <VarietyGridSkeleton count={3} />
          ) : loadError ? (
            <div className="panel" role="alert">
              <p style={{ marginBottom: 12 }}>{loadError}</p>
              <button type="button" className="btn btn-green btn-sm" onClick={fetchHarvest}>
                Try again
              </button>
            </div>
          ) : varieties.length === 0 ? (
            <div className="panel">
              <h3>Harvest not listed yet</h3>
              <p style={{ color: 'var(--muted)', marginBottom: 0 }}>
                No mango packs are available right now. Check back when the next harvest is ready.
              </p>
            </div>
          ) : (
            <>
              {availableVarieties.length === 0 ? (
                <div className="alert alert-info" role="status">
                  All listed varieties are currently sold out for this batch.
                </div>
              ) : null}
              <div className="variety-grid">
                {varieties.map((variety) => (
                  <Link
                    key={variety.id}
                    to={ROUTES.product(variety.slug)}
                    className="variety-card"
                  >
                    <div className="variety-media">
                      {variety.image_url ? (
                        <img
                          src={variety.image_url}
                          alt={variety.image_alt_text || `${variety.name} mangoes`}
                          width="960"
                          height="720"
                          loading="lazy"
                        />
                      ) : (
                        <div style={{ aspectRatio: '4 / 3', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)' }}>
                          Photo coming soon
                        </div>
                      )}
                      <div className="variety-badge-row">
                        {variety.in_stock ? (
                          <span className="badge badge-green">In stock</span>
                        ) : (
                          <span className="badge badge-muted">Sold out</span>
                        )}
                        {variety.is_sample ? <span className="badge badge-orange">Sample</span> : null}
                      </div>
                    </div>
                    <div className="variety-body">
                      <h3>{variety.name}</h3>
                      {variety.tagline ? <p className="variety-tagline">{variety.tagline}</p> : null}
                      <div className="variety-meta">
                        <div>
                          {variety.min_price_paise !== null ? (
                            <>
                              <span className="price-strong">From {formatINR(variety.min_price_paise)}</span>
                              {variety.min_price_per_kg_paise !== null ? (
                                <div className="price-unit">
                                  est. from {formatINR(variety.min_price_per_kg_paise)}/kg
                                </div>
                              ) : null}
                            </>
                          ) : (
                            <span className="price-unit">Pack pricing unavailable</span>
                          )}
                        </div>
                        <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--green)' }}>
                          View packs →
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      <section className="section" aria-labelledby="how-heading">
        <div className="container">
          <div className="section-head">
            <div>
              <h2 id="how-heading">How ordering works</h2>
              <p className="section-sub">A simple, honest Cash on Delivery flow — no card or UPI required.</p>
            </div>
          </div>
          <ol className="steps-list">
            <li className="step-item">
              <span className="step-num" aria-hidden="true">1</span>
              <h3>Pick your packs</h3>
              <p style={{ color: 'var(--muted)', marginBottom: 0 }}>
                Choose mango varieties and box weights. You can browse freely as a guest and sign in when checking out.
              </p>
            </li>
            <li className="step-item">
              <span className="step-num" aria-hidden="true">2</span>
              <h3>Submit your COD request</h3>
              <p style={{ color: 'var(--muted)', marginBottom: 0 }}>
                Enter your Indian mobile number and delivery address, review the estimated total and delivery fee, and place your order. Nothing to pay now.
              </p>
            </li>
            <li className="step-item">
              <span className="step-num" aria-hidden="true">3</span>
              <h3>We call to confirm &amp; deliver</h3>
              <p style={{ color: 'var(--muted)', marginBottom: 0 }}>
                Our farm team calls to confirm harvest availability, timing, and the final Cash on Delivery amount before packing your boxes.
              </p>
            </li>
          </ol>
        </div>
      </section>

      <section className="section section-warm" aria-labelledby="story-heading">
        <div className="container story-split">
          <div className="story-media">
            <img
              src="/images/orchard-story.jpg"
              alt="Editorial illustration of a sunlit mango orchard with leafy trees and woven baskets of harvested mangoes"
              width="1280"
              height="720"
              loading="lazy"
            />
          </div>
          <div>
            <h2 id="story-heading">From factory crates to your kitchen table</h2>
            <p style={{ color: 'var(--muted)' }}>
              {settings.farm_story ||
                'Our family mango farm in India has traditionally supplied its harvest to factories. We built Get Mango so households can order directly from the farm with clear estimated pricing and personal phone confirmation.'}
            </p>
            <Link to={ROUTES.farm} className="btn btn-outline">
              Read more about our farm
            </Link>
          </div>
        </div>
      </section>

      {settings.faqs && settings.faqs.length > 0 ? (
        <section className="section" aria-labelledby="faq-heading">
          <div className="container">
            <h2 id="faq-heading" style={{ marginBottom: 20 }}>Common questions</h2>
            <div className="faq-list">
              {settings.faqs.map((faq) => (
                <details key={faq.id} className="faq-item">
                  <summary>{faq.question}</summary>
                  <div className="faq-answer">{faq.answer}</div>
                </details>
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  )
}
