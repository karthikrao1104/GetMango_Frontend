import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import { INTRO_SESSION_KEY } from '../config/siteConfig.js'
import { AuthProvider } from '../context/AuthContext.jsx'
import { CartProvider } from '../context/CartContext.jsx'
import { StoreProvider } from '../context/StoreContext.jsx'
import { ManageCatalogPage } from '../pages/manage/ManageCatalogPage.jsx'

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <StoreProvider>
        <AuthProvider>
          <CartProvider>
            <AppRoutes />
          </CartProvider>
        </AuthProvider>
      </StoreProvider>
    </MemoryRouter>
  )
}

describe('Get Mango storefront routes', () => {
  beforeEach(() => {
    window.sessionStorage.clear()
    window.localStorage.clear()
    window.fetch = vi.fn(async (url) => {
      const s = String(url)
      if (s.includes('/catalog/settings/')) {
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => ({
            store_name: 'Get Mango',
            ordering_open: true,
            hero_headline: 'Mangoes from our family farm',
            farm_tagline: 'Cash on Delivery only with call confirmation.',
            show_sample_notice: true,
            sample_notice_text: 'Local demo catalog',
            has_contact_details: false,
            instagram_url: '',
            support_phone: '',
            support_email: '',
            faqs: [],
          }),
        }
      }
      if (s.includes('/catalog/varieties/')) {
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => ({
            count: 1,
            available_pack_weights: [2000, 5000],
            results: [
              {
                id: 1,
                slug: 'banganapalli',
                name: 'Banganapalli',
                tagline: 'Sample variety',
                image_url: '/images/banganapalli.jpg',
                in_stock: true,
                is_sample: true,
                total_available_packs: 12,
                min_price_paise: 28000,
                min_price_per_kg_paise: 12000,
                packs: [
                  { id: 1, sku: 'BGP-2KG', label: '2 kg box', weight_grams: 2000, weight_display: '2 kg', price_paise: 28000, price_display: '₹280', price_per_kg_display: '₹140/kg', available_stock: 5, is_orderable: true },
                ],
              },
            ],
          }),
        }
      }
      if (s.includes('/auth/csrf/')) {
        return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => ({ csrfToken: 'test-token' }) }
      }
      return { ok: false, status: 401, headers: { get: () => 'application/json' }, json: async () => ({ detail: 'Auth required' }) }
    })
  })

  it('lets an admin create the first pack for an existing variety', async () => {
    const variety = { id: 4, name: 'Catalog test variety', is_available: true, packs: [] }
    const payload = {
      variety: variety.id,
      sku: 'TEST-2KG',
      label: '2 kg box',
      weight_grams: '2000',
      price_inr: '275.50',
      available_stock: '4',
    }
    const savePack = vi.fn()
    window.fetch = vi.fn(async (url, request) => {
      if (url.endsWith('/auth/csrf/')) return Response.json({ csrfToken: 'test-token' })
      if (url.endsWith('/manage/catalog/packs/') && request.method === 'POST') {
        savePack(JSON.parse(request.body))
        variety.packs.push({ id: 12, ...payload, weight_display: '2 kg', is_active: true })
        return Response.json(variety.packs[0], { status: 201 })
      }
      if (url.endsWith('/manage/catalog/')) return Response.json({ varieties: [variety], pincodes: [] })
      throw new Error(`Unexpected request to ${url}`)
    })

    render(<ManageCatalogPage />)
    fireEvent.click(await screen.findByRole('button', { name: 'Add pack' }))
    for (const [label, value] of [
      ['SKU', payload.sku],
      ['Pack label', payload.label],
      ['Weight (g)', payload.weight_grams],
      ['Price (₹)', payload.price_inr],
      ['Stock (boxes)', payload.available_stock],
    ]) {
      fireEvent.change(screen.getByLabelText(label), { target: { value } })
    }
    fireEvent.click(screen.getByRole('button', { name: 'Create pack' }))

    expect(await screen.findByText('Pack created.')).toBeInTheDocument()
    expect(await screen.findByText(payload.sku)).toBeInTheDocument()
    expect(savePack).toHaveBeenCalledExactlyOnceWith(payload)
  })

  it('lets an admin create a new variety together with multiple packs', async () => {
    let submittedFormData = null
    const varieties = []
    window.fetch = vi.fn(async (url, request) => {
      if (url.endsWith('/auth/csrf/')) return Response.json({ csrfToken: 'test-token' })
      if (url.endsWith('/manage/catalog/varieties/') && request.method === 'POST') {
        submittedFormData = request.body
        const parsedPacks = JSON.parse(request.body.get('packs'))
        varieties.push({
          id: 9,
          name: request.body.get('name'),
          is_available: true,
          packs: parsedPacks.map((p, idx) => ({
            id: idx + 1,
            ...p,
            weight_display: `${Number(p.weight_grams) / 1000} kg`,
            is_active: true,
          })),
        })
        return Response.json(varieties[0], { status: 201 })
      }
      if (url.endsWith('/manage/catalog/')) return Response.json({ varieties, pincodes: [] })
      throw new Error(`Unexpected request to ${url}`)
    })

    render(<ManageCatalogPage />)
    fireEvent.click(await screen.findByRole('button', { name: /add variety/i }))
    fireEvent.change(screen.getByLabelText(/variety name/i), { target: { value: 'Alphonso' } })
    fireEvent.change(screen.getByLabelText(/season label/i), { target: { value: 'April – June' } })
    fireEvent.change(screen.getByLabelText(/tasting notes/i), { target: { value: 'Sweet and rich' } })

    fireEvent.change(screen.getByLabelText('SKU (Pack #1)'), { target: { value: 'ALP-2KG' } })
    fireEvent.change(screen.getByLabelText('Pack label (Pack #1)'), { target: { value: '2 kg box' } })
    fireEvent.change(screen.getByLabelText('Weight in grams (Pack #1)'), { target: { value: '2000' } })
    fireEvent.change(screen.getByLabelText('Price in ₹ (Pack #1)'), { target: { value: '450' } })
    fireEvent.change(screen.getByLabelText('Stock boxes (Pack #1)'), { target: { value: '12' } })

    fireEvent.click(screen.getByRole('button', { name: /add another pack/i }))
    fireEvent.change(screen.getByLabelText('SKU (Pack #2)'), { target: { value: 'ALP-5KG' } })
    fireEvent.change(screen.getByLabelText('Pack label (Pack #2)'), { target: { value: '5 kg box' } })
    fireEvent.change(screen.getByLabelText('Weight in grams (Pack #2)'), { target: { value: '5000' } })
    fireEvent.change(screen.getByLabelText('Price in ₹ (Pack #2)'), { target: { value: '1050' } })
    fireEvent.change(screen.getByLabelText('Stock boxes (Pack #2)'), { target: { value: '6' } })

    fireEvent.click(screen.getByRole('button', { name: /^create variety$/i }))

    expect(await screen.findByText('Variety created with 2 packs.')).toBeInTheDocument()
    expect(await screen.findByText('ALP-2KG')).toBeInTheDocument()
    expect(await screen.findByText('ALP-5KG')).toBeInTheDocument()
    const sentPacks = JSON.parse(submittedFormData.get('packs'))
    expect(sentPacks).toHaveLength(2)
    expect(sentPacks[0].sku).toBe('ALP-2KG')
    expect(sentPacks[1].sku).toBe('ALP-5KG')
  })

  it('renders the real homepage underneath immediately with hero copy and hides unconfigured contacts', async () => {
    window.sessionStorage.setItem(INTRO_SESSION_KEY, '1')
    renderAt('/')

    expect(screen.getByRole('heading', { name: /mangoes from our family farm/i })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /shop mangoes/i }).length).toBeGreaterThanOrEqual(1)
    await waitFor(() => {
      expect(screen.getByText('Banganapalli')).toBeInTheDocument()
    })
    expect(screen.queryByRole('link', { name: /instagram/i })).not.toBeInTheDocument()
  })

  it('does not play intro animation on deep links like /shop', async () => {
    renderAt('/shop')
    expect(screen.queryByTestId('mango-bucket-intro')).not.toBeInTheDocument()
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /shop mangoes/i })).toBeInTheDocument()
    })
  })

  it('renders accessible show/hide password toggle on login page', async () => {
    renderAt('/login')
    const pwInput = screen.getByLabelText(/^password$/i)
    expect(pwInput).toHaveAttribute('type', 'password')
    fireEvent.click(screen.getByRole('button', { name: /show password/i }))
    expect(pwInput).toHaveAttribute('type', 'text')
  })

  it('renders helpful 404 page on unknown routes', () => {
    renderAt('/does-not-exist')
    expect(screen.getByRole('heading', { name: /couldn.t find that page/i })).toBeInTheDocument()
  })

  it('redirects manager login on the shared /login page straight into the React Manager Console', async () => {
    window.fetch = vi.fn(async (url) => {
      const s = String(url)
      if (s.includes('/auth/login/')) {
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => ({
            csrfToken: 'new-token',
            user: {
              id: 2,
              email: 'mgr@example.com',
              full_name: 'Kiran Manager',
              role: 'MANAGER',
              is_staff: true,
              is_superuser: false,
              permissions: {
                can_access_console: true,
                can_view_orders: true,
                can_manage_orders: true,
                can_view_customers: true,
                can_manage_catalog: true,
                can_manage_team: false,
              },
            },
          }),
        }
      }
      if (s.includes('/manage/overview/')) {
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => ({
            ordering_open: true,
            show_sample_notice: false,
            counts: { awaiting_call: 2, confirmed: 1, packed: 0, out_for_delivery: 0, delivered: 0, all: 3 },
            pending_cod_display: '₹1,530',
            collected_cod_display: '₹0',
            customer_count: 4,
            low_stock_packs: [],
            active_orders: [],
          }),
        }
      }
      if (s.includes('/catalog/settings/')) {
        return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => ({ store_name: 'Get Mango', ordering_open: true, faqs: [] }) }
      }
      if (s.includes('/auth/csrf/')) {
        return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => ({ csrfToken: 'test-token' }) }
      }
      return { ok: false, status: 401, headers: { get: () => 'application/json' }, json: async () => ({ detail: 'Auth required' }) }
    })

    renderAt('/login')
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'mgr@example.com' } })
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'ManagerPassword!456' } })
    fireEvent.click(screen.getByRole('button', { name: /^sign in$/i }))

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /manager overview/i })).toBeInTheDocument()
    })
    expect(screen.queryByRole('link', { name: /managers & users/i })).not.toBeInTheDocument()
  })

  it('lets a manager pause and reopen orders with the switch control', async () => {
    let isOpen = true
    const patchCalls = []
    window.fetch = vi.fn(async (url, request) => {
      const s = String(url)
      if (s.includes('/auth/login/')) {
        return Response.json({
          csrfToken: 'new-token',
          user: {
            id: 2,
            email: 'mgr@example.com',
            full_name: 'Kiran Manager',
            role: 'MANAGER',
            is_staff: true,
            is_superuser: false,
            permissions: {
              can_access_console: true,
              can_view_orders: true,
              can_manage_orders: true,
              can_toggle_ordering: true,
              can_view_customers: false,
              can_manage_catalog: false,
              can_manage_team: false,
            },
          },
        })
      }
      if (s.includes('/manage/ordering-status/') && request?.method === 'PATCH') {
        const body = JSON.parse(request.body)
        patchCalls.push(body)
        isOpen = body.ordering_open
        return Response.json({ ordering_open: isOpen, harvest_status_note: body.harvest_status_note || '' })
      }
      if (s.includes('/manage/overview/')) {
        return Response.json({
          ordering_open: isOpen,
          harvest_status_note: '',
          show_sample_notice: false,
          counts: { awaiting_call: 0, confirmed: 0, packed: 0, out_for_delivery: 0, delivered: 0, all: 0 },
          pending_cod_display: '₹0',
          collected_cod_display: '₹0',
          customer_count: null,
          low_stock_packs: [],
          active_orders: [],
        })
      }
      if (s.includes('/catalog/settings/')) {
        return Response.json({ store_name: 'Get Mango', ordering_open: isOpen, harvest_status_note: '', faqs: [] })
      }
      if (s.includes('/auth/csrf/')) return Response.json({ csrfToken: 'test-token' })
      return Response.json({ detail: 'Auth required' }, { status: 401 })
    })

    renderAt('/login')
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'mgr@example.com' } })
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'ManagerPassword!456' } })
    fireEvent.click(screen.getByRole('button', { name: /^sign in$/i }))

    const pauseBtn = await screen.findByRole('button', { name: /pause orders/i })
    fireEvent.click(pauseBtn)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /open orders/i })).toBeInTheDocument()
    })
    expect(patchCalls[0]).toEqual({ ordering_open: false })
  })

  it('shows paused banner on shop only when ordering is explicitly paused, not on settings error', async () => {
    window.fetch = vi.fn(async (url) => {
      const s = String(url)
      if (s.includes('/catalog/settings/')) {
        return Response.json({ detail: 'Temporarily down' }, { status: 500 })
      }
      if (s.includes('/catalog/varieties/')) {
        return Response.json({ count: 0, available_pack_weights: [], results: [] })
      }
      if (s.includes('/auth/csrf/')) return Response.json({ csrfToken: 'test-token' })
      return Response.json({ detail: 'Auth required' }, { status: 401 })
    })

    renderAt('/shop')
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /shop mangoes/i })).toBeInTheDocument()
    })
    expect(screen.queryByText(/ordering is currently paused/i)).not.toBeInTheDocument()
  })

  it('shows paused banner on shop when ordering_open is false', async () => {
    window.fetch = vi.fn(async (url) => {
      const s = String(url)
      if (s.includes('/catalog/settings/')) {
        return Response.json({
          store_name: 'Get Mango',
          ordering_open: false,
          harvest_status_note: 'Closed until morning.',
          faqs: [],
        })
      }
      if (s.includes('/catalog/varieties/')) {
        return Response.json({ count: 0, available_pack_weights: [], results: [] })
      }
      if (s.includes('/auth/csrf/')) return Response.json({ csrfToken: 'test-token' })
      return Response.json({ detail: 'Auth required' }, { status: 401 })
    })

    renderAt('/shop')
    expect(await screen.findByText(/ordering is currently paused/i)).toBeInTheDocument()
    expect(screen.getByText(/closed until morning/i)).toBeInTheDocument()
  })

  it('shows disabled Google button with setup guidance when client ID is not configured', async () => {
    window.fetch = vi.fn(async (url) => {
      const s = String(url)
      if (s.includes('/auth/google/')) return Response.json({ enabled: false, client_id: '' })
      if (s.includes('/catalog/settings/')) return Response.json({ store_name: 'Get Mango', ordering_open: true, faqs: [] })
      if (s.includes('/auth/csrf/')) return Response.json({ csrfToken: 'test-token' })
      return Response.json({ detail: 'Auth required' }, { status: 401 })
    })

    renderAt('/login')
    const btn = await screen.findByRole('button', { name: /continue with google/i })
    expect(btn).toBeDisabled()
    expect(screen.getByText(/GOOGLE_OAUTH_CLIENT_ID/)).toBeInTheDocument()
  })

  it('shows old/new password form for email accounts and email-link button for Google accounts on /account', async () => {
    window.fetch = vi.fn(async (url) => {
      const s = String(url)
      if (s.includes('/auth/me/')) {
        return Response.json({
          user: {
            id: 10,
            email: 'local@example.com',
            full_name: 'Local Buyer',
            default_phone: '',
            has_usable_password: true,
            permissions: { can_access_console: false },
          },
        })
      }
      if (s.includes('/account/addresses/')) return Response.json([])
      if (s.includes('/catalog/settings/')) return Response.json({ store_name: 'Get Mango', ordering_open: true, faqs: [] })
      if (s.includes('/auth/csrf/')) return Response.json({ csrfToken: 'test-token' })
      return Response.json({ detail: 'Not found' }, { status: 404 })
    })

    const { unmount } = renderAt('/account')
    expect(await screen.findByLabelText(/current password/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^change password$/i })).toBeInTheDocument()
    unmount()

    window.fetch = vi.fn(async (url) => {
      const s = String(url)
      if (s.includes('/auth/me/')) {
        return Response.json({
          user: {
            id: 11,
            email: 'buyer@gmail.com',
            full_name: 'Gmail Buyer',
            default_phone: '',
            has_usable_password: false,
            permissions: { can_access_console: false },
          },
        })
      }
      if (s.includes('/account/addresses/')) return Response.json([])
      if (s.includes('/catalog/settings/')) return Response.json({ store_name: 'Get Mango', ordering_open: true, faqs: [] })
      if (s.includes('/auth/csrf/')) return Response.json({ csrfToken: 'test-token' })
      return Response.json({ detail: 'Not found' }, { status: 404 })
    })

    renderAt('/account')
    expect(await screen.findByRole('button', { name: /send password link to email/i })).toBeInTheDocument()
  })

  it('lets staff hide, restore, and delete varieties in ManageCatalogPage', async () => {
    let variety = {
      id: 7,
      name: 'Temp Variety',
      is_available: true,
      is_archived: false,
      packs: [{ id: 70, sku: 'TMP-2KG', label: '2 kg box', weight_display: '2 kg', price_inr: '300', available_stock: 5, is_active: true, is_archived: false }],
    }
    let deleted = false
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true)
    window.fetch = vi.fn(async (url, request) => {
      if (url.endsWith('/auth/csrf/')) return Response.json({ csrfToken: 'test-token' })
      if (url.endsWith('/manage/catalog/varieties/7/') && request?.method === 'PATCH') {
        const body = JSON.parse(request.body)
        variety = { ...variety, ...body }
        return Response.json(variety)
      }
      if (url.endsWith('/manage/catalog/varieties/7/') && request?.method === 'DELETE') {
        deleted = true
        return new Response(null, { status: 204 })
      }
      if (url.endsWith('/manage/catalog/')) {
        return Response.json({ varieties: deleted ? [] : [variety], pincodes: [] })
      }
      throw new Error(`Unexpected request to ${url}`)
    })

    render(<ManageCatalogPage />)
    fireEvent.click(await screen.findByRole('button', { name: /hide variety/i }))
    expect(await screen.findByText(/hidden from customers/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /show variety/i }))
    expect(await screen.findByText(/visible to customers again/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^delete$/i }))
    expect(await screen.findByText(/"Temp Variety" deleted\./i)).toBeInTheDocument()
    expect(deleted).toBe(true)
    confirmSpy.mockRestore()
  })
})
