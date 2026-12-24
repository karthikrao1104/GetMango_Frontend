import { RotateCcw, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { catalogApi } from '../api/client.js'
import { VarietyGridSkeleton } from '../components/Skeletons.jsx'
import { ROUTES } from '../config/siteConfig.js'
import { useStore } from '../context/StoreContext.jsx'
import { formatINR, formatWeight } from '../lib/format.js'

export function ShopPage() {
  const { settings, ordersPaused } = useStore()
  const [searchParams, setSearchParams] = useSearchParams()
  const [varieties, setVarieties] = useState([])
  const [weights, setWeights] = useState([])
  const [count, setCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const q = searchParams.get('q') || ''
  const available = searchParams.get('available') || ''
  const packWeight = searchParams.get('pack_weight') || ''
  const sort = searchParams.get('sort') || 'featured'

  const [searchDraft, setSearchDraft] = useState(q)

  useEffect(() => {
    setSearchDraft(q)
  }, [q])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    catalogApi
      .listVarieties({ q, available, pack_weight: packWeight, sort, page_size: 24 })
      .then((data) => {
        if (!active) return
        setVarieties(data?.results || [])
        setCount(data?.count ?? (data?.results?.length || 0))
        setWeights(data?.available_pack_weights || [])
      })
      .catch((err) => {
        if (!active) return
        setError(err?.message || 'Unable to load mango varieties right now.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [q, available, packWeight, sort])

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    setSearchParams(next, { replace: true })
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    updateFilter('q', searchDraft.trim())
  }

  const resetFilters = () => {
    setSearchDraft('')
    setSearchParams({}, { replace: true })
  }

  const hasActiveFilters = Boolean(q || available || packWeight || sort !== 'featured')

  return (
    <div className="container section">
      <div className="section-head">
        <div>
          <h1>Shop mangoes</h1>
          <p className="section-sub">
            Compare pack sizes and estimated prices. All orders are Cash on Delivery with phone confirmation.
          </p>
        </div>
        {!loading && !error ? (
          <span style={{ color: 'var(--muted)', fontSize: '0.92rem', fontWeight: 600 }}>
            {count} variet{count === 1 ? 'y' : 'ies'}
          </span>
        ) : null}
      </div>

      {ordersPaused ? (
        <div className="alert alert-info" role="status">
          <strong>Ordering is currently paused.</strong>{' '}
          {settings.harvest_status_note || 'You can browse our varieties now and check back when orders reopen.'}
        </div>
      ) : null}

      <form className="filter-bar" onSubmit={handleSearchSubmit} role="search" aria-label="Filter mango varieties">
        <div className="field">
          <label htmlFor="shop-search">Search varieties</label>
          <div style={{ position: 'relative' }}>
            <input
              id="shop-search"
              type="search"
              placeholder="e.g., Banganapalli, tangy, 5 kg"
              value={searchDraft}
              onChange={(e) => {
                setSearchDraft(e.target.value)
                updateFilter('q', e.target.value)
              }}
              style={{ paddingLeft: 38 }}
            />
            <Search
              size={17}
              aria-hidden="true"
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="shop-availability">Availability</label>
          <select
            id="shop-availability"
            value={available}
            onChange={(e) => updateFilter('available', e.target.value)}
          >
            <option value="">All varieties</option>
            <option value="in_stock">In stock only</option>
            <option value="out_of_stock">Sold out / paused</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="shop-pack-weight">Pack weight</label>
          <select
            id="shop-pack-weight"
            value={packWeight}
            onChange={(e) => updateFilter('pack_weight', e.target.value)}
          >
            <option value="">All pack sizes</option>
            {weights.map((w) => (
              <option key={w} value={String(w)}>
                {formatWeight(w)} box
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="shop-sort">Sort by</label>
          <select
            id="shop-sort"
            value={sort}
            onChange={(e) => updateFilter('sort', e.target.value)}
          >
            <option value="featured">Featured</option>
            <option value="price_asc">Lowest price per box</option>
            <option value="price_desc">Highest price per box</option>
            <option value="price_per_kg_asc">Lowest price per kg</option>
            <option value="price_per_kg_desc">Highest price per kg</option>
            <option value="name">Name (A–Z)</option>
          </select>
        </div>

        <button
          type="button"
          className="btn btn-ghost"
          onClick={resetFilters}
          disabled={!hasActiveFilters}
          style={{ minHeight: 46 }}
        >
          <RotateCcw size={16} aria-hidden="true" />
          Reset
        </button>
      </form>

      {loading ? (
        <VarietyGridSkeleton count={3} />
      ) : error ? (
        <div className="panel" role="alert">
          <p>{error}</p>
          <button type="button" className="btn btn-green btn-sm" onClick={() => setSearchParams(new URLSearchParams(searchParams))}>
            Retry
          </button>
        </div>
      ) : varieties.length === 0 ? (
        <div className="panel" style={{ textAlign: 'center', padding: 40 }}>
          <h2>No matching varieties found</h2>
          <p style={{ color: 'var(--muted)' }}>
            Try clearing your search or choosing a different pack weight or availability filter.
          </p>
          <button type="button" className="btn btn-primary" onClick={resetFilters}>
            Reset filters
          </button>
        </div>
      ) : (
        <div className="variety-grid">
          {varieties.map((v) => {
            const firstPack = v.packs?.[0]
            return (
              <Link key={v.id} to={ROUTES.product(v.slug)} className="variety-card">
                <div className="variety-media">
                  {v.image_url ? (
                    <img
                      src={v.image_url}
                      alt={v.image_alt_text || `${v.name} mangoes`}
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
                    {v.in_stock ? (
                      <span className="badge badge-green">{v.total_available_packs} box{v.total_available_packs === 1 ? '' : 'es'} left</span>
                    ) : (
                      <span className="badge badge-muted">Sold out</span>
                    )}
                    {v.is_sample ? <span className="badge badge-orange">Sample</span> : null}
                  </div>
                </div>
                <div className="variety-body">
                  <h3>{v.name}</h3>
                  {v.tagline ? <p className="variety-tagline">{v.tagline}</p> : null}
                  {v.packs?.length ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 4 }}>
                      {v.packs.map((p) => (
                        <span key={p.id} className="badge badge-muted">
                          {p.weight_display}: {formatINR(p.price_paise)}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  <div className="variety-meta">
                    <div>
                      {v.min_price_paise !== null ? (
                        <>
                          <span className="price-strong">
                            From {formatINR(v.min_price_paise)}
                          </span>
                          <div className="price-unit">
                            {sort.includes('price_per_kg')
                              ? `from ${formatINR(v.min_price_per_kg_paise)}/kg`
                              : firstPack
                                ? `lowest box · ${formatINR(v.min_price_per_kg_paise)}/kg min`
                                : 'estimated price'}
                          </div>
                        </>
                      ) : (
                        <span className="price-unit">No active packs</span>
                      )}
                    </div>
                    <span style={{ fontWeight: 700, color: 'var(--green)', fontSize: '0.9rem' }}>
                      Select →
                    </span>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
