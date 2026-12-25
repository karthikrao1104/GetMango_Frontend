import { Eye, EyeOff, Plus, Save, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { manageApi } from '../../api/client.js'

const PACK_FIELDS = [
  { name: 'sku', label: 'SKU', maxLength: 64 },
  { name: 'label', label: 'Pack label', maxLength: 80 },
  { name: 'weight_grams', label: 'Weight (g)', type: 'number', min: 1, step: 1 },
  { name: 'price_inr', label: 'Price (₹)', type: 'number', min: 0.01, step: 0.01 },
  { name: 'available_stock', label: 'Stock (boxes)', type: 'number', min: 0, step: 1 },
]

const EMPTY_PACK_ROW = {
  sku: '',
  label: '',
  weight_grams: '',
  price_inr: '',
  available_stock: '',
  max_per_order: '',
  fruit_count_note: '',
}

const EMPTY_VARIETY = {
  name: '',
  tagline: '',
  description: '',
  season: '',
  tasting_notes: '',
  ripening_notes: '',
  image: null,
  is_available: true,
  packs: [{ ...EMPTY_PACK_ROW }],
}

function isPackRowBlank(row) {
  return ![row.sku, row.label, row.weight_grams, row.price_inr, row.available_stock, row.max_per_order, row.fruit_count_note].some(
    (v) => String(v || '').trim() !== ''
  )
}

export function ManageCatalogPage() {
  const [tab, setTab] = useState('products')
  const [visibilityFilter, setVisibilityFilter] = useState('all')
  const [varieties, setVarieties] = useState([])
  const [pincodes, setPincodes] = useState([])
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [packDrafts, setPackDrafts] = useState({})
  const [newPack, setNewPack] = useState(null)
  const [creatingPack, setCreatingPack] = useState(false)
  const [creatingVariety, setCreatingVariety] = useState(false)
  const [newPin, setNewPin] = useState({ pincode: '', area_name: '', city: '', state: '', delivery_fee_inr: '50' })
  const [newVariety, setNewVariety] = useState(EMPTY_VARIETY)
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

  const toggleVarietyHidden = async (v) => {
    setError('')
    setNotice('')
    const nextHidden = !v.is_archived
    try {
      await manageApi.updateVariety(v.id, { is_archived: nextHidden })
      setNotice(
        nextHidden
          ? `"${v.name}" is now hidden from customers.`
          : `"${v.name}" is now visible to customers again.`
      )
      load()
    } catch (err) {
      setError(err?.message || 'Could not update variety visibility.')
    }
  }

  const handleDeleteVariety = async (v) => {
    if (!window.confirm(`Permanently delete "${v.name}" and its packs? (If past orders exist, use Hide instead.)`)) {
      return
    }
    setError('')
    setNotice('')
    try {
      await manageApi.deleteVariety(v.id)
      setNotice(`"${v.name}" deleted.`)
      load()
    } catch (err) {
      setError(err?.message || `Could not delete "${v.name}". Try hiding it instead.`)
    }
  }

  const togglePackHidden = async (p) => {
    setError('')
    setNotice('')
    const nextHidden = !p.is_archived
    try {
      await manageApi.updatePack(p.id, { is_archived: nextHidden })
      setNotice(
        nextHidden
          ? `Pack "${p.sku}" is now hidden from customers.`
          : `Pack "${p.sku}" is now visible to customers again.`
      )
      load()
    } catch (err) {
      setError(err?.message || 'Could not update pack visibility.')
    }
  }

  const handleDeletePack = async (p) => {
    if (!window.confirm(`Permanently delete pack "${p.label}" (${p.sku})? (If past orders exist, use Hide instead.)`)) {
      return
    }
    setError('')
    setNotice('')
    try {
      await manageApi.deletePack(p.id)
      setNotice(`Pack "${p.sku}" deleted.`)
      load()
    } catch (err) {
      setError(err?.message || `Could not delete pack "${p.sku}". Try hiding it instead.`)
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

  const updateNewVarietyPack = (idx, key, value) => {
    setNewVariety((prev) => ({
      ...prev,
      packs: prev.packs.map((row, i) => (i === idx ? { ...row, [key]: value } : row)),
    }))
  }

  const addNewVarietyPackRow = () => {
    setNewVariety((prev) => ({
      ...prev,
      packs: [...prev.packs, { ...EMPTY_PACK_ROW }],
    }))
  }

  const removeNewVarietyPackRow = (idx) => {
    setNewVariety((prev) => ({
      ...prev,
      packs: prev.packs.length > 1 ? prev.packs.filter((_, i) => i !== idx) : [{ ...EMPTY_PACK_ROW }],
    }))
  }

  const handleCreateVariety = async (e) => {
    e.preventDefault()
    if (creatingVariety) return
    setError('')
    setNotice('')

    const nonEmptyPacks = newVariety.packs.filter((row) => !isPackRowBlank(row))
    for (let i = 0; i < nonEmptyPacks.length; i += 1) {
      const row = nonEmptyPacks[i]
      if (
        !String(row.sku || '').trim() ||
        !String(row.label || '').trim() ||
        String(row.weight_grams || '').trim() === '' ||
        String(row.price_inr || '').trim() === '' ||
        String(row.available_stock || '').trim() === ''
      ) {
        setError(`Pack #${i + 1}: fill in SKU, Pack label, Weight (g), Price (₹), and Stock (boxes) — or clear/remove the row.`)
        return
      }
    }

    setCreatingVariety(true)
    try {
      const fd = new FormData()
      fd.append('name', newVariety.name)
      fd.append('tagline', newVariety.tagline)
      fd.append('description', newVariety.description || newVariety.name)
      fd.append('season', newVariety.season)
      fd.append('tasting_notes', newVariety.tasting_notes)
      fd.append('ripening_notes', newVariety.ripening_notes)
      fd.append('is_available', newVariety.is_available ? 'true' : 'false')
      if (newVariety.image) {
        fd.append('image', newVariety.image)
      }
      if (nonEmptyPacks.length > 0) {
        fd.append('packs', JSON.stringify(nonEmptyPacks))
      }
      await manageApi.createVariety(fd)
      setNewVariety(EMPTY_VARIETY)
      setShowAddVariety(false)
      setNotice(
        nonEmptyPacks.length > 0
          ? `Variety created with ${nonEmptyPacks.length} pack${nonEmptyPacks.length === 1 ? '' : 's'}.`
          : 'Variety created.'
      )
      load()
    } catch (err) {
      setError(err?.message || 'Could not create variety.')
    } finally {
      setCreatingVariety(false)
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
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: 14 }}>
            <button
              type="button"
              className={`mc-tab ${visibilityFilter === 'all' ? 'active' : ''}`}
              onClick={() => setVisibilityFilter('all')}
            >
              All <span>{varieties.length}</span>
            </button>
            <button
              type="button"
              className={`mc-tab ${visibilityFilter === 'visible' ? 'active' : ''}`}
              onClick={() => setVisibilityFilter('visible')}
            >
              Visible <span>{varieties.filter((v) => !v.is_archived).length}</span>
            </button>
            <button
              type="button"
              className={`mc-tab ${visibilityFilter === 'hidden' ? 'active' : ''}`}
              onClick={() => setVisibilityFilter('hidden')}
            >
              Hidden <span>{varieties.filter((v) => v.is_archived).length}</span>
            </button>
          </div>

          {showAddVariety ? (
            <form onSubmit={handleCreateVariety} className="mc-card">
              <div className="mc-card-head">
                <div>
                  <h2 style={{ marginBottom: 2 }}>Add New Variety</h2>
                  <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.88rem' }}>
                    Enter variety details, photo, and pack sizes (SKU, weight, price, and box count) just like Banganapalli, Totapuri, and Neelam.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setShowAddVariety(false)}
                >
                  Cancel
                </button>
              </div>

              <div className="form-grid">
                <div className="field">
                  <label htmlFor="nv-name">Variety name *</label>
                  <input
                    id="nv-name"
                    required
                    placeholder="e.g., Alphonso"
                    value={newVariety.name}
                    onChange={(e) => setNewVariety((p) => ({ ...p, name: e.target.value }))}
                  />
                </div>
                <div className="field">
                  <label htmlFor="nv-season">Season label</label>
                  <input
                    id="nv-season"
                    placeholder="e.g., April – June"
                    value={newVariety.season}
                    onChange={(e) => setNewVariety((p) => ({ ...p, season: e.target.value }))}
                  />
                </div>
                <div className="field form-full">
                  <label htmlFor="nv-tag">Short tagline</label>
                  <input
                    id="nv-tag"
                    placeholder="e.g., Rich, sweet golden pulp with classic aroma."
                    value={newVariety.tagline}
                    onChange={(e) => setNewVariety((p) => ({ ...p, tagline: e.target.value }))}
                  />
                </div>
                <div className="field form-full">
                  <label htmlFor="nv-desc">Description</label>
                  <textarea
                    id="nv-desc"
                    rows={2}
                    placeholder="Describe this mango variety for customers."
                    value={newVariety.description}
                    onChange={(e) => setNewVariety((p) => ({ ...p, description: e.target.value }))}
                  />
                </div>
                <div className="field">
                  <label htmlFor="nv-taste">Tasting notes (optional)</label>
                  <input
                    id="nv-taste"
                    placeholder="e.g., sweet, low-fibre, mellow aroma"
                    value={newVariety.tasting_notes}
                    onChange={(e) => setNewVariety((p) => ({ ...p, tasting_notes: e.target.value }))}
                  />
                </div>
                <div className="field">
                  <label htmlFor="nv-ripen">Ripening &amp; care notes (optional)</label>
                  <input
                    id="nv-ripen"
                    placeholder="e.g., Keep at room temperature in a dry ventilated spot"
                    value={newVariety.ripening_notes}
                    onChange={(e) => setNewVariety((p) => ({ ...p, ripening_notes: e.target.value }))}
                  />
                </div>
                <div className="field">
                  <label htmlFor="nv-image">Variety photo (JPG/PNG/WebP, max 5 MB)</label>
                  <input
                    id="nv-image"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setNewVariety((p) => ({ ...p, image: e.target.files?.[0] || null }))}
                  />
                </div>
                <div className="field" style={{ justifyContent: 'center' }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 600, cursor: 'pointer', marginTop: 22 }}>
                    <input
                      type="checkbox"
                      checked={Boolean(newVariety.is_available)}
                      onChange={(e) => setNewVariety((p) => ({ ...p, is_available: e.target.checked }))}
                    />
                    Mark variety available for ordering
                  </label>
                </div>
              </div>

              <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--border)' }}>
                <div className="mc-card-head" style={{ marginBottom: 12 }}>
                  <div>
                    <h3 style={{ marginBottom: 2 }}>Pack Sizes (SKU, Weight, Price &amp; Boxes)</h3>
                    <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.84rem' }}>
                      Add one or more box sizes right away (for example, 2 kg box and 5 kg box). Stock is tracked separately per SKU.
                    </p>
                  </div>
                  <button type="button" className="btn btn-outline btn-sm" onClick={addNewVarietyPackRow}>
                    <Plus size={14} aria-hidden="true" />
                    Add another pack
                  </button>
                </div>

                {newVariety.packs.map((packRow, idx) => (
                  <div
                    key={idx}
                    className="mc-action-box"
                    style={{ marginBottom: 12 }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <strong style={{ fontSize: '0.9rem', color: 'var(--green)' }}>Pack #{idx + 1}</strong>
                      {newVariety.packs.length > 1 ? (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => removeNewVarietyPackRow(idx)}
                          aria-label={`Remove pack ${idx + 1}`}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                          Remove
                        </button>
                      ) : null}
                    </div>

                    <div className="form-grid">
                      <div className="field">
                        <label htmlFor={`nv-pack-${idx}-sku`}>SKU (Pack #{idx + 1})</label>
                        <input
                          id={`nv-pack-${idx}-sku`}
                          maxLength={64}
                          placeholder="e.g., ALP-2KG"
                          value={packRow.sku}
                          onChange={(e) => updateNewVarietyPack(idx, 'sku', e.target.value)}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor={`nv-pack-${idx}-label`}>Pack label (Pack #{idx + 1})</label>
                        <input
                          id={`nv-pack-${idx}-label`}
                          maxLength={80}
                          placeholder="e.g., 2 kg box"
                          value={packRow.label}
                          onChange={(e) => updateNewVarietyPack(idx, 'label', e.target.value)}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor={`nv-pack-${idx}-weight`}>Weight in grams (Pack #{idx + 1})</label>
                        <input
                          id={`nv-pack-${idx}-weight`}
                          type="number"
                          min={1}
                          step={1}
                          placeholder="e.g., 2000 for 2 kg"
                          value={packRow.weight_grams}
                          onChange={(e) => updateNewVarietyPack(idx, 'weight_grams', e.target.value)}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor={`nv-pack-${idx}-price`}>Price in ₹ (Pack #{idx + 1})</label>
                        <input
                          id={`nv-pack-${idx}-price`}
                          type="number"
                          min={0.01}
                          step={0.01}
                          placeholder="e.g., 450"
                          value={packRow.price_inr}
                          onChange={(e) => updateNewVarietyPack(idx, 'price_inr', e.target.value)}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor={`nv-pack-${idx}-stock`}>Stock boxes (Pack #{idx + 1})</label>
                        <input
                          id={`nv-pack-${idx}-stock`}
                          type="number"
                          min={0}
                          step={1}
                          placeholder="e.g., 12"
                          value={packRow.available_stock}
                          onChange={(e) => updateNewVarietyPack(idx, 'available_stock', e.target.value)}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor={`nv-pack-${idx}-max`}>Max per order (optional)</label>
                        <input
                          id={`nv-pack-${idx}-max`}
                          type="number"
                          min={1}
                          step={1}
                          placeholder="e.g., 10"
                          value={packRow.max_per_order}
                          onChange={(e) => updateNewVarietyPack(idx, 'max_per_order', e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: 14 }}>
                <button type="submit" className="btn btn-primary" disabled={creatingVariety}>
                  {creatingVariety ? 'Creating variety…' : 'Create variety'}
                </button>
              </div>
            </form>
          ) : null}

          {varieties
            .filter((v) =>
              visibilityFilter === 'hidden'
                ? v.is_archived
                : visibilityFilter === 'visible'
                  ? !v.is_archived
                  : true
            )
            .map((v) => (
            <section
              key={v.id}
              className="mc-card"
              style={v.is_archived ? { borderStyle: 'dashed', opacity: 0.85, background: '#FAF6EE' } : undefined}
            >
              <div className="mc-card-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  {v.image_url ? (
                    <img src={v.image_url} alt={v.name} style={{ width: 64, height: 48, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--border)' }} />
                  ) : null}
                  <div>
                    <h2 style={{ marginBottom: 2 }}>{v.name}</h2>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {v.is_archived ? (
                        <span className="badge badge-danger">Hidden from customers</span>
                      ) : (
                        <span className={`badge ${v.is_available ? 'badge-green' : 'badge-muted'}`}>
                          {v.is_available ? 'Available' : 'Paused'}
                        </span>
                      )}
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
                  {!v.is_archived ? (
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => toggleVariety(v)}>
                      {v.is_available ? 'Pause variety' : 'Mark available'}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => toggleVarietyHidden(v)}
                  >
                    {v.is_archived ? <Eye size={14} aria-hidden="true" /> : <EyeOff size={14} aria-hidden="true" />}
                    {v.is_archived ? 'Show variety' : 'Hide variety'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ color: 'var(--danger)' }}
                    onClick={() => handleDeleteVariety(v)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    Delete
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
                    <tr><th>SKU</th><th>Pack</th><th>Weight</th><th>Price (₹)</th><th>Stock (boxes)</th><th>Active</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    {v.packs.length === 0 ? (
                      <tr>
                        <td colSpan={7} style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
                          No packs added yet — click <strong>Add pack</strong> above to set SKU, weight, price, and box stock.
                        </td>
                      </tr>
                    ) : null}
                    {v.packs.map((p) => {
                      const d = packDrafts[p.id] || { price_inr: p.price_inr, available_stock: String(p.available_stock), is_active: p.is_active }
                      return (
                        <tr key={p.id} style={p.is_archived ? { opacity: 0.65 } : undefined}>
                          <td style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                            {p.sku}
                            {p.is_archived ? (
                              <div>
                                <span className="badge badge-danger" style={{ marginTop: 4 }}>Hidden</span>
                              </div>
                            ) : null}
                          </td>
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
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                              <button type="button" className="btn btn-primary btn-sm" onClick={() => savePack(p.id)}>
                                <Save size={14} aria-hidden="true" />
                                Save
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={() => togglePackHidden(p)}
                                aria-label={`${p.is_archived ? 'Show' : 'Hide'} pack ${p.sku}`}
                                title={p.is_archived ? 'Show to customers' : 'Hide from customers'}
                              >
                                {p.is_archived ? <Eye size={14} aria-hidden="true" /> : <EyeOff size={14} aria-hidden="true" />}
                                {p.is_archived ? 'Show' : 'Hide'}
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                style={{ color: 'var(--danger)' }}
                                onClick={() => handleDeletePack(p)}
                                aria-label={`Delete pack ${p.sku}`}
                                title="Delete pack"
                              >
                                <Trash2 size={14} aria-hidden="true" />
                              </button>
                            </div>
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
