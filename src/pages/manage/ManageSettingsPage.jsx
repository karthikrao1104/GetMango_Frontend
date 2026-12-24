import { Save } from 'lucide-react'
import { useEffect, useState } from 'react'
import { manageApi } from '../../api/client.js'
import { OrderSessionToggle } from '../../components/OrderSessionToggle.jsx'
import { useStore } from '../../context/StoreContext.jsx'

export function ManageSettingsPage() {
  const { settings, loading: settingsLoading, error: settingsError, refreshSettings } = useStore()
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    manageApi
      .getSettings()
      .then((data) => setForm(data))
      .catch((err) => setError(err?.message || 'Unable to load store settings.'))
  }, [])

  useEffect(() => {
    if (settingsLoading || settingsError) return
    setForm((prev) => {
      if (!prev || prev.ordering_open === settings.ordering_open) return prev
      return { ...prev, ordering_open: settings.ordering_open }
    })
  }, [settings.ordering_open, settingsLoading, settingsError])

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setNotice('')
    setError('')
    try {
      const updated = await manageApi.updateSettings(form)
      setForm(updated)
      await refreshSettings().catch(() => {})
      setNotice('Store settings saved.')
    } catch (err) {
      setError(err?.message || 'Could not save settings.')
    } finally {
      setSaving(false)
    }
  }

  if (!form) {
    return error ? <div className="alert alert-error">{error}</div> : <div className="skeleton" style={{ height: 300 }} />
  }

  const set = (k, v) => setForm((prev) => ({ ...prev, [k]: v }))

  return (
    <div>
      <div className="mc-header">
        <div>
          <h1>Store Settings</h1>
          <p>Super Admin only — manage order sessions, contact details, and storefront copy.</p>
        </div>
      </div>

      {notice ? <div className="alert alert-success">{notice}</div> : null}
      {error ? <div className="alert alert-error">{error}</div> : null}

      <OrderSessionToggle
        orderingOpen={form.ordering_open}
        harvestStatusNote={form.harvest_status_note || ''}
        onChange={(updated) =>
          setForm((prev) =>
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

      <form onSubmit={handleSave} className="mc-card form-grid">
        <div className="field form-full">
          <label htmlFor="s-note">Harvest status note (shown only when orders are paused)</label>
          <input id="s-note" value={form.harvest_status_note || ''} onChange={(e) => set('harvest_status_note', e.target.value)} />
        </div>

        <div className="field form-full">
          <label htmlFor="s-headline">Homepage headline</label>
          <input id="s-headline" value={form.hero_headline || ''} onChange={(e) => set('hero_headline', e.target.value)} />
        </div>

        <div className="field form-full">
          <label htmlFor="s-tagline">Farm tagline</label>
          <textarea id="s-tagline" rows={2} value={form.farm_tagline || ''} onChange={(e) => set('farm_tagline', e.target.value)} />
        </div>

        <div className="field form-full">
          <label htmlFor="s-story">Our family story</label>
          <textarea id="s-story" rows={3} value={form.farm_story || ''} onChange={(e) => set('farm_story', e.target.value)} />
        </div>

        <div className="field">
          <label htmlFor="s-phone">Support phone (blank hides link)</label>
          <input id="s-phone" value={form.support_phone || ''} onChange={(e) => set('support_phone', e.target.value)} />
        </div>

        <div className="field">
          <label htmlFor="s-email">Support email (blank hides link)</label>
          <input id="s-email" type="email" value={form.support_email || ''} onChange={(e) => set('support_email', e.target.value)} />
        </div>

        <div className="field">
          <label htmlFor="s-ig">Instagram URL (blank hides link)</label>
          <input id="s-ig" type="url" value={form.instagram_url || ''} onChange={(e) => set('instagram_url', e.target.value)} />
        </div>

        <div className="field">
          <label htmlFor="s-url">Public site URL (optional)</label>
          <input id="s-url" type="url" value={form.public_site_url || ''} onChange={(e) => set('public_site_url', e.target.value)} />
        </div>

        <div className="form-full">
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
            <input type="checkbox" checked={Boolean(form.show_sample_notice)} onChange={(e) => set('show_sample_notice', e.target.checked)} />
            Show sample catalog banner on storefront
          </label>
        </div>

        <div className="form-full">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={16} aria-hidden="true" />
            {saving ? 'Saving…' : 'Save settings'}
          </button>
        </div>
      </form>
    </div>
  )
}
