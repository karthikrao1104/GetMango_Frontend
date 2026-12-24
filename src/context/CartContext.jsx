import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { cartApi, catalogApi } from '../api/client.js'
import { BUY_NOW_KEY, GUEST_CART_KEY } from '../config/siteConfig.js'
import { formatINR, formatWeight, generateClientKey } from '../lib/format.js'
import { useAuth } from './AuthContext.jsx'

const CartContext = createContext(null)

function loadGuestCart() {
  try {
    const raw = window.localStorage.getItem(GUEST_CART_KEY)
    if (!raw) return { merge_id: '', items: [] }
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed?.items)) return { merge_id: '', items: [] }
    const items = parsed.items
      .filter((i) => Number.isInteger(i?.pack_id) && i.pack_id > 0 && Number.isInteger(i?.quantity) && i.quantity > 0)
      .map((i) => ({ pack_id: i.pack_id, quantity: i.quantity }))
    return {
      merge_id: typeof parsed.merge_id === 'string' ? parsed.merge_id : '',
      items,
    }
  } catch {
    return { merge_id: '', items: [] }
  }
}

function saveGuestCart(state) {
  try {
    if (!state.items.length) {
      window.localStorage.removeItem(GUEST_CART_KEY)
    } else {
      window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(state))
    }
  } catch {
    // storage may be unavailable in private browsing
  }
}

function clearGuestCartStorage() {
  try {
    window.localStorage.removeItem(GUEST_CART_KEY)
  } catch {
    // ignore
  }
}

function loadBuyNowItem() {
  try {
    const raw = window.sessionStorage.getItem(BUY_NOW_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (Number.isInteger(parsed?.pack_id) && parsed.pack_id > 0 && Number.isInteger(parsed?.quantity) && parsed.quantity > 0) {
      return { pack_id: parsed.pack_id, quantity: parsed.quantity }
    }
    return null
  } catch {
    return null
  }
}

const EMPTY_CART = {
  items: [],
  total_boxes: 0,
  total_weight_grams: 0,
  total_weight_display: '0 kg',
  subtotal_paise: 0,
  subtotal_display: '₹0',
  has_issues: false,
}

function buildGuestCartView(guestItems, packs) {
  const packMap = new Map(packs.map((p) => [p.id, p]))
  const items = []
  let subtotal = 0
  let totalBoxes = 0
  let totalWeight = 0
  let hasIssues = false

  for (const entry of guestItems) {
    const pack = packMap.get(entry.pack_id)
    if (!pack) {
      hasIssues = true
      continue
    }
    const lineTotal = pack.price_paise * entry.quantity
    const lineWeight = pack.weight_grams * entry.quantity
    let issue = null
    if (!pack.is_active || pack.is_archived || !pack.is_orderable && pack.available_stock > 0) {
      issue = 'unavailable'
      hasIssues = true
    } else if (pack.available_stock === 0) {
      issue = 'out_of_stock'
      hasIssues = true
    } else if (entry.quantity > pack.available_stock) {
      issue = 'insufficient_stock'
      hasIssues = true
    } else if (pack.max_per_order && entry.quantity > pack.max_per_order) {
      issue = 'exceeds_limit'
      hasIssues = true
    }

    subtotal += lineTotal
    totalBoxes += entry.quantity
    totalWeight += lineWeight

    items.push({
      id: `guest-${pack.id}`,
      pack_id: pack.id,
      sku: pack.sku,
      variety_name: pack.variety_name,
      variety_slug: pack.variety_slug,
      image_url: pack.image_url,
      label: pack.label,
      weight_grams: pack.weight_grams,
      weight_display: pack.weight_display || formatWeight(pack.weight_grams),
      unit_price_paise: pack.price_paise,
      unit_price_display: pack.price_display || formatINR(pack.price_paise),
      quantity: entry.quantity,
      line_total_paise: lineTotal,
      line_total_display: formatINR(lineTotal),
      line_weight_grams: lineWeight,
      line_weight_display: formatWeight(lineWeight),
      available_stock: pack.available_stock,
      max_per_order: pack.max_per_order,
      is_orderable: pack.is_orderable,
      issue,
    })
  }

  return {
    items,
    total_boxes: totalBoxes,
    total_weight_grams: totalWeight,
    total_weight_display: totalWeight ? formatWeight(totalWeight) : '0 kg',
    subtotal_paise: subtotal,
    subtotal_display: formatINR(subtotal),
    has_issues: hasIssues,
  }
}

export function CartProvider({ children }) {
  const { user, authReady, registerLogoutListener } = useAuth()
  const [cart, setCart] = useState(EMPTY_CART)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [mergeWarnings, setMergeWarnings] = useState([])
  const [buyNowItem, setBuyNowItemState] = useState(() => loadBuyNowItem())
  const mergingRef = useRef(false)
  const prevUserIdRef = useRef(null)

  const setBuyNowItem = useCallback((item) => {
    setBuyNowItemState(item)
    try {
      if (!item) window.sessionStorage.removeItem(BUY_NOW_KEY)
      else window.sessionStorage.setItem(BUY_NOW_KEY, JSON.stringify(item))
    } catch {
      // ignore
    }
  }, [])

  const clearBuyNowItem = useCallback(() => setBuyNowItem(null), [setBuyNowItem])

  const loadGuestView = useCallback(async () => {
    const guest = loadGuestCart()
    if (!guest.items.length) {
      setCart(EMPTY_CART)
      setError(null)
      setLoading(false)
      return EMPTY_CART
    }
    setLoading(true)
    try {
      const ids = guest.items.map((i) => i.pack_id)
      const data = await catalogApi.lookupPacks(ids)
      const view = buildGuestCartView(guest.items, data?.results || [])
      setCart(view)
      setError(null)
      return view
    } catch (err) {
      setError(err?.message || 'Could not refresh live pack prices. Your saved cart items are still kept.')
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const refreshCart = useCallback(async () => {
    if (!user) {
      return loadGuestView()
    }
    setLoading(true)
    try {
      const data = await cartApi.get()
      setCart(data)
      setError(null)
      return data
    } catch (err) {
      setError(err?.message || 'Unable to load your cart right now.')
      return null
    } finally {
      setLoading(false)
    }
  }, [user, loadGuestView])

  // Clear in-memory server cart immediately on logout to keep accounts isolated on shared devices.
  useEffect(() => {
    return registerLogoutListener(() => {
      prevUserIdRef.current = null
      setCart(EMPTY_CART)
      setMergeWarnings([])
      clearBuyNowItem()
    })
  }, [registerLogoutListener, clearBuyNowItem])

  // Sync cart on auth transitions and merge guest cart ONCE per login.
  useEffect(() => {
    if (!authReady) return
    let active = true

    if (!user) {
      prevUserIdRef.current = null
      loadGuestView()
      return () => {
        active = false
      }
    }

    const userChanged = prevUserIdRef.current !== user.id
    prevUserIdRef.current = user.id

    const syncAuthed = async () => {
      setLoading(true)
      const guest = loadGuestCart()
      if (guest.items.length > 0 && !mergingRef.current) {
        mergingRef.current = true
        try {
          const mergeId = guest.merge_id || generateClientKey('merge')
          if (!guest.merge_id) {
            saveGuestCart({ ...guest, merge_id: mergeId })
          }
          const merged = await cartApi.mergeGuest(mergeId, guest.items)
          // Clear guest cart ONLY after server confirms merge succeeded!
          clearGuestCartStorage()
          if (active) {
            setCart(merged)
            setMergeWarnings(Array.isArray(merged?.warnings) ? merged.warnings : [])
            setError(null)
          }
        } catch (err) {
          if (active) {
            setError(
              err?.message ||
                'Your guest cart could not be merged yet. We kept those items safely so you can retry.'
            )
            // Fallback to reading server cart while preserving guest storage
            const server = await cartApi.get().catch(() => null)
            if (server && active) setCart(server)
          }
        } finally {
          mergingRef.current = false
          if (active) setLoading(false)
        }
        return
      }

      if (userChanged) {
        try {
          const server = await cartApi.get()
          if (active) {
            setCart(server)
            setError(null)
          }
        } catch (err) {
          if (active) setError(err?.message || 'Unable to load your cart right now.')
        } finally {
          if (active) setLoading(false)
        }
      } else if (active) {
        setLoading(false)
      }
    }

    syncAuthed()
    return () => {
      active = false
    }
  }, [user, authReady, loadGuestView])

  const addItem = useCallback(
    async (packId, quantity) => {
      const qty = Math.max(1, Math.floor(Number(quantity) || 1))
      if (user) {
        const updated = await cartApi.addItem(packId, qty)
        setCart(updated)
        setError(null)
        return updated
      }

      const guest = loadGuestCart()
      const next = [...guest.items]
      const existing = next.find((i) => i.pack_id === packId)
      if (existing) existing.quantity += qty
      else next.push({ pack_id: packId, quantity: qty })
      saveGuestCart({ merge_id: '', items: next })
      return loadGuestView()
    },
    [user, loadGuestView]
  )

  const updateItemQuantity = useCallback(
    async (packId, quantity) => {
      const qty = Math.max(1, Math.floor(Number(quantity) || 1))
      if (user) {
        const updated = await cartApi.updateItem(packId, qty)
        setCart(updated)
        setError(null)
        return updated
      }

      const guest = loadGuestCart()
      const next = guest.items.map((i) => (i.pack_id === packId ? { ...i, quantity: qty } : i))
      saveGuestCart({ merge_id: '', items: next })
      return loadGuestView()
    },
    [user, loadGuestView]
  )

  const removeItem = useCallback(
    async (packId) => {
      if (user) {
        const updated = await cartApi.removeItem(packId)
        setCart(updated)
        setError(null)
        return updated
      }

      const guest = loadGuestCart()
      const next = guest.items.filter((i) => i.pack_id !== packId)
      saveGuestCart({ merge_id: '', items: next })
      return loadGuestView()
    },
    [user, loadGuestView]
  )

  const clearMergeWarnings = useCallback(() => setMergeWarnings([]), [])

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        error,
        mergeWarnings,
        clearMergeWarnings,
        refreshCart,
        addItem,
        updateItemQuantity,
        removeItem,
        buyNowItem,
        setBuyNowItem,
        clearBuyNowItem,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}
