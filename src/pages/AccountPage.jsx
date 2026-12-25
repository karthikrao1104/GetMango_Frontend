import { LogOut, Mail, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { accountApi, authApi } from '../api/client.js'
import { PasswordInput } from '../components/PasswordInput.jsx'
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

  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [pwMsg, setPwMsg] = useState('')
  const [pwErr, setPwErr] = useState('')
  const [pwFieldErrors, setPwFieldErrors] = useState({})
  const [savingPw, setSavingPw] = useState(false)
  const [sendingResetLink, setSendingResetLink] = useState(false)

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

  const handleChangePassword = async (e) => {
    e.preventDefault()
    if (savingPw) return
    setPwMsg('')
    setPwErr('')
    setPwFieldErrors({})
    if (newPassword !== confirmPassword) {
      setPwFieldErrors({ new_password_confirm: 'New passwords do not match.' })
      return
    }
    setSavingPw(true)
    try {
      const res = await authApi.changePassword({
        old_password: oldPassword,
        new_password: newPassword,
        new_password_confirm: confirmPassword,
      })
      setOldPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPwMsg(res?.detail || 'Your password has been updated.')
    } catch (err) {
      const mapped = {}
      if (err?.fields) {
        Object.entries(err.fields).forEach(([k, v]) => {
          mapped[k] = Array.isArray(v) ? v.join(' ') : String(v)
        })
      }
      setPwFieldErrors(mapped)
      setPwErr(
        mapped.old_password ||
          mapped.new_password ||
          mapped.new_password_confirm ||
          err?.message ||
          'Could not change your password.'
      )
    } finally {
      setSavingPw(false)
    }
  }

  const handleSendPasswordLink = async () => {
    if (sendingResetLink || !user?.email) return
    setPwMsg('')
    setPwErr('')
    setPwFieldErrors({})
    setSendingResetLink(true)
    try {
      const res = await authApi.requestPasswordReset(user.email)
      setPwMsg(
        res?.detail ||
          `We sent a password reset link to ${user.email}. Check your inbox (or backend/sent_emails locally).`
      )
    } catch (err) {
      setPwErr(err?.message || 'Could not send a password link right now.')
    } finally {
      setSendingResetLink(false)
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

      <div className="panel" style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: '1.3rem' }}>Password &amp; Security</h2>
        {pwMsg ? <div className="alert alert-success" role="status">{pwMsg}</div> : null}
        {pwErr ? <div className="alert alert-error" role="alert">{pwErr}</div> : null}

        {user?.has_usable_password === false ? (
          <div>
            <p style={{ color: 'var(--muted)', marginBottom: 14 }}>
              You signed in with Google (<strong>{user?.email}</strong>) and don&rsquo;t have a Get Mango password set yet. We can email a secure link to set or change your password.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              disabled={sendingResetLink}
              onClick={handleSendPasswordLink}
            >
              <Mail size={16} aria-hidden="true" />
              {sendingResetLink ? 'Sending link…' : 'Send password link to email'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleChangePassword} className="form-grid">
            <div className="field form-full">
              <label htmlFor="acc-old-pw">Current password</label>
              <PasswordInput
                id="acc-old-pw"
                name="old_password"
                autoComplete="current-password"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                error={pwFieldErrors.old_password}
              />
              {pwFieldErrors.old_password ? <span className="field-error">{pwFieldErrors.old_password}</span> : null}
            </div>
            <div className="field">
              <label htmlFor="acc-new-pw">New password</label>
              <PasswordInput
                id="acc-new-pw"
                name="new_password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                error={pwFieldErrors.new_password}
              />
              <span className="field-hint">At least 4 characters.</span>
              {pwFieldErrors.new_password ? <span className="field-error">{pwFieldErrors.new_password}</span> : null}
            </div>
            <div className="field">
              <label htmlFor="acc-confirm-pw">Confirm new password</label>
              <PasswordInput
                id="acc-confirm-pw"
                name="new_password_confirm"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                error={pwFieldErrors.new_password_confirm}
              />
              {pwFieldErrors.new_password_confirm ? (
                <span className="field-error">{pwFieldErrors.new_password_confirm}</span>
              ) : null}
            </div>
            <div className="form-full" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
              <button type="submit" className="btn btn-primary" disabled={savingPw}>
                {savingPw ? 'Updating password…' : 'Change password'}
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={sendingResetLink}
                onClick={handleSendPasswordLink}
              >
                <Mail size={15} aria-hidden="true" />
                {sendingResetLink ? 'Sending…' : 'Email me a reset link instead'}
              </button>
            </div>
          </form>
        )}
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
              <label htmlFor="addr-name">Recipient name (optional)</label>
              <input
                id="addr-name"
                value={addrForm.recipient_name}
                onChange={(e) => setAddrForm((p) => ({ ...p, recipient_name: e.target.value }))}
              />
            </div>
            <div className="field">
              <label htmlFor="addr-phone">Mobile number (optional)</label>
              <input
                id="addr-phone"
                type="tel"
                value={addrForm.phone}
                onChange={(e) => setAddrForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
            <div className="field">
              <label htmlFor="addr-pin">6-digit PIN code (optional)</label>
              <input
                id="addr-pin"
                maxLength={6}
                value={addrForm.pincode}
                onChange={(e) => setAddrForm((p) => ({ ...p, pincode: e.target.value }))}
              />
            </div>
            <div className="field form-full">
              <label htmlFor="addr-line1">House / flat / street (optional)</label>
              <input
                id="addr-line1"
                value={addrForm.address_line1}
                onChange={(e) => setAddrForm((p) => ({ ...p, address_line1: e.target.value }))}
              />
            </div>
            <div className="field">
              <label htmlFor="addr-locality">Village / locality (optional)</label>
              <input
                id="addr-locality"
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
              <label htmlFor="addr-city">City / district (optional)</label>
              <input
                id="addr-city"
                value={addrForm.city}
                onChange={(e) => setAddrForm((p) => ({ ...p, city: e.target.value }))}
              />
            </div>
            <div className="field">
              <label htmlFor="addr-state">State (optional)</label>
              <input
                id="addr-state"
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
