import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ordersApi } from '../api/client.js'
import { CODStatusBadge, OrderStatusBadge } from '../components/StatusBadge.jsx'
import { ROUTES } from '../config/siteConfig.js'
import { formatINR, formatIST } from '../lib/format.js'

export function OrdersPage() {
  const [orders, setOrders] = useState([])
  const [page, setPage] = useState(1)
  const [count, setCount] = useState(0)
  const [hasNext, setHasNext] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    ordersApi
      .list(page)
      .then((data) => {
        if (!active) return
        setOrders(data?.results || [])
        setCount(data?.count ?? 0)
        setHasNext(Boolean(data?.next))
      })
      .catch((err) => {
        if (!active) return
        setError(err?.message || 'Unable to load your orders right now.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [page])

  return (
    <div className="container section" style={{ maxWidth: 880 }}>
      <div className="section-head">
        <div>
          <h1>My Orders</h1>
          <p className="section-sub">Newest orders appear first. Tap an order to view its timeline or cancel while awaiting our call.</p>
        </div>
        <Link to={ROUTES.shop} className="btn btn-outline btn-sm">
          Order more mangoes
        </Link>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="skeleton" style={{ height: 96 }} />
          <div className="skeleton" style={{ height: 96 }} />
        </div>
      ) : error ? (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      ) : orders.length === 0 ? (
        <div className="panel" style={{ textAlign: 'center', padding: 40 }}>
          <h2>No orders yet</h2>
          <p style={{ color: 'var(--muted)' }}>
            When you place a Cash on Delivery order, it will appear here right away.
          </p>
          <Link to={ROUTES.shop} className="btn btn-primary">
            Shop mangoes
          </Link>
        </div>
      ) : (
        <>
          {orders.map((order) => (
            <Link key={order.reference} to={ROUTES.orderDetail(order.reference)} className="order-card">
              <div>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <strong style={{ fontSize: '1.08rem', color: 'var(--green)' }}>{order.reference}</strong>
                  <OrderStatusBadge status={order.status} label={order.status_label} />
                  <CODStatusBadge status={order.cod_status} label={order.cod_status_label} />
                </div>
                <div style={{ fontSize: '0.88rem', color: 'var(--muted)' }}>
                  {order.created_at_display || formatIST(order.created_at)} · {order.city} - {order.pincode}
                </div>
                <div style={{ fontSize: '0.9rem', marginTop: 4 }}>
                  {order.total_boxes} box{order.total_boxes === 1 ? '' : 'es'} ({order.total_weight_display}) · {order.item_summary}
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--green)' }}>
                  {formatINR(order.effective_total_paise)}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                  {order.agreed_total_paise !== null ? 'Agreed COD total' : 'Estimated COD total'}
                </div>
              </div>
            </Link>
          ))}

          {count > 10 ? (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 18 }}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <span style={{ fontSize: '0.88rem', color: 'var(--muted)' }}>Page {page}</span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={!hasNext}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          ) : null}
        </>
      )}
    </div>
  )
}
