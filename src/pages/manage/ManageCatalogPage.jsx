import { Plus, Save, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { manageApi } from '../../api/client.js'

const PACK_FIELDS = [
  { name: 'sku', label: 'SKU', maxLength: 64 },
  { name: 'label', label: 'Pack label', maxLength: 80 },
  { name: 'weight_grams', label: 'Weight (g)', type: 'number', min: 1, step: 1 },
  { name: 'price_inr', label: 'Price (₹)', type: 'number', min: 0.01, step: 0.01 },
  { name: 'available_stock', label: 'Stock (boxes)', type: 'number', min: 0, step: 1 },
]

export function ManageCatalogPage() {
  const [tab, setTab] = useState('products')
  const [varieties, setVarieties] = useState([])
  const [pincodes, setPincodes] = useState([])
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [packDrafts, setPackDrafts] = useState({})
  const [newPack, setNewPack] = useState(null)
  const [creatingPack, setCreatingPack] = useState(false)
  const [newPin, setNewPin] = useState({ pincode: '', area_name: '', city: '', state: '', delivery_fee_inr: '50' })
  const [newVariety, setNewVariety] = useState({ name: '', tagline: '', description: '', season: '' })
  const [showAddVariety, setShowAddVariety] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await manageApi.getCatalog()
      setVarieties(data?.varieties || [])
      setPincodes(data?.pincodes || [])
      const drafts = {}
      ;(data?.varieties || []).forEach((v) => {
        ;(v.packs || []).forEach((p) => {
          drafts[p.id] = { price_inr: p.price_inr, available_stock: String(p.available_stock), is_active: p.is_active }
        })
      })
      setPackDrafts(drafts)
    } catch (err) {
      setError(err?.message || 'Unable to load catalog.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleCreatePack = async (e) => {
    e.preventDefault()
    if (creatingPack) return
    setCreatingPack(true)
    setError('')
    setNotice('')
    try {
      await manageApi.createPack(newPack)
      setNewPack(null)
      setNotice('Pack created.')
      await load()
    } catch (err) {
      setError(err?.message || 'Could not create pack.')
    } finally {
      setCreatingPack(false)
    }
  }

  const savePack = async (packId) => {
    setError('')
    setNotice('')
    const draft = packDrafts[packId]
    try {
      await manageApi.updatePack(packId, {
        price_inr: draft.price_inr,
        available_stock: Number(draft.available_stock),
        is_active: draft.is_active,
      })
      setNotice('Pack price and stock updated.')
      load()
    } catch (err) {
      setError(err?.message || 'Could not update pack.')
    }
  }

  const toggleVariety = async (v) => {
    setError('')
    setNotice('')
    try {
      await manageApi.updateVariety(v.id, { is_available: !v.is_available })
      setNotice(`${v.name} availability updated.`)
      load()
    } catch (err) {
      setError(err?.message || 'Could not update variety.')
    }
  }

  const uploadVarietyImage = async (v, file) => {
    if (!file) return
    setError('')
    setNotice('')
    const fd = new FormData()
    fd.append('image', file)
    try {
      await manageApi.updateVariety(v.id, fd)
      setNotice(`Uploaded photo for ${v.name}.`)
      load()
    } catch (err) {
      setError(err?.message || 'Image upload failed (use JPG/PNG/WebP up to 5 MB).')
    }
  }

  const handleCreateVariety = async (e) => {
    e.preventDefault()
    setError('')
    setNotice('')
    try {
      const fd = new FormData()
      fd.append('name', newVariety.name)
      fd.append('tagline', newVariety.tagline)
      fd.append('description', newVariety.description || newVariety.name)
      fd.append('season', newVariety.season)
      await manageApi.createVariety(fd)
      setNewVariety({ name: '', tagline: '', description: '', season: '' })
      setShowAddVariety(false)
      setNotice('Variety created.')
      load()
    } catch (err) {
      setError(err?.message || 'Could not create variety.')
    }
  }

  const handleAddPincode = async (e) => {
    e.preventDefault()
    setError('')
    setNotice('')
    try {
      await manageApi.createPincode({ ...newPin, is_active: true })
      setNewPin({ pincode: '', area_name: '', city: '', state: '', delivery_fee_inr: '50' })
      setNotice('Delivery PIN code added.')
      load()
    } catch (err) {
      setError(err?.message || 'Could not add PIN code.')
    }
  }

  return (
    <div>
      <div className="mc-header">
        <div>
          <h1>Catalog &amp; Stock</h1>
          <p>Update pack prices, independent SKU stock counts, product photos, and serviceable PIN codes.</p>
        </div>
        {tab === 'products' ? (
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowAddVariety((p) => !p)}>
            <Plus size={15} aria-hidden="true" />
            Add variety
          </button>
        ) : null}
      </div>

      <div className="mc-tabs">
        <button type="button" className={`mc-tab ${tab === 'products' ? 'active' : ''}`} onClick={() => setTab('products')}>
          Varieties &amp; Packs <span>{varieties.length}</span>
        </button>
        <button type="button" className={`mc-tab ${tab === 'pincodes' ? 'active' : ''}`} onClick={() => setTab('pincodes')}>
          Delivery PIN Codes <span>{pincodes.length}</span>
        </button>
      </div>

      {notice ? <div className="alert alert-success">{notice}</div> : null}
      {error ? <div className="alert alert-error">{error}</div> : null}

      {loading ? (
        <div className="skeleton" style={{ height: 240 }} />
      ) : tab === 'products' ? (
        <>
          {showAddVariety ? (
            <form onSubmit={handleCreateVariety} className="mc-card form-grid">
              <div className="field">
                <label htmlFor="nv-name">Variety name *</label>
                <input id="nv-name" required value={newVariety.name} onChange={(e) => setNewVariety((p) => ({ ...p, name: e.target.value }))} />
              </div>
              <div className="field">
                <label htmlFor="nv-season">Season label</label>
                <input id="nv-season" value={newVariety.season} onChange={(e) => setNewVariety((p) => ({ ...p, season: e.target.value }))} />
              </div>
              <div className="field form-full">
                <label htmlFor="nv-tag">Short tagline</label>
                <input id="nv-tag" value={newVariety.tagline} onChange={(e) => setNewVariety((p) => ({ ...p, tagline: e.target.value }))} />
              </div>
              <div className="field form-full">
                <label htmlFor="nv-desc">Description</label>
                <textarea id="nv-desc" rows={2} value={newVariety.description} onChange={(e) => setNewVariety((p) => ({ ...p, description: e.target.value }))} />
              </div>
              <div className="form-full">
                <button type="submit" className="btn btn-primary btn-sm">Create variety</button>
              </div>
            </form>
          ) : null}

          {varieties.map((v) => (
            <section key={v.id} className="mc-card">
              <div className="mc-card-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  {v.image_url ? (
                    <img src={v.image_url} alt={v.name} style={{ width: 64, height: 48, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--border)' }} />
                  ) : null}
                  <div>
                    <h2 style={{ marginBottom: 2 }}>{v.name}</h2>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <span className={`badge ${v.is_available ? 'badge-green' : 'badge-muted'}`}>
                        {v.is_available ? 'Available' : 'Paused'}
                      </span>
                      {v.is_sample ? <span className="badge badge-orange">Sample</span> : null}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  {!v.is_archived ? (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      aria-expanded={newPack?.variety === v.id}
                      disabled={creatingPack}
                      onClick={() => setNewPack(newPack?.variety === v.id ? null : { variety: v.id })}
                    >
                      {newPack?.variety === v.id ? 'Cancel add pack' : 'Add pack'}
                    </button>
                  ) : null}
                  <label className="btn btn-ghost btn-sm" style={{ cursor: 'pointer' }}>
                    Upload photo
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      hidden
                      onChange={(e) => uploadVarietyImage(v, e.target.files?.[0])}
                    />
                  </label>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => toggleVariety(v)}>
                    {v.is_available ? 'Pause variety' : 'Mark available'}
                  </button>
                </div>
              </div>

              {newPack?.variety === v.id ? (
                <form onSubmit={handleCreatePack} className="form-grid" style={{ marginBottom: 18 }}>
                  {PACK_FIELDS.map(({ name, label, ...attributes }) => (
                    <div key={name} className="field">
                      <label htmlFor={`pack-${name}`}>{label}</label>
                      <input
                        id={`pack-${name}`}
                        required
                        {...attributes}
                        value={newPack[name] ?? ''}
                        onChange={(e) => setNewPack((pack) => ({ ...pack, [name]: e.target.value }))}
                      />
                    </div>
                  ))}
                  <div className="form-full">
                    <button type="submit" className="btn btn-primary btn-sm" disabled={creatingPack}>
                      {creatingPack ? 'Creating…' : 'Create pack'}
                    </button>
                  </div>
                </form>
              ) : null}

              <div className="mc-table-wrap">
                <table className="mc-table">
                  <thead>
                    <tr><th>SKU</th><th>Pack</th><th>Weight</th><th>Price (₹)</th><th>Stock (boxes)</th><th>Active</th><th>Save</th></tr>
                  </thead>
                  <tbody>
                    {v.packs.map((p) => {
                      const d = packDrafts[p.id] || { price_inr: p.price_inr, available_stock: String(p.available_stock), is_active: p.is_active }
                      return (
                        <tr key={p.id}>
                          <td style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>{p.sku}</td>
                          <td><strong>{p.label}</strong></td>
                          <td>{p.weight_display}</td>
                          <td>
                            <input
                              type="number"
                              step="0.01"
                              min="1"
                              value={d.price_inr}
                              onChange={(e) => setPackDrafts((prev) => ({ ...prev, [p.id]: { ...d, price_inr: e.target.value } }))}
                              style={{ width: 98, padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border)' }}
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              min="0"
                              value={d.available_stock}
                              onChange={(e) => setPackDrafts((prev) => ({ ...prev, [p.id]: { ...d, available_stock: e.target.value } }))}
                              style={{ width: 82, padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border)' }}
                            />
                          </td>
                          <td>
                            <input
                              type="checkbox"
                              checked={d.is_active}
                              onChange={(e) => setPackDrafts((prev) => ({ ...prev, [p.id]: { ...d, is_active: e.target.checked } }))}
                            />
                          </td>
                          <td>
                            <button type="button" className="btn btn-primary btn-sm" onClick={() => savePack(p.id)}>
                              <Save size={14} aria-hidden="true" />
                              Save
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </>
      ) : (
        <section className="mc-card">
          <h3>Serviceable PIN Codes</h3>
          <form onSubmit={handleAddPincode} className="form-grid" style={{ marginBottom: 18 }}>
            <div className="field">
              <label htmlFor="pin-code">6-digit PIN *</label>
              <input id="pin-code" required maxLength={6} value={newPin.pincode} onChange={(e) => setNewPin((p) => ({ ...p, pincode: e.target.value }))} />
            </div>
            <div className="field">
              <label htmlFor="pin-fee">Delivery fee (₹) *</label>
              <input id="pin-fee" type="number" step="0.01" min="0" required value={newPin.delivery_fee_inr} onChange={(e) => setNewPin((p) => ({ ...p, delivery_fee_inr: e.target.value }))} />
            </div>
            <div className="field">
              <label htmlFor="pin-city">City *</label>
              <input id="pin-city" required value={newPin.city} onChange={(e) => setNewPin((p) => ({ ...p, city: e.target.value }))} />
            </div>
            <div className="field">
              <label htmlFor="pin-state">State *</label>
              <input id="pin-state" required value={newPin.state} onChange={(e) => setNewPin((p) => ({ ...p, state: e.target.value }))} />
            </div>
            <div className="form-full">
              <button type="submit" className="btn btn-primary btn-sm">Add delivery PIN</button>
            </div>
          </form>

          <div className="mc-table-wrap">
            <table className="mc-table">
              <thead>
                <tr><th>PIN</th><th>City</th><th>State</th><th>Fee</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {pincodes.map((pin) => (
                  <tr key={pin.id}>
                    <td><strong>{pin.pincode}</strong></td>
                    <td>{pin.city}</td>
                    <td>{pin.state}</td>
                    <td>{pin.delivery_fee_display}</td>
                    <td>
                      <span className={`badge ${pin.is_active ? 'badge-green' : 'badge-muted'}`}>
                        {pin.is_active ? 'Active' : 'Paused'}
                      </span>
                    </td>
                    <td style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={async () => {
                          await manageApi.updatePincode(pin.id, { is_active: !pin.is_active })
                          load()
                        }}
                      >
                        {pin.is_active ? 'Pause' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={async () => {
                          await manageApi.deletePincode(pin.id)
                          load()
                        }}
                        aria-label={`Delete PIN ${pin.pincode}`}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
