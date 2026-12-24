import { ArrowLeft, CheckCircle2, PhoneCall } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ordersApi } from '../api/client.js'
import { CODStatusBadge, OrderStatusBadge } from '../components/StatusBadge.jsx'
import { ROUTES } from '../config/siteConfig.js'
import { formatINR, formatIST } from '../lib/format.js'

export function OrderConfirmationPage() {
  const { reference } = useParams()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cancelReason, setCancelReason] = useState('')
  const [showCancelBox, setShowCancelBox] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [cancelError, setCancelError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    ordersApi
      .detail(reference)
      .then((data) => {
        if (active) setOrder(data)
      })
      .catch((err) => {
        if (!active) return
        setError(
          err?.status === 404
            ? 'Order not found for your account.'
            : err?.message || 'Unable to load this order right now.'
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [reference])

  const handleCancel = async (e) => {
    e.preventDefault()
    if (!order || cancelling) return
    setCancelling(true)
    setCancelError('')
    try {
      const data = await ordersApi.cancel(order.reference, cancelReason.trim())
      setOrder(data.order)
      setShowCancelBox(false)
      setCancelReason('')
    } catch (err) {
      setCancelError(err?.message || 'Could not cancel this order.')
    } finally {
      setCancelling(false)
    }
  }

  if (loading) {
    return (
      <div className="container section" style={{ maxWidth: 880 }}>
        <div className="skeleton" style={{ height: 42, width: '50%', marginBottom: 16 }} />
        <div className="skeleton" style={{ height: 260 }} />
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="container section" style={{ maxWidth: 640 }}>
        <div className="panel" style={{ textAlign: 'center' }}>
          <h1>Order unavailable</h1>
          <p style={{ color: 'var(--muted)' }}>{error || 'Could not find this order.'}</p>
          <Link to={ROUTES.orders} className="btn btn-primary">
            View my orders
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="container section" style={{ maxWidth: 920 }}>
      <Link
        to={ROUTES.orders}
        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 16, fontWeight: 600, textDecoration: 'none' }}
      >
        <ArrowLeft size={16} aria-hidden="true" />
        View my orders
      </Link>

      <div className="panel" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--green)', fontWeight: 700, marginBottom: 6 }}>
              <CheckCircle2 size={20} aria-hidden="true" />
              {order.status === 'AWAITING_CALL'
                ? 'Order received — awaiting confirmation call'
                : `Order ${order.status_label}`}
            </div>
            <h1 style={{ fontSize: 'clamp(1.7rem, 3vw, 2.3rem)', marginBottom: 6 }}>{order.reference}</h1>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <OrderStatusBadge status={order.status} label={order.status_label} />
              <CODStatusBadge status={order.cod_status} label={order.cod_status_label} />
              <span style={{ color: 'var(--muted)', fontSize: '0.88rem' }}>
                Placed {order.created_at_display || formatIST(order.created_at)}
              </span>
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--green)' }}>
              {formatINR(order.effective_total_paise)}
            </div>
            <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
              {order.agreed_total_paise !== null ? 'Agreed Cash on Delivery total' : 'Estimated Cash on Delivery total'}
            </div>
          </div>
        </div>

        {order.status === 'AWAITING_CALL' ? (
          <div className="cod-callout" style={{ marginTop: 18 }}>
            <strong>
              <PhoneCall size={16} aria-hidden="true" style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
              Next step: we&rsquo;ll call {order.phone || 'you'} to confirm
            </strong>
            <span style={{ fontSize: '0.92rem' }}>
              Nothing to pay now. Our farm team will call to confirm your mango boxes, delivery timing, and final Cash on Delivery amount.
            </span>
          </div>
        ) : null}

        {order.agreed_total_paise !== null && order.agreed_total_paise !== order.estimated_total_paise ? (
          <div className="alert alert-info" style={{ marginTop: 14 }}>
            Original online estimate was <strong>{formatINR(order.estimated_total_paise)}</strong>. Agreed final Cash on Delivery total confirmed by phone: <strong>{formatINR(order.agreed_total_paise)}</strong>.
          </div>
        ) : null}
      </div>

      <div className="checkout-grid">
        <div>
          <div className="panel" style={{ marginBottom: 20 }}>
            <h2 style={{ fontSize: '1.25rem' }}>Items ordered</h2>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {order.items.map((item) => (
                <li
                  key={item.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '10px 0',
                    borderBottom: '1px solid var(--border)',
                  }}
                >
                  <div>
                    <strong>{item.variety_name}</strong>
                    <div style={{ color: 'var(--muted)', fontSize: '0.88rem' }}>
                      {item.pack_label} ({item.weight_display}) × {item.quantity} · {formatINR(item.unit_price_paise)} each
                    </div>
                  </div>
                  <strong>{formatINR(item.line_total_paise)}</strong>
                </li>
              ))}
            </ul>
            <div className="summary-row" style={{ marginTop: 8 }}>
              <span>Total boxes / weight</span>
              <strong>
                {order.total_boxes} box{order.total_boxes === 1 ? '' : 'es'} · {order.total_weight_display}
              </strong>
            </div>
            <div className="summary-row">
              <span>Estimated subtotal</span>
              <span>{formatINR(order.estimated_subtotal_paise)}</span>
            </div>
            <div className="summary-row">
              <span>Delivery fee</span>
              <span>{formatINR(order.delivery_fee_paise)}</span>
            </div>
            <div className="summary-row summary-total">
              <span>{order.agreed_total_paise !== null ? 'Agreed COD total' : 'Estimated COD total'}</span>
              <span>{formatINR(order.effective_total_paise)}</span>
            </div>
          </div>

          <div className="panel">
            <h2 style={{ fontSize: '1.25rem' }}>Order timeline</h2>
            <ul className="timeline">
              {order.events.map((ev) => (
                <li key={ev.id}>
                  <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                    {ev.timestamp_display || formatIST(ev.created_at)} · {ev.status_label}
                  </div>
                  <div>{ev.customer_message}</div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <aside style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="panel">
            <h2 style={{ fontSize: '1.2rem' }}>Delivery summary</h2>
            <p style={{ marginBottom: 4 }}><strong>{order.recipient_name || 'Recipient not provided'}</strong></p>
            {order.phone ? <p style={{ marginBottom: 6, color: 'var(--green)', fontWeight: 600 }}>{order.phone}</p> : null}
            <p style={{ color: 'var(--muted)', fontSize: '0.94rem', marginBottom: 6 }}>
              {order.full_address_line || 'No delivery address entered yet.'}
            </p>
            {order.delivery_note ? (
              <p style={{ fontSize: '0.88rem', background: 'var(--surface-warm)', padding: '8px 10px', borderRadius: 8, marginBottom: 0 }}>
                <strong>Note:</strong> {order.delivery_note}
              </p>
            ) : null}
          </div>

          {order.can_customer_cancel ? (
            <div className="panel">
              <h2 style={{ fontSize: '1.12rem' }}>Need to cancel?</h2>
              <p style={{ fontSize: '0.88rem', color: 'var(--muted)' }}>
                You can cancel right now while your order is still awaiting our confirmation call.
              </p>
              {cancelError ? <div className="alert alert-error">{cancelError}</div> : null}
              {!showCancelBox ? (
                <button
                  type="button"
                  className="btn btn-outline btn-sm btn-block"
                  onClick={() => setShowCancelBox(true)}
                >
                  Cancel this order
                </button>
              ) : (
                <form onSubmit={handleCancel} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div className="field">
                    <label htmlFor="cancel-reason">Optional reason</label>
                    <input
                      id="cancel-reason"
                      type="text"
                      maxLength={300}
                      placeholder="e.g., ordered wrong pack size"
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="submit" className="btn btn-danger btn-sm" disabled={cancelling}>
                      {cancelling ? 'Cancelling…' : 'Confirm cancel'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={cancelling}
                      onClick={() => setShowCancelBox(false)}
                    >
                      Keep order
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : null}

          <Link to={ROUTES.orders} className="btn btn-green btn-block">
            View my orders
          </Link>
        </aside>
      </div>
    </div>
  )
}
