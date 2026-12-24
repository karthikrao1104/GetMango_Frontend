import { PlusCircle, Search, ShieldCheck } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { manageApi } from '../../api/client.js'
import { PasswordInput } from '../../components/PasswordInput.jsx'

const PERM_OPTIONS = [
  { key: 'can_adjust_order_price', label: 'Adjust agreed COD total' },
  { key: 'can_collect_cod', label: 'Record COD cash collected' },
  { key: 'can_restock_failed_delivery', label: 'Restock failed deliveries' },
  { key: 'can_view_customers', label: 'View customers list' },
  { key: 'can_manage_catalog', label: 'Manage catalog, stock & PINs' },
]

const EMPTY_FORM = {
  full_name: '',
  email: '',
  default_phone: '',
  password: '',
  password_confirm: '',
  can_adjust_order_price: true,
  can_collect_cod: true,
  can_restock_failed_delivery: false,
  can_view_customers: true,
  can_manage_catalog: true,
}

export function ManageTeamPage() {
  const [role, setRole] = useState('ALL')
  const [q, setQ] = useState('')
  const [users, setUsers] = useState([])
  const [counts, setCounts] = useState({})
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formErr, setFormErr] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [creating, setCreating] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await manageApi.listTeam({ role, q })
      setUsers(data?.results || [])
      setCounts(data?.counts || {})
    } catch (err) {
      setError(err?.message || 'Unable to load users.')
    } finally {
      setLoading(false)
    }
  }, [role, q])

  useEffect(() => {
    const t = window.setTimeout(() => load(), 150)
    return () => window.clearTimeout(t)
  }, [load])

  const handleCreate = async (e) => {
    e.preventDefault()
    setFormErr('')
    setFieldErrors({})
    setNotice('')
    if (form.password !== form.password_confirm) {
      setFieldErrors({ password_confirm: 'Passwords do not match.' })
      return
    }
    setCreating(true)
    try {
      const res = await manageApi.createManager(form)
      setNotice(res.detail || 'Manager account created.')
      setForm(EMPTY_FORM)
      setShowCreate(false)
      load()
    } catch (err) {
      const mapped = {}
      if (err?.fields) {
        Object.entries(err.fields).forEach(([k, v]) => {
          mapped[k] = Array.isArray(v) ? v.join(' ') : String(v)
        })
      }
      setFieldErrors(mapped)
      setFormErr(mapped.email || err?.message || 'Could not create manager account.')
    } finally {
      setCreating(false)
    }
  }

  const toggleFlag = async (u, key) => {
    setError('')
    setNotice('')
    try {
      await manageApi.updateTeamUser(u.id, { [key]: !u[key] })
      setNotice(`Updated access for ${u.email}.`)
      load()
    } catch (err) {
      setError(err?.message || 'Could not update permissions.')
    }
  }

  const toggleActive = async (u) => {
    setError('')
    setNotice('')
    try {
      await manageApi.updateTeamUser(u.id, { is_active: !u.is_active })
      setNotice(`${u.email} ${u.is_active ? 'disabled' : 're-enabled'}.`)
      load()
    } catch (err) {
      setError(err?.message || 'Could not change account status.')
    }
  }

  return (
    <div>
      <div className="mc-header">
        <div>
          <h1>Managers &amp; Users</h1>
          <p>
            Only Super Admin can create manager accounts and choose their access. Both customers and managers sign in on the same <strong>/login</strong> page — emails never collide.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowCreate((p) => !p)}>
          <PlusCircle size={18} aria-hidden="true" />
          {showCreate ? 'Close form' : 'Create manager account'}
        </button>
      </div>

      {notice ? <div className="alert alert-success">{notice}</div> : null}
      {error ? <div className="alert alert-error">{error}</div> : null}

      {showCreate ? (
        <form onSubmit={handleCreate} className="mc-card">
          <div className="mc-card-head">
            <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShieldCheck size={20} aria-hidden="true" />
              New Manager Account
            </h2>
          </div>
          <p className="field-hint" style={{ marginBottom: 14 }}>
            Use a dedicated email separate from any customer account. Once created, they enter this email and password on the regular <strong>/login</strong> page and land automatically in the Manager Console.
          </p>

          {formErr ? <div className="alert alert-error">{formErr}</div> : null}

          <div className="form-grid">
            <div className="field">
              <label htmlFor="tm-name">Full name *</label>
              <input id="tm-name" required value={form.full_name} onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))} />
              {fieldErrors.full_name ? <span className="field-error">{fieldErrors.full_name}</span> : null}
            </div>
            <div className="field">
              <label htmlFor="tm-email">Manager email *</label>
              <input id="tm-email" type="email" required value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
              {fieldErrors.email ? <span className="field-error">{fieldErrors.email}</span> : null}
            </div>
            <div className="field">
              <label htmlFor="tm-phone">Mobile number (optional)</label>
              <input id="tm-phone" type="tel" placeholder="+91 98765 43210" value={form.default_phone} onChange={(e) => setForm((p) => ({ ...p, default_phone: e.target.value }))} />
            </div>
            <div />
            <div className="field">
              <label htmlFor="tm-pw">Password *</label>
              <PasswordInput id="tm-pw" name="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} error={fieldErrors.password} />
              {fieldErrors.password ? <span className="field-error">{fieldErrors.password}</span> : null}
            </div>
            <div className="field">
              <label htmlFor="tm-pw2">Confirm password *</label>
              <PasswordInput id="tm-pw2" name="password_confirm" autoComplete="new-password" value={form.password_confirm} onChange={(e) => setForm((p) => ({ ...p, password_confirm: e.target.value }))} error={fieldErrors.password_confirm} />
              {fieldErrors.password_confirm ? <span className="field-error">{fieldErrors.password_confirm}</span> : null}
            </div>

            <div className="form-full">
              <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: 8 }}>Manager Access Permissions (Orders &amp; Call Queue included)</div>
              <div className="mc-perm-grid">
                {PERM_OPTIONS.map((opt) => (
                  <label key={opt.key} className="mc-perm-item">
                    <input
                      type="checkbox"
                      checked={Boolean(form[opt.key])}
                      onChange={(e) => setForm((p) => ({ ...p, [opt.key]: e.target.checked }))}
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="form-full">
              <button type="submit" className="btn btn-primary" disabled={creating}>
                {creating ? 'Creating manager…' : 'Create manager account'}
              </button>
            </div>
          </div>
        </form>
      ) : null}

      <div className="mc-tabs">
        {[
          ['ALL', 'All'],
          ['ADMIN', 'Super Admins'],
          ['MANAGER', 'Managers'],
          ['CUSTOMER', 'Customers'],
          ['DISABLED', 'Disabled'],
        ].map(([k, label]) => (
          <button key={k} type="button" className={`mc-tab ${role === k ? 'active' : ''}`} onClick={() => setRole(k)}>
            {label} <span>{counts[k] ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="mc-toolbar">
        <div className="mc-search">
          <Search size={17} className="mc-search-icon" aria-hidden="true" />
          <input type="search" placeholder="Search email, name, or phone…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      <div className="mc-card">
        {loading ? (
          <div className="skeleton" style={{ height: 220 }} />
        ) : users.length === 0 ? (
          <p style={{ color: 'var(--muted)', margin: 0 }}>No accounts match this filter.</p>
        ) : (
          <div className="mc-table-wrap">
            <table className="mc-table">
              <thead>
                <tr>
                  <th>Role</th>
                  <th>Account</th>
                  <th>Orders</th>
                  <th>Manager Access</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <span className={`badge ${u.is_superuser ? 'badge-dark' : u.is_staff ? 'badge-green' : 'badge-muted'}`}>
                        {u.is_superuser ? 'Super Admin' : u.is_staff ? 'Manager' : 'Customer'}
                      </span>
                    </td>
                    <td>
                      <strong>{u.full_name}</strong>
                      <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>{u.email}</div>
                    </td>
                    <td>{u.order_count}</td>
                    <td>
                      {u.is_superuser ? (
                        <span style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>Full access</span>
                      ) : u.is_staff ? (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                          {PERM_OPTIONS.map((opt) => (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() => toggleFlag(u, opt.key)}
                              className={`badge ${u[opt.key] ? 'badge-green' : 'badge-muted'}`}
                              style={{ border: 0, cursor: 'pointer' }}
                              title="Click to toggle"
                            >
                              {u[opt.key] ? '✓ ' : '✕ '}
                              {opt.label.replace('Record ', '').replace('Manage ', '').replace('View ', '')}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>Storefront only</span>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${u.is_active ? 'badge-green' : 'badge-danger'}`}>
                        {u.is_active ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td>
                      {!u.is_superuser ? (
                        <button
                          type="button"
                          className={`btn btn-sm ${u.is_active ? 'btn-danger' : 'btn-green'}`}
                          onClick={() => toggleActive(u)}
                        >
                          {u.is_active ? 'Disable' : 'Enable'}
                        </button>
                      ) : (
                        <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>Protected</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
