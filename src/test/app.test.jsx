import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App.jsx'
import { INTRO_SESSION_KEY } from '../config/siteConfig.js'
import { AuthProvider } from '../context/AuthContext.jsx'
import { CartProvider } from '../context/CartContext.jsx'
import { StoreProvider } from '../context/StoreContext.jsx'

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
})
