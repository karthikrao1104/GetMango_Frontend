import { PhoneCall, RefreshCw, Search } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { manageApi } from '../../api/client.js'
import { CODStatusBadge, OrderStatusBadge } from '../../components/StatusBadge.jsx'
import { formatINR } from '../../lib/format.js'

const STATUS_TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'AWAITING_CALL', label: 'Awaiting call' },
  { key: 'CONFIRMED', label: 'Confirmed' },
  { key: 'PACKED', label: 'Packed' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for delivery' },
  { key: 'DELIVERED', label: 'Delivered' },
  { key: 'DELIVERY_FAILED', label: 'Failed' },
  { key: 'CANCELLED', label: 'Cancelled' },
]

export function ManageOrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const status = (searchParams.get('status') || 'ALL').toUpperCase()
  const codStatus = (searchParams.get('cod_status') || '').toUpperCase()
  const q = searchParams.get('q') || ''

  const [orders, setOrders] = useState([])
  const [counts, setCounts] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchDraft, setSearchDraft] = useState(q)

  useEffect(() => {
    setSearchDraft(q)
  }, [q])

  const loadOrders = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await manageApi.listOrders({ status, cod_status: codStatus, q })
      setOrders(data?.results || [])
      setCounts(data?.counts || {})
    } catch (err) {
      setError(err?.message || 'Unable to load orders.')
    } finally {
      setLoading(false)
    }
  }, [status, codStatus, q])

  useEffect(() => {
    loadOrders()
  }, [loadOrders])

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    setSearchParams(next, { replace: true })
  }

  return (
    <div>
      <div className="mc-header">
        <div>
          <h1>Orders</h1>
          <p>Search orders by reference, buyer name, phone, email, city, or PIN code.</p>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={loadOrders} disabled={loading}>
          <RefreshCw size={15} aria-hidden="true" />
          Refresh
        </button>
      </div>

      <div className="mc-tabs" role="tablist" aria-label="Order status filters">
        {STATUS_TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={status === t.key}
            className={`mc-tab ${status === t.key ? 'active' : ''}`}
            onClick={() => setParam('status', t.key)}
          >
            {t.label}
            <span>{counts[t.key] ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="mc-toolbar">
        <div className="mc-search">
          <Search size={17} className="mc-search-icon" aria-hidden="true" />
          <input
            type="search"
            placeholder="Search reference, phone, name, email, or PIN…"
            value={searchDraft}
            onChange={(e) => {
              setSearchDraft(e.target.value)
              setParam('q', e.target.value)
            }}
          />
        </div>
        <select
          value={codStatus}
          onChange={(e) => setParam('cod_status', e.target.value)}
          aria-label="Filter by COD status"
          style={{
            minHeight: 44,
            padding: '8px 12px',
            borderRadius: 12,
            border: '1.5px solid var(--border)',
            background: '#fff',
            fontWeight: 600,
          }}
        >
          <option value="">All COD states</option>
          <option value="UNCOLLECTED">Pending COD</option>
          <option value="COLLECTED">Collected COD</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {error ? <div className="alert alert-error">{error}</div> : null}

      {loading ? (
        <div className="mc-order-grid">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 170, borderRadius: 16 }} />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="mc-card" style={{ textAlign: 'center', padding: 40 }}>
          <h3>No matching orders</h3>
          <p style={{ color: 'var(--muted)' }}>Try switching status tabs or clearing your search.</p>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setSearchParams({})}>
            Reset filters
          </button>
        </div>
      ) : (
        <div className="mc-order-grid">
          {orders.map((order) => (
            <article key={order.reference} className="mc-order-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div>
                  <Link to={`/manage/orders/${order.reference}`} style={{ fontWeight: 800, fontSize: '1.04rem', textDecoration: 'none' }}>
                    {order.reference}
                  </Link>
                  <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{order.created_at_display}</div>
                </div>
                <strong style={{ fontSize: '1.16rem', color: 'var(--green)' }}>
                  {formatINR(order.effective_total_paise)}
                </strong>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                <OrderStatusBadge status={order.status} label={order.status_label} />
                <CODStatusBadge status={order.cod_status} label={order.cod_status_label} />
              </div>

              <div style={{ fontSize: '0.92rem' }}>
                <strong>{order.recipient_name}</strong>
                <div style={{ color: 'var(--muted)', fontSize: '0.84rem' }}>
                  {order.city}, {order.state} — {order.pincode}
                </div>
                <div style={{ color: 'var(--muted)', fontSize: '0.84rem', marginTop: 4 }}>
                  {order.total_boxes} box{order.total_boxes === 1 ? '' : 'es'} · {order.total_weight_display} · {order.item_summary}
                </div>
              </div>

              {order.call_attempts > 0 && order.status === 'AWAITING_CALL' ? (
                <div style={{ background: '#FFF2CC', color: '#6E4200', padding: '6px 10px', borderRadius: 10, fontSize: '0.8rem', fontWeight: 600 }}>
                  {order.call_attempts} call attempt{order.call_attempts === 1 ? '' : 's'}
                  {order.next_callback_display ? ` · Callback: ${order.next_callback_display}` : ''}
                </div>
              ) : null}

              <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                <a href={`tel:${order.phone}`} className="btn btn-green btn-sm" style={{ flex: 1 }}>
                  <PhoneCall size={14} aria-hidden="true" />
                  Call {order.phone}
                </a>
                <Link to={`/manage/orders/${order.reference}`} className="btn btn-primary btn-sm" style={{ flex: 1 }}>
                  Manage
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
