import { ArrowRight, PhoneCall, PlusCircle, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { manageApi } from '../../api/client.js'
import { OrderSessionToggle } from '../../components/OrderSessionToggle.jsx'
import { CODStatusBadge, OrderStatusBadge } from '../../components/StatusBadge.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useStore } from '../../context/StoreContext.jsx'
import { formatINR } from '../../lib/format.js'

export function ManageOverviewPage() {
  const { user } = useAuth()
  const { settings, loading: settingsLoading, error: settingsError } = useStore()
  const perms = user?.permissions || {}
  const isAdmin = Boolean(user?.is_superuser || perms.can_manage_team)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await manageApi.overview()
      setData(res)
    } catch (err) {
      setError(err?.message || 'Unable to load console overview.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (settingsLoading || settingsError) return
    setData((prev) => {
      if (!prev) return prev
      const nextNote = settings.harvest_status_note || ''
      if (prev.ordering_open === settings.ordering_open && (prev.harvest_status_note || '') === nextNote) {
        return prev
      }
      return {
        ...prev,
        ordering_open: settings.ordering_open,
        harvest_status_note: nextNote,
      }
    })
  }, [settings.ordering_open, settings.harvest_status_note, settingsLoading, settingsError])

  return (
    <div>
      <div className="mc-header">
        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 6 }}>
            {data ? (
              <span className={`badge ${data.ordering_open ? 'badge-green' : 'badge-danger'}`}>
                {data.ordering_open ? 'Orders OPEN' : 'Orders PAUSED'}
              </span>
            ) : null}
            {data?.show_sample_notice ? <span className="badge badge-yellow">Sample catalog active</span> : null}
          </div>
          <h1>{isAdmin ? 'Admin Overview' : 'Manager Overview'}</h1>
          <p>Live orders, Cash on Delivery totals, and harvest stock at a glance.</p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" className="btn btn-ghost btn-sm" onClick={load} disabled={loading}>
            <RefreshCw size={15} aria-hidden="true" />
            Refresh
          </button>
          <Link to="/manage/orders?status=AWAITING_CALL" className="btn btn-primary btn-sm">
            Orders to call ({data?.counts?.awaiting_call ?? 0})
          </Link>
          {isAdmin ? (
            <Link to="/manage/team" className="btn btn-green btn-sm">
              <PlusCircle size={15} aria-hidden="true" />
              Create manager
            </Link>
          ) : null}
        </div>
      </div>

      {error ? <div className="alert alert-error">{error}</div> : null}

      {loading && !data ? (
        <div className="mc-kpi-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 92, borderRadius: 16 }} />
          ))}
        </div>
      ) : data ? (
        <>
          <OrderSessionToggle
            orderingOpen={data.ordering_open}
            harvestStatusNote={data.harvest_status_note || ''}
            showNoteEditor
            onChange={(updated) =>
              setData((prev) =>
                prev
                  ? {
                      ...prev,
                      ordering_open: updated.ordering_open,
                      harvest_status_note: updated.harvest_status_note,
                    }
                  : prev
              )
            }
          />

          <div className="mc-kpi-grid">
            <Link to="/manage/orders?status=AWAITING_CALL" className="mc-kpi mc-kpi-yellow">
              <span className="mc-kpi-label">Awaiting call</span>
              <strong className="mc-kpi-value">{data.counts.awaiting_call}</strong>
            </Link>
            <Link to="/manage/orders?status=CONFIRMED" className="mc-kpi">
              <span className="mc-kpi-label">Confirmed</span>
              <strong className="mc-kpi-value">{data.counts.confirmed}</strong>
            </Link>
            <Link to="/manage/orders?status=PACKED" className="mc-kpi">
              <span className="mc-kpi-label">Packed</span>
              <strong className="mc-kpi-value">{data.counts.packed}</strong>
            </Link>
            <Link to="/manage/orders?status=OUT_FOR_DELIVERY" className="mc-kpi">
              <span className="mc-kpi-label">Out for delivery</span>
              <strong className="mc-kpi-value">{data.counts.out_for_delivery}</strong>
            </Link>
            <Link to="/manage/orders?status=DELIVERED" className="mc-kpi">
              <span className="mc-kpi-label">Delivered</span>
              <strong className="mc-kpi-value">{data.counts.delivered}</strong>
            </Link>
            <div className="mc-kpi mc-kpi-orange">
              <span className="mc-kpi-label">Pending COD</span>
              <strong className="mc-kpi-value">{data.pending_cod_display}</strong>
            </div>
            <div className="mc-kpi mc-kpi-green">
              <span className="mc-kpi-label">Collected COD</span>
              <strong className="mc-kpi-value">{data.collected_cod_display}</strong>
            </div>
            {data.customer_count !== null ? (
              <Link to="/manage/customers" className="mc-kpi">
                <span className="mc-kpi-label">Customers</span>
                <strong className="mc-kpi-value">{data.customer_count}</strong>
              </Link>
            ) : null}
          </div>

          <section className="mc-card">
            <div className="mc-card-head">
              <div>
                <h2>Active orders ({data.active_orders.length})</h2>
                <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.88rem' }}>
                  Oldest waiting orders appear first so no buyer is missed.
                </p>
              </div>
              <Link to="/manage/orders" className="btn btn-outline btn-sm">
                View all ({data.counts.all})
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>

            {data.active_orders.length === 0 ? (
              <div style={{ padding: 28, textAlign: 'center', color: 'var(--muted)' }}>
                No active orders right now. New Cash on Delivery orders will appear here instantly.
              </div>
            ) : (
              <div className="mc-order-grid">
                {data.active_orders.map((order) => (
                  <article key={order.reference} className="mc-order-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                      <div>
                        <Link to={`/manage/orders/${order.reference}`} style={{ fontWeight: 800, fontSize: '1.02rem', textDecoration: 'none' }}>
                          {order.reference}
                        </Link>
                        <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{order.created_at_display}</div>
                      </div>
                      <strong style={{ fontSize: '1.14rem', color: 'var(--green)' }}>
                        {formatINR(order.effective_total_paise)}
                      </strong>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      <OrderStatusBadge status={order.status} label={order.status_label} />
                      <CODStatusBadge status={order.cod_status} label={order.cod_status_label} />
                    </div>

                    <div style={{ fontSize: '0.92rem' }}>
                      <strong>{order.recipient_name}</strong> · {order.city} ({order.pincode})
                      <div style={{ color: 'var(--muted)', fontSize: '0.84rem', marginTop: 2 }}>
                        {order.total_boxes} box{order.total_boxes === 1 ? '' : 'es'} ({order.total_weight_display}) · {order.item_summary}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                      <a href={`tel:${order.phone}`} className="btn btn-green btn-sm" style={{ flex: 1 }}>
                        <PhoneCall size={14} aria-hidden="true" />
                        Call
                      </a>
                      <Link to={`/manage/orders/${order.reference}`} className="btn btn-primary btn-sm" style={{ flex: 1 }}>
                        Open &amp; update
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <div className="mc-two-col">
            {isAdmin && data.team_counts ? (
              <section className="mc-card">
                <div className="mc-card-head">
                  <h3>Team &amp; Users</h3>
                  <Link to="/manage/team" className="btn btn-ghost btn-sm">Manage</Link>
                </div>
                <div className="mc-kpi-grid" style={{ marginBottom: 0 }}>
                  <div className="mc-kpi">
                    <span className="mc-kpi-label">Admins</span>
                    <strong className="mc-kpi-value">{data.team_counts.admins}</strong>
                  </div>
                  <div className="mc-kpi">
                    <span className="mc-kpi-label">Managers</span>
                    <strong className="mc-kpi-value">{data.team_counts.managers}</strong>
                  </div>
                  <div className="mc-kpi">
                    <span className="mc-kpi-label">Customers</span>
                    <strong className="mc-kpi-value">{data.team_counts.customers}</strong>
                  </div>
                </div>
              </section>
            ) : null}

            {perms.can_manage_catalog ? (
              <section className="mc-card">
                <div className="mc-card-head">
                  <h3>Low stock packs (≤ 3)</h3>
                  <Link to="/manage/catalog" className="btn btn-ghost btn-sm">Update stock</Link>
                </div>
                {data.low_stock_packs.length === 0 ? (
                  <p style={{ color: 'var(--muted)', margin: 0, fontSize: '0.92rem' }}>
                    All active packs have plenty of stock available.
                  </p>
                ) : (
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {data.low_stock_packs.map((p) => (
                      <li
                        key={p.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '8px 12px',
                          borderRadius: 10,
                          background: 'var(--bg)',
                          border: '1px solid var(--border)',
                          fontSize: '0.9rem',
                        }}
                      >
                        <span>
                          <strong>{p.variety_name}</strong> — {p.label}
                        </span>
                        <span className="badge badge-danger">{p.available_stock} left</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  )
}
