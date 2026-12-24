import { Pause, Play } from 'lucide-react'
import { useEffect, useState } from 'react'
import { manageApi } from '../api/client.js'
import { useStore } from '../context/StoreContext.jsx'

export function OrderSessionToggle({
  orderingOpen,
  harvestStatusNote = '',
  onChange,
  variant = 'card',
  showNoteEditor = false,
}) {
  const { refreshSettings } = useStore()
  const [saving, setSaving] = useState(false)
  const [noteDraft, setNoteDraft] = useState(harvestStatusNote)
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    setNoteDraft(harvestStatusNote || '')
  }, [harvestStatusNote])

  const isOpen = Boolean(orderingOpen)

  const submitToggle = async () => {
    if (saving) return
    setSaving(true)
    setFeedback('')
    setError('')
    try {
      const updated = await manageApi.updateOrderingStatus({
        ordering_open: !isOpen,
      })
      onChange?.(updated)
      await refreshSettings().catch(() => {})
      setFeedback(
        updated.ordering_open
          ? 'Orders are now OPEN. Customers can place orders.'
          : 'Orders are now PAUSED.'
      )
    } catch (err) {
      setError(err?.message || 'Could not update order session status.')
    } finally {
      setSaving(false)
    }
  }

  const saveNote = async () => {
    if (saving) return
    setSaving(true)
    setFeedback('')
    setError('')
    try {
      const updated = await manageApi.updateOrderingStatus({
        ordering_open: isOpen,
        harvest_status_note: noteDraft.trim(),
      })
      onChange?.(updated)
      await refreshSettings().catch(() => {})
      setFeedback('Pause notice saved.')
    } catch (err) {
      setError(err?.message || 'Could not save pause notice.')
    } finally {
      setSaving(false)
    }
  }

  if (variant === 'sidebar') {
    return (
      <div className="mc-sidebar-switch-box">
        <div className="mc-sidebar-switch-row">
          <div>
            <div className="mc-sidebar-switch-label">Order sessions</div>
            <div className={`mc-sidebar-switch-state ${isOpen ? 'is-open' : 'is-paused'}`}>
              {isOpen ? 'OPEN' : 'PAUSED'}
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isOpen}
            aria-label={isOpen ? 'Pause customer orders' : 'Open customer orders'}
            disabled={saving}
            onClick={submitToggle}
            className={`mc-switch-btn mc-switch-btn-sm ${isOpen ? 'is-on' : 'is-off'}`}
          >
            <span className="mc-switch-track" aria-hidden="true">
              <span className="mc-switch-thumb" />
            </span>
          </button>
        </div>
        {error ? <div className="mc-sidebar-switch-error" role="alert">{error}</div> : null}
      </div>
    )
  }

  return (
    <div className={`mc-session-card ${isOpen ? 'is-open' : 'is-paused'}`}>
      <div className="mc-session-main">
        <div>
          <div className="mc-session-eyebrow">
            <span className={`badge ${isOpen ? 'badge-green' : 'badge-danger'}`}>
              {isOpen ? 'Orders OPEN' : 'Orders PAUSED'}
            </span>
          </div>
          <h3 className="mc-session-title">
            {isOpen ? 'Accepting customer orders' : 'Order session is paused'}
          </h3>
          <p className="mc-session-desc">
            {isOpen
              ? 'Customers can browse, add packs to cart, and place Cash on Delivery orders right now.'
              : 'The storefront shows "Orders are currently paused" until you switch ordering back ON.'}
          </p>
        </div>

        <div className="mc-session-controls">
          <button
            type="button"
            role="switch"
            aria-checked={isOpen}
            aria-label="Order sessions open"
            disabled={saving}
            onClick={submitToggle}
            className={`mc-switch-btn ${isOpen ? 'is-on' : 'is-off'}`}
          >
            <span className="mc-switch-track" aria-hidden="true">
              <span className="mc-switch-thumb" />
            </span>
            <span className="mc-switch-text">{isOpen ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            className={`btn btn-sm ${isOpen ? 'btn-outline' : 'btn-green'}`}
            disabled={saving}
            onClick={submitToggle}
          >
            {isOpen ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
            {saving ? 'Updating…' : isOpen ? 'Pause orders' : 'Open orders'}
          </button>
        </div>
      </div>

      {showNoteEditor ? (
        <div className="mc-session-note-row">
          <label htmlFor="session-pause-note">Message shown when orders are paused (optional)</label>
          <div className="mc-session-note-inputs">
            <input
              id="session-pause-note"
              type="text"
              maxLength={240}
              placeholder="e.g., Next harvest batch opens Friday morning."
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
            />
            <button type="button" className="btn btn-sm btn-ghost" disabled={saving} onClick={saveNote}>
              Save note
            </button>
          </div>
        </div>
      ) : null}

      {feedback ? (
        <div className="mc-session-feedback is-ok" role="status">
          {feedback}
        </div>
      ) : null}
      {error ? (
        <div className="mc-session-feedback is-err" role="alert">
          {error}
        </div>
      ) : null}
    </div>
  )
}
