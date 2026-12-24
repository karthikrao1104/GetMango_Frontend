import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { catalogApi } from '../api/client.js'
import { SHOW_SAMPLE_BANNER_DEFAULT } from '../config/siteConfig.js'

const StoreContext = createContext(null)

const FALLBACK_SETTINGS = {
  store_name: 'Get Mango',
  ordering_open: true,
  harvest_status_note: '',
  hero_headline: 'Mangoes from our family farm',
  farm_tagline:
    'Direct from our family mango farm in India. Pick your packs, review an estimated Cash on Delivery total, and we will call to confirm your order and final amount.',
  farm_story: '',
  public_site_url: '',
  instagram_display_name: 'Get Mango',
  instagram_url: '',
  support_phone: '',
  support_email: '',
  business_details: '',
  default_delivery_estimate: '',
  delivery_info: '',
  cancellation_policy: '',
  privacy_policy: '',
  show_sample_notice: SHOW_SAMPLE_BANNER_DEFAULT,
  sample_notice_text:
    'Sample catalog for testing — replace with real varieties, photos, prices, and PIN codes before launch.',
  has_contact_details: false,
  faqs: [],
}

export function StoreProvider({ children }) {
  const [settings, setSettings] = useState(FALLBACK_SETTINGS)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const refreshSettings = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await catalogApi.getSettings()
      setSettings({ ...FALLBACK_SETTINGS, ...data })
    } catch (err) {
      setError(err?.message || 'Unable to load store details right now.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshSettings()
  }, [refreshSettings])

  const ordersPaused = !loading && !error && settings.ordering_open === false

  return (
    <StoreContext.Provider value={{ settings, loading, error, ordersPaused, refreshSettings }}>
      {children}
    </StoreContext.Provider>
  )
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}
