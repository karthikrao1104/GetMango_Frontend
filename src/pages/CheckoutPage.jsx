import { CheckCircle2, PhoneCall, RefreshCw, ShieldCheck } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { accountApi, catalogApi, checkoutApi } from '../api/client.js'
import { CHECKOUT_ATTEMPT_KEY, ROUTES } from '../config/siteConfig.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useCart } from '../context/CartContext.jsx'
import { useStore } from '../context/StoreContext.jsx'
import { formatINR, generateClientKey, validateIndianMobile, validatePincode } from '../lib/format.js'

const EMPTY_FORM = {
  recipient_name: '',
  phone: '',
  address_line1: '',
  locality: '',
  landmark: '',
  city: '',
  state: '',
  pincode: '',
  delivery_note: '',
}

function getOrCreateAttemptKey(signature) {
  try {
    const raw = window.sessionStorage.getItem(CHECKOUT_ATTEMPT_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed?.key && parsed?.signature === signature) {
        return parsed.key
      }
    }
    const freshKey = generateClientKey('chk')
    window.sessionStorage.setItem(CHECKOUT_ATTEMPT_KEY, JSON.stringify({ key: freshKey, signature }))
    return freshKey
  } catch {
    return generateClientKey('chk')
  }
}

function readStoredAttemptKey() {
  try {
    const raw = window.sessionStorage.getItem(CHECKOUT_ATTEMPT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed?.key || null
  } catch {
    return null
  }
}

function clearAttemptKey() {
  try {
    window.sessionStorage.removeItem(CHECKOUT_ATTEMPT_KEY)
  } catch {
    // ignore
  }
}

export function CheckoutPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { settings, ordersPaused, refreshSettings } = useStore()
  const { cart, loading: cartLoading, buyNowItem, clearBuyNowItem, refreshCart } = useCart()

  const isBuyNowMode = searchParams.get('mode') === 'buy-now' && Boolean(buyNowItem)

  const checkoutItems = useMemo(() => {
    if (isBuyNowMode) {
      return [{ pack_id: buyNowItem.pack_id, quantity: buyNowItem.quantity }]
    }
    return (cart.items || []).map((i) => ({ pack_id: i.pack_id, quantity: i.quantity }))
  }, [isBuyNowMode, buyNowItem, cart.items])

  const [addresses, setAddresses] = useState([])
  const [selectedAddressId, setSelectedAddressId] = useState(null)
  const [form, setForm] = useState(() => ({
    ...EMPTY_FORM,
    recipient_name: user?.full_name || '',
    phone: user?.default_phone || '',
  }))
  const [saveAddress, setSaveAddress] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [pincodeStatus, setPincodeStatus] = useState(null)
  const [quote, setQuote] = useState(null)
  const [quoteLoading, setQuoteLoading] = useState(false)
  const [quoteError, setQuoteError] = useState('')
  const [priceChangedNotice, setPriceChangedNotice] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [recoverableKey, setRecoverableKey] = useState(() => readStoredAttemptKey())
  const [recovering, setRecovering] = useState(false)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  // Load saved addresses once
  useEffect(() => {
    let active = true
    accountApi
      .listAddresses()
      .then((list) => {
        if (!active || !Array.isArray(list)) return
        setAddresses(list)
        const def = list.find((a) => a.is_default) || list[0]
        if (def) {
          setSelectedAddressId(def.id)
          setForm({
            recipient_name: def.recipient_name,
            phone: def.phone,
            address_line1: def.address_line1,
            locality: def.locality,
            landmark: def.landmark || '',
            city: def.city,
            state: def.state,
            pincode: def.pincode,
            delivery_note: def.delivery_note || '',
          })
        } else {
          setForm((prev) => ({
            ...prev,
            recipient_name: prev.recipient_name || user?.full_name || '',
            phone: prev.phone || user?.default_phone || '',
          }))
        }
      })
      .catch(() => {
        // non-blocking
      })
    return () => {
      active = false
    }
  }, [user?.full_name, user?.default_phone])

  const applySavedAddress = (addr) => {
    setSelectedAddressId(addr.id)
    setForm({
      recipient_name: addr.recipient_name,
      phone: addr.phone,
      address_line1: addr.address_line1,
      locality: addr.locality,
      landmark: addr.landmark || '',
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
      delivery_note: addr.delivery_note || '',
    })
    setFieldErrors({})
    setFormError('')
    setPriceChangedNotice(false)
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    setFieldErrors((prev) => (prev[name] ? { ...prev, [name]: '' } : prev))
    if (name === 'pincode') {
      setPriceChangedNotice(false)
    }
  }

  const requestQuote = useCallback(
    async (pinValue) => {
      if (!checkoutItems.length) {
        setQuote(null)
        setPincodeStatus(null)
        setQuoteError('')
        return
      }
      const rawPin = (pinValue || '').replace(/\s+/g, '')
      if (!rawPin) {
        setPincodeStatus(null)
        setQuoteLoading(true)
        setQuoteError('')
        try {
          const q = await checkoutApi.quote(checkoutItems, '')
          if (!mountedRef.current) return
          setQuote(q)
          setQuoteError('')
        } catch (err) {
          if (!mountedRef.current) return
          setQuote(null)
          if (err?.code === 'ordering_closed') {
            refreshSettings().catch(() => {})
          }
          setQuoteError(err?.message || 'Unable to compute your order estimate right now.')
        } finally {
          if (mountedRef.current) setQuoteLoading(false)
        }
        return
      }
      const pinCheck = validatePincode(rawPin)
      if (!pinCheck.valid) {
        setQuote(null)
        setPincodeStatus(null)
        setQuoteError('')
        return
      }
      setQuoteLoading(true)
      setQuoteError('')
      try {
        const pinInfo = await catalogApi.checkPincode(pinCheck.normalized)
        if (!mountedRef.current) return
        setPincodeStatus(pinInfo)
        if (!pinInfo.serviceable) {
          setQuote(null)
          setQuoteError(pinInfo.detail || `We do not currently deliver to PIN code ${pinCheck.normalized}.`)
          return
        }
        const q = await checkoutApi.quote(checkoutItems, pinCheck.normalized)
        if (!mountedRef.current) return
        setQuote(q)
        setQuoteError('')
      } catch (err) {
        if (!mountedRef.current) return
        setQuote(null)
        if (err?.code === 'ordering_closed') {
          refreshSettings().catch(() => {})
        }
        setQuoteError(err?.message || 'Unable to compute your order estimate right now.')
      } finally {
        if (mountedRef.current) setQuoteLoading(false)
      }
    },
    [checkoutItems, refreshSettings]
  )

  // Refresh server quote whenever checkout items or PIN code changes (blank PIN quotes immediately)
  useEffect(() => {
    const pinClean = (form.pincode || '').replace(/\s+/g, '')
    if (checkoutItems.length > 0 && (pinClean === '' || pinClean.length === 6)) {
      const timer = window.setTimeout(() => {
        requestQuote(pinClean)
      }, pinClean === '' ? 0 : 250)
      return () => window.clearTimeout(timer)
    }
    setQuote(null)
    setPincodeStatus(null)
    return undefined
  }, [form.pincode, checkoutItems, requestQuote])

  const attemptRecovery = async () => {
    if (!recoverableKey) return
    setRecovering(true)
    setFormError('')
    try {
      const res = await checkoutApi.recoverAttempt(recoverableKey)
      if (res?.found && res?.order?.reference) {
        clearAttemptKey()
        if (isBuyNowMode) clearBuyNowItem()
        await refreshCart().catch(() => {})
        navigate(ROUTES.orderDetail(res.order.reference), { replace: true })
      } else {
        setFormError('No saved order was found for the previous attempt. You can safely review and place your order.')
      }
    } catch (err) {
      if (err?.status === 404) {
        clearAttemptKey()
        setRecoverableKey(null)
        setFormError('No saved order was found for the previous attempt. You can safely place your order now.')
      } else {
        setFormError(err?.message || 'Could not check previous order status right now.')
      }
    } finally {
      setRecovering(false)
    }
  }

  const validateClient = () => {
    const errors = {}
    let normalizedPhone = ''
    if (form.phone.trim()) {
      const phoneCheck = validateIndianMobile(form.phone)
      if (!phoneCheck.valid) errors.phone = phoneCheck.error
      else normalizedPhone = phoneCheck.normalized
    }
    let normalizedPin = ''
    if (form.pincode.trim()) {
      const pinCheck = validatePincode(form.pincode)
      if (!pinCheck.valid) errors.pincode = pinCheck.error
      else normalizedPin = pinCheck.normalized
    }
    if (form.delivery_note.trim().length > 300) errors.delivery_note = 'Keep the note within 300 characters.'
    setFieldErrors(errors)
    return { ok: Object.keys(errors).length === 0, phone: normalizedPhone, pincode: normalizedPin }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting) return
    setFormError('')
    setPriceChangedNotice(false)

    if (ordersPaused) {
      setFormError('Orders are currently paused. Please check back when the harvest opens.')
      return
    }
    if (!checkoutItems.length) {
      setFormError('Add at least one mango pack before placing an order.')
      return
    }

    const validation = validateClient()
    if (!validation.ok) {
      setFormError('Please fix the highlighted delivery fields.')
      return
    }

    if (!quote?.quote_token) {
      setFormError(quoteError || 'Wait for the server order estimate before placing your order.')
      return
    }

    const deliveryPayload = {
      recipient_name: form.recipient_name.trim(),
      phone: validation.phone,
      address_line1: form.address_line1.trim(),
      locality: form.locality.trim(),
      landmark: form.landmark.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      pincode: validation.pincode,
      delivery_note: form.delivery_note.trim(),
    }

    const signature = JSON.stringify({
      items: checkoutItems.map((i) => [i.pack_id, i.quantity]).sort((a, b) => a[0] - b[0]),
      delivery: deliveryPayload,
    })
    const idempotencyKey = getOrCreateAttemptKey(signature)
    setRecoverableKey(idempotencyKey)

    setSubmitting(true)
    try {
      const data = await checkoutApi.placeOrder({
        idempotency_key: idempotencyKey,
        quote_token: quote.quote_token,
        items: checkoutItems,
        delivery: deliveryPayload,
        // Buy now still removes only that pack if present; unrelated cart items stay untouched!
        clear_from_cart: !isBuyNowMode,
      })

      if (saveAddress && !selectedAddressId) {
        accountApi
          .createAddress({ ...deliveryPayload, label: 'Delivery', is_default: addresses.length === 0 })
          .catch(() => {})
      }

      clearAttemptKey()
      setRecoverableKey(null)
      if (isBuyNowMode) clearBuyNowItem()
      await refreshCart().catch(() => {})
      navigate(ROUTES.orderDetail(data.order.reference), { replace: true })
    } catch (err) {
      if (err?.fields) {
        const mapped = {}
        Object.entries(err.fields).forEach(([k, v]) => {
          mapped[k] = Array.isArray(v) ? v[0] : String(v)
        })
        setFieldErrors(mapped)
      }
      if (err?.code === 'ordering_closed') {
        refreshSettings().catch(() => {})
      }
      if (err?.data?.quote) {
        setQuote(err.data.quote)
        setPriceChangedNotice(true)
        setFormError(
          err.message ||
            'Prices or delivery fee changed. Review the updated estimate on the right, then click Place COD order again.'
        )
      } else if (err?.code === 'idempotency_conflict') {
        clearAttemptKey()
        setRecoverableKey(null)
        setFormError(err.message)
      } else if (err?.status === 0) {
        setFormError(
          'Connection dropped while submitting your order. It may already be saved — click "Check previous attempt" below or check My Orders before placing another order.'
        )
      } else {
        setFormError(err?.message || 'Could not place your order. Please review and try again.')
      }
    } finally {
      if (mountedRef.current) setSubmitting(false)
    }
  }

  if (!isBuyNowMode && cartLoading && !checkoutItems.length) {
    return (
      <div className="container section">
        <h1>Checkout</h1>
        <div className="skeleton" style={{ height: 260, width: '100%' }} />
      </div>
    )
  }

  if (!checkoutItems.length) {
    return (
      <div className="container section" style={{ maxWidth: 600, textAlign: 'center' }}>
        <h1>Checkout</h1>
        <div className="panel">
          <p style={{ color: 'var(--muted)' }}>You do not have any mango packs selected for checkout.</p>
          <Link to={ROUTES.shop} className="btn btn-primary">
            Shop mangoes
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="container section">
      <div className="section-head">
        <div>
          <h1>Checkout</h1>
          <p className="section-sub">
            {isBuyNowMode
              ? 'Express checkout for the pack you picked — unrelated items in your cart stay untouched.'
              : 'Review your delivery details and server-calculated Cash on Delivery estimate.'}
          </p>
        </div>
        {isBuyNowMode ? (
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => {
              clearBuyNowItem()
              navigate(ROUTES.cart)
            }}
          >
            Switch to full cart
          </button>
        ) : null}
      </div>

      {ordersPaused ? (
        <div className="alert alert-warn" role="alert">
          <strong>Orders are currently paused.</strong>{' '}
          {settings.harvest_status_note || 'Please check back when the harvest opens.'}
        </div>
      ) : null}

      {recoverableKey && !submitting ? (
        <div className="alert alert-info" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <span>Lost connection on a previous attempt? Check if your order was already saved before retrying.</span>
          <button type="button" className="btn btn-sm btn-outline" onClick={attemptRecovery} disabled={recovering}>
            <RefreshCw size={15} aria-hidden="true" />
            {recovering ? 'Checking…' : 'Check previous attempt'}
          </button>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="checkout-grid" noValidate>
        <div className="panel">
          <h2 style={{ fontSize: '1.35rem', marginBottom: 12 }}>Delivery details</h2>
          <p className="field-hint" style={{ marginBottom: 16 }}>
            All delivery details are optional for now — you can leave fields blank or fill in what you have. No GPS or online payment required.
          </p>

          {addresses.length > 0 ? (
            <div style={{ marginBottom: 18 }}>
              <div style={{ fontSize: '0.88rem', fontWeight: 700, marginBottom: 8 }}>Saved addresses</div>
              <div className="address-grid">
                {addresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    className={`address-card ${selectedAddressId === addr.id ? 'selected' : ''}`}
                    style={{ textAlign: 'left', cursor: 'pointer' }}
                    onClick={() => applySavedAddress(addr)}
                  >
                    <strong>
                      {addr.label ? `${addr.label} · ` : ''}
                      {addr.recipient_name}
                    </strong>
                    <span style={{ fontSize: '0.86rem', color: 'var(--muted)' }}>
                      {addr.address_line1}, {addr.locality}, {addr.city} - {addr.pincode}
                    </span>
                    <span style={{ fontSize: '0.84rem', color: 'var(--green)', fontWeight: 600 }}>
                      {addr.phone}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {formError ? (
            <div className="alert alert-error" role="alert">
              {formError}
            </div>
          ) : null}

          <div className="form-grid">
            <div className="field">
              <label htmlFor="chk-name">Recipient name (optional)</label>
              <input
                id="chk-name"
                name="recipient_name"
                type="text"
                autoComplete="name"
                value={form.recipient_name}
                onChange={handleChange}
                aria-invalid={fieldErrors.recipient_name ? 'true' : undefined}
              />
              {fieldErrors.recipient_name ? <span className="field-error">{fieldErrors.recipient_name}</span> : null}
            </div>

            <div className="field">
              <label htmlFor="chk-phone">Indian mobile number (optional)</label>
              <input
                id="chk-phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="+91 98765 43210"
                value={form.phone}
                onChange={handleChange}
                aria-invalid={fieldErrors.phone ? 'true' : undefined}
              />
              <span className="field-hint">Optional — used to call and confirm your order.</span>
              {fieldErrors.phone ? <span className="field-error">{fieldErrors.phone}</span> : null}
            </div>

            <div className="field form-full">
              <label htmlFor="chk-line1">House / flat / street (optional)</label>
              <input
                id="chk-line1"
                name="address_line1"
                type="text"
                autoComplete="street-address"
                value={form.address_line1}
                onChange={handleChange}
                aria-invalid={fieldErrors.address_line1 ? 'true' : undefined}
              />
              {fieldErrors.address_line1 ? <span className="field-error">{fieldErrors.address_line1}</span> : null}
            </div>

            <div className="field">
              <label htmlFor="chk-locality">Village / locality (optional)</label>
              <input
                id="chk-locality"
                name="locality"
                type="text"
                value={form.locality}
                onChange={handleChange}
                aria-invalid={fieldErrors.locality ? 'true' : undefined}
              />
              {fieldErrors.locality ? <span className="field-error">{fieldErrors.locality}</span> : null}
            </div>

            <div className="field">
              <label htmlFor="chk-landmark">Landmark (optional)</label>
              <input
                id="chk-landmark"
                name="landmark"
                type="text"
                value={form.landmark}
                onChange={handleChange}
              />
            </div>

            <div className="field">
              <label htmlFor="chk-city">City / district (optional)</label>
              <input
                id="chk-city"
                name="city"
                type="text"
                autoComplete="address-level2"
                value={form.city}
                onChange={handleChange}
                aria-invalid={fieldErrors.city ? 'true' : undefined}
              />
              {fieldErrors.city ? <span className="field-error">{fieldErrors.city}</span> : null}
            </div>

            <div className="field">
              <label htmlFor="chk-state">State (optional)</label>
              <input
                id="chk-state"
                name="state"
                type="text"
                autoComplete="address-level1"
                value={form.state}
                onChange={handleChange}
                aria-invalid={fieldErrors.state ? 'true' : undefined}
              />
              {fieldErrors.state ? <span className="field-error">{fieldErrors.state}</span> : null}
            </div>

            <div className="field">
              <label htmlFor="chk-pin">6-digit PIN code (optional)</label>
              <input
                id="chk-pin"
                name="pincode"
                type="text"
                inputMode="numeric"
                maxLength={6}
                autoComplete="postal-code"
                placeholder="500001"
                value={form.pincode}
                onChange={handleChange}
                aria-invalid={fieldErrors.pincode ? 'true' : undefined}
              />
              {pincodeStatus?.serviceable ? (
                <span style={{ color: 'var(--green)', fontSize: '0.82rem', fontWeight: 600 }}>
                  Deliverable area: {pincodeStatus.city} ({pincodeStatus.delivery_fee_display} fee)
                </span>
              ) : pincodeStatus && !pincodeStatus.serviceable ? (
                <span className="field-error">{pincodeStatus.detail}</span>
              ) : null}
              {fieldErrors.pincode ? <span className="field-error">{fieldErrors.pincode}</span> : null}
            </div>

            <div className="field form-full">
              <label htmlFor="chk-note">Short delivery note (optional)</label>
              <textarea
                id="chk-note"
                name="delivery_note"
                rows={2}
                maxLength={300}
                placeholder="e.g., call before coming, gate beside the banyan tree"
                value={form.delivery_note}
                onChange={handleChange}
              />
              {fieldErrors.delivery_note ? <span className="field-error">{fieldErrors.delivery_note}</span> : null}
            </div>

            {!selectedAddressId ? (
              <div className="form-full">
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.92rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={saveAddress}
                    onChange={(e) => setSaveAddress(e.target.checked)}
                  />
                  Save this address to my account for next time
                </label>
              </div>
            ) : null}
          </div>
        </div>

        <aside className="panel" aria-label="Order summary">
          <h2 style={{ fontSize: '1.35rem', marginBottom: 12 }}>Order summary</h2>

          {priceChangedNotice ? (
            <div className="alert alert-warn" role="alert">
              <strong>Quote updated.</strong> Please review the latest total below and click &ldquo;Place COD order&rdquo; again to confirm.
            </div>
          ) : null}

          {quoteLoading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
              <div className="skeleton" style={{ height: 24, width: '100%' }} />
              <div className="skeleton" style={{ height: 24, width: '80%' }} />
              <div className="skeleton" style={{ height: 34, width: '60%' }} />
            </div>
          ) : quoteError ? (
            <div className="alert alert-warn" role="alert">
              {quoteError}
            </div>
          ) : !quote ? (
            <div className="alert alert-info">
              Enter all 6 digits of your PIN code to check delivery fee, or leave it blank to place a sample order.
            </div>
          ) : (
            <>
              <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 12px' }}>
                {quote.items.map((line) => (
                  <li
                    key={line.pack_id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '8px 0',
                      borderBottom: '1px solid var(--border)',
                      fontSize: '0.93rem',
                    }}
                  >
                    <div>
                      <strong>{line.variety_name}</strong>
                      <div style={{ color: 'var(--muted)', fontSize: '0.84rem' }}>
                        {line.label} × {line.quantity} ({line.line_weight_display}) · {formatINR(line.unit_price_paise)} each
                      </div>
                    </div>
                    <strong>{formatINR(line.line_total_paise)}</strong>
                  </li>
                ))}
              </ul>

              <div className="summary-row">
                <span>Total boxes</span>
                <strong>{quote.total_boxes}</strong>
              </div>
              <div className="summary-row">
                <span>Total weight</span>
                <strong>{quote.total_weight_display}</strong>
              </div>
              <div className="summary-row">
                <span>Estimated subtotal</span>
                <strong>{formatINR(quote.estimated_subtotal_paise)}</strong>
              </div>
              <div className="summary-row">
                <span>{quote.pincode ? `Delivery fee (${quote.pincode})` : 'Delivery fee (not set)'}</span>
                <strong>{formatINR(quote.delivery_fee_paise)}</strong>
              </div>
              <div className="summary-row summary-total">
                <span>Estimated COD total</span>
                <span>{formatINR(quote.estimated_total_paise)}</span>
              </div>
              {quote.service_area?.estimated_delivery ? (
                <p className="field-hint" style={{ marginTop: 6 }}>
                  {quote.service_area.estimated_delivery}
                </p>
              ) : null}
            </>
          )}

          <div className="cod-callout">
            <strong>
              <ShieldCheck size={16} aria-hidden="true" style={{ verticalAlign: 'text-bottom', marginRight: 5 }} />
              Cash on Delivery
            </strong>
            <div style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--ink)' }}>Nothing to pay now</div>
            <div style={{ fontSize: '0.88rem', color: 'var(--muted)', marginTop: 2 }}>
              We&rsquo;ll call to confirm your order and final amount.
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={submitting || quoteLoading || !quote?.quote_token || ordersPaused}
          >
            <PhoneCall size={18} aria-hidden="true" />
            {submitting ? 'Placing COD order…' : 'Place COD order'}
          </button>

          <p className="field-hint" style={{ marginTop: 10, textAlign: 'center' }}>
            <CheckCircle2 size={14} aria-hidden="true" style={{ verticalAlign: 'text-bottom', marginRight: 4 }} />
            No card, UPI, or wallet details are asked.
          </p>
        </aside>
      </form>
    </div>
  )
}
