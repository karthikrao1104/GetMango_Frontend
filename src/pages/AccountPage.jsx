import { LogOut, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { accountApi } from '../api/client.js'
import { ROUTES } from '../config/siteConfig.js'
import { useAuth } from '../context/AuthContext.jsx'

const EMPTY_ADDR = {
  label: '',
  recipient_name: '',
  phone: '',
  address_line1: '',
  locality: '',
  landmark: '',
  city: '',
  state: '',
  pincode: '',
  delivery_note: '',
  is_default: false,
}

export function AccountPage() {
  const navigate = useNavigate()
  const { user, updateProfile, logout } = useAuth()

  const [fullName, setFullName] = useState(user?.full_name || '')
  const [defaultPhone, setDefaultPhone] = useState(user?.default_phone || '')
  const [profileMsg, setProfileMsg] = useState('')
  const [profileErr, setProfileErr] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)

  const [addresses, setAddresses] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [addrForm, setAddrForm] = useState(EMPTY_ADDR)
  const [addrErr, setAddrErr] = useState('')

  useEffect(() => {
    setFullName(user?.full_name || '')
    setDefaultPhone(user?.default_phone || '')
  }, [user?.full_name, user?.default_phone])

  const loadAddresses = () => {
    accountApi
      .listAddresses()
      .then((list) => setAddresses(Array.isArray(list) ? list : []))
      .catch(() => {})
  }

  useEffect(() => {
    loadAddresses()
  }, [])

  const handleProfileSubmit = async (e) => {
    e.preventDefault()
    setProfileMsg('')
    setProfileErr('')
    setSavingProfile(true)
    try {
      await updateProfile({ full_name: fullName, default_phone: defaultPhone })
      setProfileMsg('Profile saved.')
    } catch (err) {
      setProfileErr(err?.message || 'Could not update profile.')
    } finally {
      setSavingProfile(false)
    }
  }

  const handleAddressSubmit = async (e) => {
    e.preventDefault()
    setAddrErr('')
    try {
      if (editingId) {
        await accountApi.updateAddress(editingId, addrForm)
      } else {
        await accountApi.createAddress(addrForm)
      }
      setShowForm(false)
      setEditingId(null)
      setAddrForm(EMPTY_ADDR)
      loadAddresses()
    } catch (err) {
      setAddrErr(err?.message || 'Could not save address. Please check the fields.')
    }
  }

  const handleDeleteAddress = async (id) => {
    try {
      await accountApi.deleteAddress(id)
      loadAddresses()
    } catch {
      setAddrErr('Could not remove address.')
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate(ROUTES.home)
  }

  return (
    <div className="container section" style={{ maxWidth: 920 }}>
      <div className="section-head">
        <div>
          <h1>My account</h1>
          <p className="section-sub">{user?.email}</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link to={ROUTES.orders} className="btn btn-outline btn-sm">
            My Orders
          </Link>
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
            <LogOut size={16} aria-hidden="true" />
            Sign out
          </button>
        </div>
      </div>

      <div className="panel" style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: '1.3rem' }}>Profile</h2>
        {profileMsg ? <div className="alert alert-success">{profileMsg}</div> : null}
        {profileErr ? <div className="alert alert-error">{profileErr}</div> : null}
        <form onSubmit={handleProfileSubmit} className="form-grid">
          <div className="field">
            <label htmlFor="acc-email">Email address</label>
            <input id="acc-email" type="email" value={user?.email || ''} disabled />
            <span className="field-hint">Your sign-in email cannot be changed online to protect account ownership.</span>
          </div>
          <div className="field">
            <label htmlFor="acc-name">Full name</label>
            <input
              id="acc-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="acc-phone">Default Indian mobile (optional)</label>
            <input
              id="acc-phone"
              type="tel"
              placeholder="+91 98765 43210"
              value={defaultPhone}
              onChange={(e) => setDefaultPhone(e.target.value)}
            />
          </div>
          <div className="field" style={{ justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" disabled={savingProfile}>
              {savingProfile ? 'Saving…' : 'Save profile'}
            </button>
          </div>
        </form>
      </div>

      <div className="panel">
        <div className="section-head" style={{ marginBottom: 14 }}>
          <h2 style={{ fontSize: '1.3rem', marginBottom: 0 }}>Saved addresses</h2>
          <button
            type="button"
            className="btn btn-green btn-sm"
            onClick={() => {
              setEditingId(null)
              setAddrForm({
                ...EMPTY_ADDR,
                recipient_name: user?.full_name || '',
                phone: user?.default_phone || '',
                is_default: addresses.length === 0,
              })
              setShowForm(true)
              setAddrErr('')
            }}
          >
            <Plus size={16} aria-hidden="true" />
            Add address
          </button>
        </div>

        {addrErr ? <div className="alert alert-error">{addrErr}</div> : null}

        {showForm ? (
          <form onSubmit={handleAddressSubmit} className="panel-soft form-grid" style={{ marginBottom: 18 }}>
            <div className="field">
              <label htmlFor="addr-label">Label (optional)</label>
              <input
                id="addr-label"
                placeholder="Home"
                value={addrForm.label}
                onChange={(e) => setAddrForm((p) => ({ ...p, label: e.target.value }))}
              />
            </div>
            <div className="field">
              <label htmlFor="addr-name">Recipient name *</label>
              <input
                id="addr-name"
                required
                value={addrForm.recipient_name}
                onChange={(e) => setAddrForm((p) => ({ ...p, recipient_name: e.target.value }))}
              />
            </div>
            <div className="field">
              <label htmlFor="addr-phone">Mobile number *</label>
              <input
                id="addr-phone"
                type="tel"
                required
                value={addrForm.phone}
                onChange={(e) => setAddrForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
            <div className="field">
              <label htmlFor="addr-pin">6-digit PIN code *</label>
              <input
                id="addr-pin"
                required
                maxLength={6}
                value={addrForm.pincode}
                onChange={(e) => setAddrForm((p) => ({ ...p, pincode: e.target.value }))}
              />
            </div>
            <div className="field form-full">
              <label htmlFor="addr-line1">House / flat / street *</label>
              <input
                id="addr-line1"
                required
                value={addrForm.address_line1}
                onChange={(e) => setAddrForm((p) => ({ ...p, address_line1: e.target.value }))}
              />
            </div>
            <div className="field">
              <label htmlFor="addr-locality">Village / locality *</label>
              <input
                id="addr-locality"
                required
                value={addrForm.locality}
                onChange={(e) => setAddrForm((p) => ({ ...p, locality: e.target.value }))}
              />
            </div>
            <div className="field">
              <label htmlFor="addr-landmark">Landmark (optional)</label>
              <input
                id="addr-landmark"
                value={addrForm.landmark}
                onChange={(e) => setAddrForm((p) => ({ ...p, landmark: e.target.value }))}
              />
            </div>
            <div className="field">
              <label htmlFor="addr-city">City / district *</label>
              <input
                id="addr-city"
                required
                value={addrForm.city}
                onChange={(e) => setAddrForm((p) => ({ ...p, city: e.target.value }))}
              />
            </div>
            <div className="field">
              <label htmlFor="addr-state">State *</label>
              <input
                id="addr-state"
                required
                value={addrForm.state}
                onChange={(e) => setAddrForm((p) => ({ ...p, state: e.target.value }))}
              />
            </div>
            <div className="form-full">
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="checkbox"
                  checked={addrForm.is_default}
                  onChange={(e) => setAddrForm((p) => ({ ...p, is_default: e.target.checked }))}
                />
                Use as default checkout address
              </label>
            </div>
            <div className="form-full" style={{ display: 'flex', gap: 10 }}>
              <button type="submit" className="btn btn-primary btn-sm">
                {editingId ? 'Update address' : 'Save address'}
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowForm(false)}>
                Cancel
              </button>
            </div>
          </form>
        ) : null}

        {addresses.length === 0 ? (
          <p style={{ color: 'var(--muted)', marginBottom: 0 }}>No saved addresses yet.</p>
        ) : (
          <div className="address-grid">
            {addresses.map((addr) => (
              <div key={addr.id} className={`address-card ${addr.is_default ? 'selected' : ''}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{addr.label || addr.recipient_name}</strong>
                  {addr.is_default ? <span className="badge badge-green">Default</span> : null}
                </div>
                <span style={{ fontSize: '0.9rem' }}>{addr.recipient_name}</span>
                <span style={{ fontSize: '0.86rem', color: 'var(--muted)' }}>
                  {addr.address_line1}, {addr.locality}
                  {addr.landmark ? `, Near ${addr.landmark}` : ''}, {addr.city}, {addr.state} - {addr.pincode}
                </span>
                <span style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--green)' }}>{addr.phone}</span>
                <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      setEditingId(addr.id)
                      setAddrForm({ ...addr })
                      setShowForm(true)
                      setAddrErr('')
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleDeleteAddress(addr.id)}
                    aria-label={`Delete address ${addr.label || addr.recipient_name}`}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
