import { ArrowLeft, Check, ShoppingBag, Zap } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { catalogApi } from '../api/client.js'
import { ROUTES } from '../config/siteConfig.js'
import { useCart } from '../context/CartContext.jsx'
import { useStore } from '../context/StoreContext.jsx'
import { formatINR, formatWeight } from '../lib/format.js'

export function ProductPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { settings } = useStore()
  const { addItem, setBuyNowItem } = useCart()

  const [variety, setVariety] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeImgIdx, setActiveImgIdx] = useState(0)
  const [selectedPackId, setSelectedPackId] = useState(null)
  const [quantity, setQuantity] = useState(1)
  const [qtyInput, setQtyInput] = useState('1')
  const [actionError, setActionError] = useState('')
  const [addedNotice, setAddedNotice] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    setAddedNotice(false)
    setActionError('')
    catalogApi
      .getVariety(slug)
      .then((data) => {
        if (!active) return
        setVariety(data)
        setActiveImgIdx(0)
        const orderable = (data.packs || []).find((p) => p.is_orderable)
        const fallback = data.packs?.[0]
        setSelectedPackId(orderable?.id || fallback?.id || null)
        setQuantity(1)
        setQtyInput('1')
      })
      .catch((err) => {
        if (!active) return
        setError(err?.status === 404 ? 'We could not find that mango variety.' : err?.message || 'Could not load variety.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [slug])

  if (loading) {
    return (
      <div className="container section">
        <div className="product-layout">
          <div className="skeleton" style={{ aspectRatio: '4 / 3', width: '100%' }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="skeleton" style={{ height: 40, width: '65%' }} />
            <div className="skeleton" style={{ height: 22, width: '90%' }} />
            <div className="skeleton" style={{ height: 110, width: '100%' }} />
          </div>
        </div>
      </div>
    )
  }

  if (error || !variety) {
    return (
      <div className="container section">
        <div className="panel" style={{ maxWidth: 560, margin: '0 auto', textAlign: 'center' }}>
          <h1>Variety not found</h1>
          <p style={{ color: 'var(--muted)' }}>{error || 'This mango variety is unavailable.'}</p>
          <Link to={ROUTES.shop} className="btn btn-primary">
            Back to Shop
          </Link>
        </div>
      </div>
    )
  }

  const gallery = variety.gallery?.length
    ? variety.gallery
    : variety.image_url
      ? [{ id: 'primary', url: variety.image_url, alt_text: variety.image_alt_text || variety.name }]
      : []
  const currentImg = gallery[activeImgIdx] || gallery[0]
  const selectedPack = (variety.packs || []).find((p) => p.id === selectedPackId) || null
  const maxAllowed = selectedPack
    ? selectedPack.max_per_order
      ? Math.min(selectedPack.available_stock, selectedPack.max_per_order)
      : selectedPack.available_stock
    : 0

  const canOrder = Boolean(settings.ordering_open && selectedPack?.is_orderable && maxAllowed >= 1)
  const clampedQty = Math.max(1, Math.min(quantity, maxAllowed || 1))
  const lineTotalPaise = selectedPack ? selectedPack.price_paise * clampedQty : 0
  const totalWeightGrams = selectedPack ? selectedPack.weight_grams * clampedQty : 0

  const updateQty = (next) => {
    const num = Math.floor(Number(next))
    if (Number.isNaN(num) || num < 1) {
      setQuantity(1)
      setQtyInput('1')
      return
    }
    const bounded = maxAllowed > 0 ? Math.min(num, maxAllowed) : num
    setQuantity(bounded)
    setQtyInput(String(bounded))
    setActionError('')
  }

  const handleQtyTextChange = (e) => {
    const raw = e.target.value
    setQtyInput(raw)
    if (raw === '') return
    const parsed = Number(raw)
    if (Number.isInteger(parsed) && parsed >= 1) {
      if (maxAllowed > 0 && parsed > maxAllowed) {
        setActionError(`Only ${maxAllowed} box${maxAllowed === 1 ? '' : 'es'} available to order for this pack.`)
        setQuantity(maxAllowed)
      } else {
        setActionError('')
        setQuantity(parsed)
      }
    }
  }

  const handleQtyBlur = () => {
    updateQty(qtyInput)
  }

  const handleAddToCart = async () => {
    if (!selectedPack || !canOrder) return
    const parsed = Math.floor(Number(qtyInput))
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > maxAllowed) {
      setActionError(`Enter a whole number between 1 and ${maxAllowed}.`)
      return
    }
    setSubmitting(true)
    setActionError('')
    try {
      await addItem(selectedPack.id, parsed)
      setAddedNotice(true)
    } catch (err) {
      setActionError(err?.message || 'Could not add this pack to your cart.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleBuyNow = () => {
    if (!selectedPack || !canOrder) return
    const parsed = Math.floor(Number(qtyInput))
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > maxAllowed) {
      setActionError(`Enter a whole number between 1 and ${maxAllowed}.`)
      return
    }
    // Preserve unrelated cart items by using an isolated Buy Now checkout payload!
    setBuyNowItem({ pack_id: selectedPack.id, quantity: parsed })
    navigate(`${ROUTES.checkout}?mode=buy-now`)
  }

  return (
    <div className="container section">
      <Link
        to={ROUTES.shop}
        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 18, fontWeight: 600, textDecoration: 'none' }}
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to all mangoes
      </Link>

      <div className="product-layout">
        <div>
          <div className="gallery-main">
            {currentImg ? (
              <img
                src={currentImg.url}
                alt={currentImg.alt_text || `${variety.name} mangoes`}
                width="960"
                height="720"
              />
            ) : (
              <div style={{ aspectRatio: '4 / 3', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)' }}>
                Photo coming soon
              </div>
            )}
          </div>
          {gallery.length > 1 ? (
            <div className="gallery-thumbs" role="group" aria-label="Product gallery">
              {gallery.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  className={`thumb-btn ${idx === activeImgIdx ? 'active' : ''}`}
                  onClick={() => setActiveImgIdx(idx)}
                  aria-label={`View image ${idx + 1}: ${img.alt_text}`}
                >
                  <img src={img.url} alt="" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="panel">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
            {variety.in_stock ? (
              <span className="badge badge-green">Available</span>
            ) : (
              <span className="badge badge-muted">Sold out</span>
            )}
            {variety.season ? <span className="badge badge-yellow">{variety.season}</span> : null}
            {variety.is_sample ? <span className="badge badge-orange">Sample listing</span> : null}
          </div>

          <h1 style={{ fontSize: 'clamp(1.9rem, 3.2vw, 2.6rem)' }}>{variety.name}</h1>
          {variety.tagline ? (
            <p style={{ color: 'var(--muted)', fontSize: '1.05rem' }}>{variety.tagline}</p>
          ) : null}

          <p>{variety.description}</p>

          {!settings.ordering_open ? (
            <div className="alert alert-info" role="status">
              Orders are currently paused.{' '}
              {settings.harvest_status_note || 'Please check back when the harvest opens.'}
            </div>
          ) : null}

          <h2 style={{ fontSize: '1.12rem', marginTop: 20, marginBottom: 4 }}>Choose pack size</h2>
          {variety.packs?.length ? (
            <div className="pack-options" role="radiogroup" aria-label="Select pack size">
              {variety.packs.map((pack) => {
                const isSelected = pack.id === selectedPackId
                return (
                  <button
                    key={pack.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    className={`pack-option ${isSelected ? 'selected' : ''}`}
                    onClick={() => {
                      setSelectedPackId(pack.id)
                      setQuantity(1)
                      setQtyInput('1')
                      setAddedNotice(false)
                      setActionError('')
                    }}
                  >
                    <strong style={{ fontSize: '1.02rem' }}>{pack.label}</strong>
                    <span style={{ color: 'var(--green)', fontWeight: 800, fontSize: '1.08rem' }}>
                      {formatINR(pack.price_paise)}
                    </span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                      {pack.weight_display} · {pack.price_per_kg_display}
                    </span>
                    <span style={{ fontSize: '0.78rem', fontWeight: 600, color: pack.available_stock > 0 ? 'var(--green)' : 'var(--danger)' }}>
                      {pack.available_stock > 0
                        ? `${pack.available_stock} box${pack.available_stock === 1 ? '' : 'es'} in stock`
                        : 'Out of stock'}
                    </span>
                    {pack.fruit_count_note ? (
                      <span style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>{pack.fruit_count_note}</span>
                    ) : null}
                  </button>
                )
              })}
            </div>
          ) : (
            <p className="alert alert-info">No pack sizes are currently active for this variety.</p>
          )}

          {selectedPack ? (
            <>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16, marginBottom: 16 }}>
                <div>
                  <label htmlFor="product-qty" style={{ display: 'block', fontSize: '0.88rem', fontWeight: 600, marginBottom: 4 }}>
                    Quantity (boxes)
                  </label>
                  <div className="qty-stepper">
                    <button
                      type="button"
                      onClick={() => updateQty(quantity - 1)}
                      disabled={quantity <= 1 || !canOrder}
                      aria-label="Decrease quantity"
                    >
                      −
                    </button>
                    <input
                      id="product-qty"
                      type="number"
                      min="1"
                      max={maxAllowed || undefined}
                      step="1"
                      inputMode="numeric"
                      value={qtyInput}
                      onChange={handleQtyTextChange}
                      onBlur={handleQtyBlur}
                      disabled={!canOrder}
                      aria-label="Number of boxes"
                    />
                    <button
                      type="button"
                      onClick={() => updateQty(quantity + 1)}
                      disabled={!canOrder || quantity >= maxAllowed}
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div style={{ fontSize: '0.94rem', color: 'var(--muted)' }}>
                  <div>
                    <strong style={{ color: 'var(--ink)' }}>Total boxes:</strong> {clampedQty} box{clampedQty === 1 ? '' : 'es'}
                  </div>
                  <div>
                    <strong style={{ color: 'var(--ink)' }}>Total weight:</strong> {formatWeight(totalWeightGrams)}
                  </div>
                  <div>
                    <strong style={{ color: 'var(--green)', fontSize: '1.15rem' }}>
                      Est. {formatINR(lineTotalPaise)}
                    </strong>{' '}
                    <span>(before delivery fee)</span>
                  </div>
                </div>
              </div>

              {selectedPack.max_per_order ? (
                <p className="field-hint" style={{ marginBottom: 12 }}>
                  Limit: up to {selectedPack.max_per_order} boxes per order for this pack size.
                </p>
              ) : null}

              {actionError ? (
                <div className="alert alert-error" role="alert">
                  {actionError}
                </div>
              ) : null}

              {addedNotice ? (
                <div className="alert alert-success" role="status">
                  <Check size={16} aria-hidden="true" style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
                  Added {quantity} × {selectedPack.label} to your cart.{' '}
                  <Link to={ROUTES.cart} style={{ fontWeight: 700 }}>
                    View cart
                  </Link>
                </div>
              ) : null}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: '1 1 180px' }}
                  onClick={handleAddToCart}
                  disabled={!canOrder || submitting}
                >
                  <ShoppingBag size={18} aria-hidden="true" />
                  {submitting ? 'Adding…' : 'Add to cart'}
                </button>
                <button
                  type="button"
                  className="btn btn-green"
                  style={{ flex: '1 1 160px' }}
                  onClick={handleBuyNow}
                  disabled={!canOrder || submitting}
                >
                  <Zap size={18} aria-hidden="true" />
                  Buy now
                </button>
              </div>
              <p className="field-hint" style={{ marginTop: 10 }}>
                Buy now checks out only this pack without changing other items in your cart. Cash on Delivery only — nothing to pay now.
              </p>
            </>
          ) : null}

          {variety.tasting_notes || variety.ripening_notes ? (
            <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--border)', display: 'grid', gap: 12 }}>
              {variety.tasting_notes ? (
                <div>
                  <h3 style={{ fontSize: '1rem', marginBottom: 4 }}>Taste notes</h3>
                  <p style={{ color: 'var(--muted)', marginBottom: 0 }}>{variety.tasting_notes}</p>
                </div>
              ) : null}
              {variety.ripening_notes ? (
                <div>
                  <h3 style={{ fontSize: '1rem', marginBottom: 4 }}>Ripening &amp; care</h3>
                  <p style={{ color: 'var(--muted)', marginBottom: 0 }}>{variety.ripening_notes}</p>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
