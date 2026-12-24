import { ArrowRight, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ROUTES } from '../config/siteConfig.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useCart } from '../context/CartContext.jsx'
import { formatINR } from '../lib/format.js'

const ISSUE_LABELS = {
  unavailable: 'This pack is no longer available — remove it before checking out.',
  out_of_stock: 'Currently out of stock — remove it or check back later.',
  insufficient_stock: 'Requested quantity exceeds current stock. Lower the quantity to continue.',
  exceeds_limit: 'Quantity exceeds the per-order limit for this pack.',
}

export function CartPage() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const {
    cart,
    loading,
    error,
    mergeWarnings,
    clearMergeWarnings,
    updateItemQuantity,
    removeItem,
    clearBuyNowItem,
    refreshCart,
  } = useCart()
  const [itemError, setItemError] = useState('')
  const [busyPackId, setBusyPackId] = useState(null)

  const handleQtyChange = async (packId, nextQty) => {
    const qty = Math.floor(Number(nextQty))
    if (!Number.isInteger(qty) || qty < 1) return
    setBusyPackId(packId)
    setItemError('')
    try {
      await updateItemQuantity(packId, qty)
    } catch (err) {
      setItemError(err?.message || 'Could not update quantity.')
    } finally {
      setBusyPackId(null)
    }
  }

  const handleRemove = async (packId) => {
    setBusyPackId(packId)
    setItemError('')
    try {
      await removeItem(packId)
    } catch (err) {
      setItemError(err?.message || 'Could not remove item.')
    } finally {
      setBusyPackId(null)
    }
  }

  const handleProceed = () => {
    clearBuyNowItem()
    if (isAuthenticated) {
      navigate(ROUTES.checkout)
    } else {
      navigate(`${ROUTES.login}?next=${encodeURIComponent(ROUTES.checkout)}`)
    }
  }

  if (loading && !cart.items.length) {
    return (
      <div className="container section">
        <h1>Your cart</h1>
        <div className="skeleton" style={{ height: 180, width: '100%' }} />
      </div>
    )
  }

  return (
    <div className="container section">
      <h1>Your cart</h1>

      {mergeWarnings.length > 0 ? (
        <div className="alert alert-warn" role="status">
          <strong>We merged your guest cart — please review:</strong>
          <ul style={{ margin: '6px 0 6px 18px' }}>
            {mergeWarnings.map((w, idx) => (
              <li key={idx}>{w}</li>
            ))}
          </ul>
          <button type="button" className="btn btn-sm btn-ghost" onClick={clearMergeWarnings}>
            Dismiss
          </button>
        </div>
      ) : null}

      {error ? (
        <div className="alert alert-error" role="alert">
          {error}{' '}
          <button type="button" className="btn btn-sm btn-ghost" onClick={refreshCart} style={{ marginLeft: 8 }}>
            Retry
          </button>
        </div>
      ) : null}

      {itemError ? (
        <div className="alert alert-error" role="alert">
          {itemError}
        </div>
      ) : null}

      {!cart.items.length ? (
        <div className="panel" style={{ textAlign: 'center', padding: 40 }}>
          <h2>Your cart is empty</h2>
          <p style={{ color: 'var(--muted)' }}>
            Browse our family farm harvest and pick your mango boxes.
          </p>
          <Link to={ROUTES.shop} className="btn btn-primary">
            Shop mangoes
          </Link>
        </div>
      ) : (
        <div className="checkout-grid">
          <div className="panel">
            {cart.items.map((item) => {
              const isBusy = busyPackId === item.pack_id
              return (
                <div key={item.pack_id} className="cart-item-row">
                  <Link to={ROUTES.product(item.variety_slug)}>
                    {item.image_url ? (
                      <img src={item.image_url} alt={item.variety_name} className="cart-thumb" width="96" height="72" />
                    ) : (
                      <div className="cart-thumb" />
                    )}
                  </Link>

                  <div>
                    <Link
                      to={ROUTES.product(item.variety_slug)}
                      style={{ fontWeight: 700, fontSize: '1.04rem', textDecoration: 'none' }}
                    >
                      {item.variety_name}
                    </Link>
                    <div style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
                      {item.label} ({item.weight_display}) · {formatINR(item.unit_price_paise)} each
                    </div>
                    <div style={{ color: 'var(--muted)', fontSize: '0.84rem' }}>
                      Total weight: {item.line_weight_display}
                    </div>
                    {item.issue ? (
                      <div className="field-error" style={{ marginTop: 4 }}>
                        {ISSUE_LABELS[item.issue] || 'Stock issue — please review.'}
                        {item.available_stock > 0 ? ` (${item.available_stock} available)` : ''}
                      </div>
                    ) : null}
                  </div>

                  <div className="cart-item-right" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
                    <strong style={{ color: 'var(--green)', fontSize: '1.08rem' }}>
                      {formatINR(item.line_total_paise)}
                    </strong>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div className="qty-stepper" style={{ transform: 'scale(0.92)', transformOrigin: 'right' }}>
                        <button
                          type="button"
                          disabled={isBusy || item.quantity <= 1}
                          onClick={() => handleQtyChange(item.pack_id, item.quantity - 1)}
                          aria-label={`Decrease quantity for ${item.variety_name} ${item.label}`}
                        >
                          −
                        </button>
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          disabled={isBusy}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10)
                            if (val >= 1) handleQtyChange(item.pack_id, val)
                          }}
                          aria-label={`Quantity for ${item.variety_name} ${item.label}`}
                        />
                        <button
                          type="button"
                          disabled={isBusy || (item.available_stock > 0 && item.quantity >= item.available_stock)}
                          onClick={() => handleQtyChange(item.pack_id, item.quantity + 1)}
                          aria-label={`Increase quantity for ${item.variety_name} ${item.label}`}
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        disabled={isBusy}
                        onClick={() => handleRemove(item.pack_id)}
                        aria-label={`Remove ${item.variety_name} ${item.label}`}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          <aside className="panel" aria-label="Cart summary">
            <h2 style={{ fontSize: '1.35rem' }}>Order estimate</h2>
            <div className="summary-row">
              <span>Total boxes</span>
              <strong>{cart.total_boxes}</strong>
            </div>
            <div className="summary-row">
              <span>Total weight</span>
              <strong>{cart.total_weight_display}</strong>
            </div>
            <div className="summary-row">
              <span>Estimated subtotal</span>
              <strong>{formatINR(cart.subtotal_paise)}</strong>
            </div>
            <div className="summary-row">
              <span>Delivery fee</span>
              <span style={{ color: 'var(--muted)' }}>Calculated by PIN at checkout</span>
            </div>
            <div className="summary-row summary-total">
              <span>Estimated total</span>
              <span>{formatINR(cart.subtotal_paise)}+</span>
            </div>

            <div className="cod-callout">
              <strong>Cash on Delivery only</strong>
              <span style={{ fontSize: '0.88rem' }}>
                Nothing to pay now. We&rsquo;ll call to confirm your order and final amount.
              </span>
            </div>

            {cart.has_issues ? (
              <div className="alert alert-warn" style={{ fontSize: '0.88rem' }}>
                Fix the highlighted stock issues before proceeding to checkout.
              </div>
            ) : null}

            <button
              type="button"
              className="btn btn-primary btn-block"
              onClick={handleProceed}
              disabled={cart.has_issues}
            >
              {isAuthenticated ? 'Proceed to checkout' : 'Sign in to check out'}
              <ArrowRight size={18} aria-hidden="true" />
            </button>

            {!isAuthenticated ? (
              <p className="field-hint" style={{ marginTop: 10 }}>
                Your cart stays saved on this device and merges automatically once you sign in.
              </p>
            ) : null}
          </aside>
        </div>
      )}
    </div>
  )
}
