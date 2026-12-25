import { API_BASE_URL } from '../config/siteConfig.js'

let cachedCsrfToken = ''

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'error', fields = null, data = null } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fields = fields
    this.data = data
  }
}

function readCookie(name) {
  if (typeof document === 'undefined' || !document.cookie) return ''
  const target = `${name}=`
  const parts = document.cookie.split(';')
  for (const raw of parts) {
    const part = raw.trim()
    if (part.startsWith(target)) {
      return decodeURIComponent(part.slice(target.length))
    }
  }
  return ''
}

export function setCsrfToken(token) {
  if (token) cachedCsrfToken = token
}

function getCsrfToken() {
  return readCookie('csrftoken') || cachedCsrfToken || ''
}

function buildUrl(path) {
  return `${API_BASE_URL}${path}`
}

async function ensureCsrfToken() {
  const existing = getCsrfToken()
  if (existing) return existing
  let res
  try {
    res = await fetch(buildUrl('/api/v1/auth/csrf/'), {
      method: 'GET',
      credentials: 'include',
      headers: { Accept: 'application/json' },
    })
  } catch {
    throw new ApiError(
      'Unable to reach the Get Mango backend API. Make sure your Django backend is deployed and reachable.',
      { status: 0, code: 'network_error' }
    )
  }
  const ct = res.headers.get('content-type') || ''
  if (!ct.includes('application/json')) {
    throw new ApiError(
      'Backend API is not connected to this deployment (received HTML instead of JSON). Set VITE_API_BASE_URL in Vercel and redeploy, or add the /api/v1 proxy rewrite in frontend/vercel.json.',
      { status: res.status || 0, code: 'backend_not_configured' }
    )
  }
  if (res.ok) {
    const data = await res.json().catch(() => ({}))
    if (data?.csrfToken) {
      cachedCsrfToken = data.csrfToken
      return cachedCsrfToken
    }
  }
  return getCsrfToken()
}

export async function apiRequest(path, { method = 'GET', body = undefined, signal = undefined } = {}) {
  const upperMethod = method.toUpperCase()
  const isUnsafe = !['GET', 'HEAD', 'OPTIONS', 'TRACE'].includes(upperMethod)

  const headers = { Accept: 'application/json' }
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData
  if (body !== undefined && !isFormData) {
    headers['Content-Type'] = 'application/json'
  }
  if (isUnsafe) {
    const token = await ensureCsrfToken()
    if (token) headers['X-CSRFToken'] = token
  }

  let response
  try {
    response = await fetch(buildUrl(path), {
      method: upperMethod,
      credentials: 'include',
      headers,
      body: body !== undefined ? (isFormData ? body : JSON.stringify(body)) : undefined,
      signal,
    })
  } catch (err) {
    if (err?.name === 'AbortError') throw err
    throw new ApiError(
      'Unable to reach Get Mango right now. Check your internet connection and try again.',
      { status: 0, code: 'network_error' }
    )
  }

  const contentType = response.headers.get('content-type') || ''
  let data = null
  if (contentType.includes('application/json')) {
    data = await response.json().catch(() => null)
  }

  if (data?.csrfToken) {
    setCsrfToken(data.csrfToken)
  }

  if (!response.ok) {
    const detail =
      data?.detail ||
      (response.status === 401
        ? 'Please sign in to continue.'
        : response.status === 403
          ? 'Your session or security check expired. Please refresh and try again.'
          : response.status === 429
            ? 'Too many requests. Please wait a moment and try again.'
            : response.status >= 500
              ? 'Something went wrong on our side. Please try again in a moment.'
              : 'Request could not be completed.')
    throw new ApiError(detail, {
      status: response.status,
      code: data?.code || 'http_error',
      fields: data?.fields || null,
      data,
    })
  }

  if (response.ok && response.status !== 204 && !contentType.includes('application/json')) {
    throw new ApiError(
      'Backend API is not connected to this deployment (received HTML instead of JSON). Set VITE_API_BASE_URL in Vercel and redeploy, or add the /api/v1 proxy rewrite in frontend/vercel.json.',
      { status: response.status, code: 'backend_not_configured' }
    )
  }

  return data
}

export const authApi = {
  initCsrf: () => apiRequest('/api/v1/auth/csrf/'),
  me: () => apiRequest('/api/v1/auth/me/'),
  register: (payload) => apiRequest('/api/v1/auth/register/', { method: 'POST', body: payload }),
  login: (payload) => apiRequest('/api/v1/auth/login/', { method: 'POST', body: payload }),
  getGoogleConfig: () => apiRequest('/api/v1/auth/google/'),
  loginWithGoogle: (credential) =>
    apiRequest('/api/v1/auth/google/', { method: 'POST', body: { credential } }),
  logout: () => apiRequest('/api/v1/auth/logout/', { method: 'POST', body: {} }),
  updateProfile: (payload) => apiRequest('/api/v1/auth/me/', { method: 'PATCH', body: payload }),
  changePassword: (payload) =>
    apiRequest('/api/v1/auth/change-password/', { method: 'POST', body: payload }),
  requestPasswordReset: (email) =>
    apiRequest('/api/v1/auth/password-reset/', { method: 'POST', body: { email } }),
  confirmPasswordReset: (payload) =>
    apiRequest('/api/v1/auth/password-reset/confirm/', { method: 'POST', body: payload }),
}

export const catalogApi = {
  getSettings: () => apiRequest('/api/v1/catalog/settings/'),
  listVarieties: (params = {}) => {
    const qs = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        qs.set(k, String(v).trim())
      }
    })
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    return apiRequest(`/api/v1/catalog/varieties/${suffix}`)
  },
  getVariety: (slug) => apiRequest(`/api/v1/catalog/varieties/${encodeURIComponent(slug)}/`),
  lookupPacks: (ids) => {
    const unique = [...new Set(ids.filter((id) => Number.isInteger(id) && id > 0))]
    if (!unique.length) return Promise.resolve({ results: [] })
    return apiRequest(`/api/v1/catalog/packs/?ids=${unique.join(',')}`)
  },
  checkPincode: (pincode) => apiRequest(`/api/v1/catalog/pincodes/${encodeURIComponent(pincode)}/`),
}

export const accountApi = {
  listAddresses: () => apiRequest('/api/v1/account/addresses/'),
  createAddress: (payload) => apiRequest('/api/v1/account/addresses/', { method: 'POST', body: payload }),
  updateAddress: (id, payload) =>
    apiRequest(`/api/v1/account/addresses/${id}/`, { method: 'PATCH', body: payload }),
  deleteAddress: (id) => apiRequest(`/api/v1/account/addresses/${id}/`, { method: 'DELETE' }),
}

export const cartApi = {
  get: () => apiRequest('/api/v1/cart/'),
  addItem: (pack_id, quantity) =>
    apiRequest('/api/v1/cart/items/', { method: 'POST', body: { pack_id, quantity } }),
  updateItem: (pack_id, quantity) =>
    apiRequest(`/api/v1/cart/items/${pack_id}/`, { method: 'PATCH', body: { quantity } }),
  removeItem: (pack_id) => apiRequest(`/api/v1/cart/items/${pack_id}/`, { method: 'DELETE' }),
  mergeGuest: (merge_id, items) =>
    apiRequest('/api/v1/cart/merge/', { method: 'POST', body: { merge_id, items } }),
}

export const checkoutApi = {
  quote: (items, pincode) =>
    apiRequest('/api/v1/checkout/quote/', { method: 'POST', body: { items, pincode } }),
  placeOrder: (payload) =>
    apiRequest('/api/v1/checkout/orders/', { method: 'POST', body: payload }),
  recoverAttempt: (idempotencyKey) =>
    apiRequest(`/api/v1/checkout/attempt/${encodeURIComponent(idempotencyKey)}/`),
}

export const ordersApi = {
  list: (page = 1) => apiRequest(`/api/v1/orders/?page=${page}`),
  detail: (reference) => apiRequest(`/api/v1/orders/${encodeURIComponent(reference)}/`),
  cancel: (reference, reason = '') =>
    apiRequest(`/api/v1/orders/${encodeURIComponent(reference)}/cancel/`, {
      method: 'POST',
      body: { reason },
    }),
}

export const manageApi = {
  overview: () => apiRequest('/api/v1/manage/overview/'),
  listOrders: (params = {}) => {
    const qs = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') qs.set(k, String(v).trim())
    })
    return apiRequest(`/api/v1/manage/orders/${qs.toString() ? `?${qs.toString()}` : ''}`)
  },
  getOrder: (reference) => apiRequest(`/api/v1/manage/orders/${encodeURIComponent(reference)}/`),
  orderAction: (reference, payload) =>
    apiRequest(`/api/v1/manage/orders/${encodeURIComponent(reference)}/action/`, {
      method: 'POST',
      body: payload,
    }),
  listCustomers: (q = '') =>
    apiRequest(`/api/v1/manage/customers/${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`),
  getCatalog: () => apiRequest('/api/v1/manage/catalog/'),
  createVariety: (formData) =>
    apiRequest('/api/v1/manage/catalog/varieties/', { method: 'POST', body: formData }),
  updateVariety: (id, payload) =>
    apiRequest(`/api/v1/manage/catalog/varieties/${id}/`, { method: 'PATCH', body: payload }),
  deleteVariety: (id) =>
    apiRequest(`/api/v1/manage/catalog/varieties/${id}/`, { method: 'DELETE' }),
  createPack: (payload) =>
    apiRequest('/api/v1/manage/catalog/packs/', { method: 'POST', body: payload }),
  updatePack: (id, payload) =>
    apiRequest(`/api/v1/manage/catalog/packs/${id}/`, { method: 'PATCH', body: payload }),
  deletePack: (id) =>
    apiRequest(`/api/v1/manage/catalog/packs/${id}/`, { method: 'DELETE' }),
  createPincode: (payload) =>
    apiRequest('/api/v1/manage/catalog/pincodes/', { method: 'POST', body: payload }),
  updatePincode: (id, payload) =>
    apiRequest(`/api/v1/manage/catalog/pincodes/${id}/`, { method: 'PATCH', body: payload }),
  deletePincode: (id) =>
    apiRequest(`/api/v1/manage/catalog/pincodes/${id}/`, { method: 'DELETE' }),
  getOrderingStatus: () => apiRequest('/api/v1/manage/ordering-status/'),
  updateOrderingStatus: (payload) =>
    apiRequest('/api/v1/manage/ordering-status/', { method: 'PATCH', body: payload }),
  getSettings: () => apiRequest('/api/v1/manage/settings/'),
  updateSettings: (payload) =>
    apiRequest('/api/v1/manage/settings/', { method: 'PATCH', body: payload }),
  listTeam: (params = {}) => {
    const qs = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') qs.set(k, String(v).trim())
    })
    return apiRequest(`/api/v1/manage/team/${qs.toString() ? `?${qs.toString()}` : ''}`)
  },
  createManager: (payload) =>
    apiRequest('/api/v1/manage/team/', { method: 'POST', body: payload }),
  updateTeamUser: (id, payload) =>
    apiRequest(`/api/v1/manage/team/${id}/`, { method: 'PATCH', body: payload }),
}
