export const STORE_NAME = 'Get Mango'
export const INTRO_SESSION_KEY = 'getmango_intro_seen_v1'
export const GUEST_CART_KEY = 'getmango_guest_cart_v1'
export const BUY_NOW_KEY = 'getmango_buy_now_v1'
export const CHECKOUT_ATTEMPT_KEY = 'getmango_checkout_attempt_v1'

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
export const SHOW_SAMPLE_BANNER_DEFAULT = import.meta.env.VITE_SHOW_SAMPLE_BANNER === 'true'
export const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim()

export const ROUTES = {
  home: '/',
  shop: '/shop',
  product: (slug) => `/mangoes/${encodeURIComponent(slug)}`,
  cart: '/cart',
  checkout: '/checkout',
  orders: '/orders',
  orderDetail: (ref) => `/orders/${encodeURIComponent(ref)}`,
  login: '/login',
  register: '/register',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  account: '/account',
  farm: '/our-farm',
  help: '/help',
}
