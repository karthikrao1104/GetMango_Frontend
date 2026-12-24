import { ArrowLeft, PhoneCall } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { manageApi } from '../../api/client.js'
import { CODStatusBadge, OrderStatusBadge } from '../../components/StatusBadge.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { formatINR } from '../../lib/format.js'

export function ManageOrderDetailPage() {
  const { reference } = useParams()
  const { user } = useAuth()
  const perms = user?.permissions || {}

  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [actionSuccess, setActionSuccess] = useState('')
  const [busy, setBusy] = useState(false)

  // Action form fields
  const [agreedInr, setAgreedInr] = useState('')
  const [priceReason, setPriceReason] = useState('')
  const [buyerAgreed, setBuyerAgreed] = useState(false)
  const [callbackAt, setCallbackAt] = useState('')
  const [noAnswerNote, setNoAnswerNote] = useState('')
  const [statusNote, setStatusNote] = useState('')
  const [cancelReason, setCancelReason] = useState('')
  const [failReason, setFailReason] = useState('')
  const [restockReason, setRestockReason] = useState('')
  const [collectedInr, setCollectedInr] = useState('')
  const [collectedNote, setCollectedNote] = useState('')
  const [staffNote, setStaffNote] = useState('')

  const syncFields = (o) => {
    const eff = ((o.effective_total_paise || 0) / 100).toFixed(2).replace(/\.00$/, '')
    const est = ((o.estimated_total_paise || 0) / 100).toFixed(2).replace(/\.00$/, '')
    setAgreedInr(est)
    setCollectedInr(eff)
  }

  const loadOrder = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await manageApi.getOrder(reference)
      setOrder(data)
      syncFields(data)
    } catch (err) {
      setError(err?.message || 'Unable to load order.')
    } finally {
      setLoading(false)
    }
  }, [reference])

  useEffect(() => {
    loadOrder()
  }, [loadOrder])

  const runAction = async (payload, successMsg) => {
    setBusy(true)
    setActionError('')
    setActionSuccess('')
    try {
      const data = await manageApi.orderAction(reference, payload)
      setOrder(data.order)
      syncFields(data.order)
      setActionSuccess(successMsg)
      setNoAnswerNote('')
      setStatusNote('')
      setCancelReason('')
      setFailReason('')
      setRestockReason('')
      setCollectedNote('')
      setStaffNote('')
    } catch (err) {
      setActionError(err?.message || 'Action failed.')
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return <div className="skeleton" style={{ height: 320, borderRadius: 18 }} />
  }

  if (error || !order) {
    return (
      <div className="mc-card">
        <h2>Order not found</h2>
        <p style={{ color: 'var(--muted)' }}>{error}</p>
        <Link to="/manage/orders" className="btn btn-primary btn-sm">Back to Orders</Link>
      </div>
    )
  }

  return (
    <div>
      <Link to="/manage/orders" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, textDecoration: 'none', marginBottom: 14 }}>
        <ArrowLeft size={16} aria-hidden="true" />
        Back to Orders
      </Link>

      <div className="mc-card">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14 }}>
          <div>
            <h1 style={{ fontSize: 'clamp(1.6rem, 2.8vw, 2.1rem)', marginBottom: 6 }}>{order.reference}</h1>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <OrderStatusBadge status={order.status} label={order.status_label} />
              <CODStatusBadge status={order.cod_status} label={order.cod_status_label} />
              <span style={{ color: 'var(--muted)', fontSize: '0.86rem' }}>{order.created_at_display}</span>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--green)' }}>
                {formatINR(order.effective_total_paise)}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                {order.agreed_total_paise !== null ? 'Agreed COD total' : 'Estimated COD total'}
              </div>
            </div>
            <a href={`tel:${order.phone}`} className="btn btn-green">
              <PhoneCall size={18} aria-hidden="true" />
              Call {order.phone}
            </a>
          </div>
        </div>
      </div>

      {actionError ? <div className="alert alert-error">{actionError}</div> : null}
      {actionSuccess ? <div className="alert alert-success">{actionSuccess}</div> : null}

      <div className="mc-two-col">
        <div>
          <section className="mc-card">
            <div className="mc-card-head">
              <h3>Buyer &amp; Delivery Address</h3>
            </div>
            <p style={{ marginBottom: 4 }}><strong>{order.recipient_name}</strong></p>
            <p style={{ marginBottom: 6, fontSize: '0.94rem' }}>
              <a href={`tel:${order.phone}`} style={{ fontWeight: 700 }}>{order.phone}</a> ·{' '}
              <a href={`mailto:${order.customer_email}`}>{order.customer_email}</a>
            </p>
            <p style={{ color: 'var(--muted)', marginBottom: 8 }}>{order.full_address_line}</p>
            {order.delivery_note ? (
              <div className="alert alert-info" style={{ marginBottom: 0 }}>
                <strong>Buyer delivery note:</strong> {order.delivery_note}
              </div>
            ) : null}
          </section>

          <section className="mc-card">
            <h3>Ordered Packs (Snapshot)</h3>
            <div className="mc-table-wrap">
              <table className="mc-table">
                <thead>
                  <tr><th>Variety</th><th>Pack</th><th>SKU</th><th>Qty</th><th>Unit</th><th>Total</th></tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td><strong>{item.variety_name}</strong></td>
                      <td>{item.pack_label}</td>
                      <td>{item.sku}</td>
                      <td>{item.quantity}</td>
                      <td>{item.unit_price_display}</td>
                      <td><strong>{item.line_total_display}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ marginTop: 12 }}>
              <div className="summary-row"><span>Boxes / Weight</span><strong>{order.total_boxes} box{order.total_boxes === 1 ? '' : 'es'} · {order.total_weight_display}</strong></div>
              <div className="summary-row"><span>Estimated subtotal</span><span>{order.estimated_subtotal_display}</span></div>
              <div className="summary-row"><span>Delivery fee</span><span>{order.delivery_fee_display}</span></div>
              <div className="summary-row"><span>Estimated total</span><strong>{order.estimated_total_display}</strong></div>
              {order.agreed_total_paise !== null ? (
                <div className="summary-row summary-total"><span>Agreed COD total</span><span>{order.agreed_total_display}</span></div>
              ) : null}
              {order.price_change_reason ? (
                <div className="alert alert-warn" style={{ marginTop: 10, marginBottom: 0, fontSize: '0.86rem' }}>
                  <strong>Staff-only price change reason:</strong> {order.price_change_reason}
                </div>
              ) : null}
            </div>
          </section>

          <section className="mc-card">
            <h3>Private Staff Log (Never shown to buyers)</h3>
            {order.staff_notes.length === 0 ? (
              <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>No internal notes yet.</p>
            ) : (
              <ul className="timeline">
                {order.staff_notes.map((n) => (
                  <li key={n.id}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                      {n.timestamp_display} · {n.kind_label} · {n.author_email}
                    </div>
                    <div style={{ fontSize: '0.92rem' }}>{n.body}</div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="mc-card">
            <h3>Customer-Visible Timeline</h3>
            <ul className="timeline">
              {order.events.map((ev) => (
                <li key={ev.id}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{ev.timestamp_display} · {ev.status_label}</div>
                  <div style={{ fontSize: '0.92rem' }}>{ev.customer_message}</div>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="mc-card">
          <h3 style={{ marginBottom: 14 }}>Order Actions</h3>

          {order.status === 'AWAITING_CALL' ? (
            <>
              <div className="mc-action-box">
                <h4>Confirm order</h4>
                <div className="field">
                  <label htmlFor="m-agreed">Agreed COD total (₹)</label>
                  <input
                    id="m-agreed"
                    type="number"
                    step="0.01"
                    min="0"
                    value={agreedInr}
                    disabled={!perms.can_adjust_order_price}
                    onChange={(e) => setAgreedInr(e.target.value)}
                  />
                </div>
                {perms.can_adjust_order_price ? (
                  <>
                    <div className="field">
                      <label htmlFor="m-price-reason">Reason (only if different from estimate)</label>
                      <input
                        id="m-price-reason"
                        type="text"
                        placeholder="Staff-only reason"
                        value={priceReason}
                        onChange={(e) => setPriceReason(e.target.value)}
                      />
                    </div>
                    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: '0.86rem' }}>
                      <input type="checkbox" checked={buyerAgreed} onChange={(e) => setBuyerAgreed(e.target.checked)} />
                      Buyer agreed to updated total by phone
                    </label>
                  </>
                ) : null}
                <button
                  type="button"
                  className="btn btn-primary btn-block btn-sm"
                  disabled={busy}
                  onClick={() =>
                    runAction(
                      {
                        action: 'confirm',
                        agreed_total_inr: agreedInr,
                        price_change_reason: priceReason,
                        buyer_agreed: buyerAgreed,
                        note: statusNote,
                      },
                      'Order confirmed.'
                    )
                  }
                >
                  Confirm order
                </button>
              </div>

              <div className="mc-action-box">
                <h4>No answer</h4>
                <div className="field">
                  <input type="text" placeholder="Optional note (e.g., switched off)" value={noAnswerNote} onChange={(e) => setNoAnswerNote(e.target.value)} />
                </div>
                <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => runAction({ action: 'no_answer', note: noAnswerNote }, 'Missed call logged.')}>
                  Log no answer ({order.call_attempts} so far)
                </button>
              </div>

              <div className="mc-action-box">
                <h4>Schedule callback</h4>
                <div className="field">
                  <input type="datetime-local" value={callbackAt} onChange={(e) => setCallbackAt(e.target.value)} />
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={busy || !callbackAt}
                  onClick={() => runAction({ action: 'schedule_callback', callback_at: callbackAt }, 'Callback scheduled.')}
                >
                  Save callback
                </button>
              </div>
            </>
          ) : null}

          {order.status === 'CONFIRMED' ? (
            <div className="mc-action-box">
              <h4>Mark Packed</h4>
              <div className="field">
                <input type="text" placeholder="Optional packing note" value={statusNote} onChange={(e) => setStatusNote(e.target.value)} />
              </div>
              <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => runAction({ action: 'pack', note: statusNote }, 'Marked as Packed.')}>
                Mark Packed
              </button>
            </div>
          ) : null}

          {order.status === 'PACKED' ? (
            <div className="mc-action-box">
              <h4>Mark Out for delivery</h4>
              <div className="field">
                <input type="text" placeholder="Optional driver/dispatch note" value={statusNote} onChange={(e) => setStatusNote(e.target.value)} />
              </div>
              <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => runAction({ action: 'dispatch', note: statusNote }, 'Marked Out for delivery.')}>
                Mark Out for delivery
              </button>
            </div>
          ) : null}

          {order.status === 'OUT_FOR_DELIVERY' ? (
            <>
              <div className="mc-action-box">
                <h4>Mark Delivered</h4>
                <p className="field-hint">Does not mark cash collected automatically.</p>
                <div className="field">
                  <input type="text" placeholder="Optional delivery note" value={statusNote} onChange={(e) => setStatusNote(e.target.value)} />
                </div>
                <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => runAction({ action: 'deliver', note: statusNote }, 'Marked Delivered. Record COD cash separately.')}>
                  Mark Delivered
                </button>
              </div>

              <div className="mc-action-box mc-action-danger">
                <h4>Delivery failed</h4>
                <p className="field-hint">Stock is NOT auto-restocked for perishable mangoes.</p>
                <div className="field">
                  <input type="text" placeholder="Reason delivery failed" value={failReason} onChange={(e) => setFailReason(e.target.value)} />
                </div>
                <button type="button" className="btn btn-danger btn-sm" disabled={busy || !failReason.trim()} onClick={() => runAction({ action: 'delivery_failed', reason: failReason }, 'Marked as Delivery failed.')}>
                  Mark Delivery failed
                </button>
              </div>
            </>
          ) : null}

          {order.status === 'DELIVERY_FAILED' && !order.stock_restored && perms.can_restock_failed_delivery ? (
            <div className="mc-action-box">
              <h4>Manual restock after fruit inspection</h4>
              <div className="field">
                <input type="text" placeholder="Confirm returned boxes are intact" value={restockReason} onChange={(e) => setRestockReason(e.target.value)} />
              </div>
              <button type="button" className="btn btn-outline btn-sm" disabled={busy || !restockReason.trim()} onClick={() => runAction({ action: 'restock_failed', reason: restockReason }, 'Stock restored once after inspection.')}>
                Restore sellable stock once
              </button>
            </div>
          ) : null}

          {perms.can_collect_cod && order.cod_status === 'UNCOLLECTED' && (order.status === 'DELIVERED' || order.status === 'OUT_FOR_DELIVERY') ? (
            <div className="mc-action-box">
              <h4>Record COD cash collected</h4>
              <div className="field">
                <label htmlFor="m-cod">Amount received (₹)</label>
                <input id="m-cod" type="number" step="0.01" min="0" value={collectedInr} onChange={(e) => setCollectedInr(e.target.value)} />
              </div>
              <div className="field">
                <input type="text" placeholder="Optional cash handover note" value={collectedNote} onChange={(e) => setCollectedNote(e.target.value)} />
              </div>
              <button
                type="button"
                className="btn btn-green btn-sm"
                disabled={busy}
                onClick={() => runAction({ action: 'collect_cod', collected_amount_inr: collectedInr, note: collectedNote }, 'COD collection recorded.')}
              >
                Record COD collected
              </button>
            </div>
          ) : null}

          {['AWAITING_CALL', 'CONFIRMED', 'PACKED'].includes(order.status) ? (
            <div className="mc-action-box mc-action-danger">
              <h4>Cancel order (restores stock once)</h4>
              <div className="field">
                <input type="text" placeholder="Cancellation reason" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} />
              </div>
              <button type="button" className="btn btn-danger btn-sm" disabled={busy || !cancelReason.trim()} onClick={() => runAction({ action: 'cancel', reason: cancelReason }, 'Order cancelled and stock restored once.')}>
                Cancel order
              </button>
            </div>
          ) : null}

          <div className="mc-action-box">
            <h4>Add private staff note</h4>
            <div className="field">
              <textarea rows={2} placeholder="Internal remark (hidden from customer)" value={staffNote} onChange={(e) => setStaffNote(e.target.value)} />
            </div>
            <button type="button" className="btn btn-ghost btn-sm" disabled={busy || !staffNote.trim()} onClick={() => runAction({ action: 'add_note', note: staffNote }, 'Internal note saved.')}>
              Save note
            </button>
          </div>
        </aside>
      </div>
    </div>
  )
}
