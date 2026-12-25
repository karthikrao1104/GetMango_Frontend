# Get Mango — Frontend Documentation

The **Get Mango** frontend is a responsive single-page application (SPA) built with **React 19**, **Vite 8**, and **React Router 7**. It serves both the **customer storefront** (browsing mangoes, guest/server cart, Cash on Delivery checkout, Google Sign-In, password management, order tracking) and the **staff Operations Console** (`/manage/*`) for Managers and Super Admins from one codebase.

> For full-stack overview, database models, and backend internals, see the root [README.md](../README.md).

---

## Table of Contents

1. [What the Frontend Does](#1-what-the-frontend-does)
2. [Tech Stack & Scripts](#2-tech-stack--scripts)
3. [Directory Structure](#3-directory-structure)
4. [How to Download, Install & Run Locally](#4-how-to-download-install--run-locally)
5. [Frontend ↔ Backend Connectivity (Complete Guide)](#5-frontend--backend-connectivity-complete-guide)
6. [Environment Variables Reference](#6-environment-variables-reference)
7. [API Client Map (`src/api/client.js`)](#7-api-client-map-srcapiclientjs)
8. [State Management & Browser Storage](#8-state-management--browser-storage)
9. [Routes & Access Guards](#9-routes--access-guards)
10. [Key Components & UI Features](#10-key-components--ui-features)
11. [Deploying the Frontend to Vercel](#11-deploying-the-frontend-to-vercel)
12. [Testing, Linting & Build](#12-testing-linting--build)
13. [Troubleshooting Connectivity Issues](#13-troubleshooting-connectivity-issues)
14. [Notes on Current Testing Defaults](#14-notes-on-current-testing-defaults)

---

## 1. What the Frontend Does

### Customer Storefront
- **Browse & discover:** Real orchard photography, featured varieties on the homepage, full `/shop` page with search, availability filter, pack-weight filter, and sorting (featured, price, ₹/kg, name).
- **Rich product details:** `/mangoes/:slug` with gallery images, tasting/ripening notes, pack size picker (showing weight, price per kg, stock count, and max per order), **Add to cart**, and isolated **Buy now**.
- **Guest + Authenticated Cart:** Guests can add packs before logging in (`localStorage`), priced live from the backend. When they sign in, their guest cart merges into the server cart once (idempotent via `merge_id`).
- **Cash on Delivery Checkout:** Auto-quotes with server-calculated totals, optional saved address picker, PIN serviceability & delivery fee display, idempotent order submission, and dropped-network recovery (`recoverAttempt`). No online payment gateway is ever used.
- **Order Tracking & Cancellation:** `/orders` and `/orders/:reference` display immutable snapshots, customer-visible timeline events, COD badges, and self-cancellation while an order is `AWAITING_CALL`.
- **Accounts, Google Sign-In & Password Security:** Shared `/login` (email/password + optional **Continue with Google**), `/register`, `/forgot-password`, `/reset-password`, and `/account` (profile editing, saved addresses, old/new password form for email accounts, or email reset link button for Google-only accounts).
- **Store Information:** `/our-farm` story page and `/help` dynamic FAQ, delivery, cancellation, and privacy page. Unconfigured contacts stay hidden automatically.

### Staff Operations Console (`/manage/*`)
- **Unified Login Redirect:** Managers and Super Admins sign in through the same `/login` page and are routed into `/manage`.
- **Order Session ON/OFF Switch:** Persistent sliding toggle in the console sidebar, Overview card (with pause-note editor), and Store Settings (synced live with `StoreContext`).
- **Order & Call Queue Management:** Filter by status or COD state, search orders, tap-to-call (`tel:`), log missed calls, schedule callbacks, confirm orders with optional agreed total adjustments, advance through `Packed → Out for delivery → Delivered`, cancel, mark delivery failed, manually restock inspected returns, record COD collection, and write staff-only notes.
- **Catalog & Stock Manager (`/manage/catalog`):** Create new varieties **with multiple packs atomically** (plus photo upload and notes), add packs to existing varieties, edit prices/stock/limits inline, filter `All / Visible / Hidden`, **Pause** (visible as unavailable), **Hide / Show** (invisible to customers while preserving past orders), **Delete** (safe delete blocked with `409` if linked to orders), and manage serviceable PIN codes.
- **Customers, Settings & Team:** Searchable customer directory (`/manage/customers`), full storefront settings (`/manage/settings`, Admin only), and manager account/permission management (`/manage/team`, Admin only).

---

## 2. Tech Stack & Scripts

| Package | Version | Purpose |
| --- | --- | --- |
| `react` / `react-dom` | `^19.3.1` | UI rendering |
| `react-router-dom` | `^7.18.8` | Client-side routing |
| `lucide-react` | `^1.96.0` | Crisp UI icons |
| `vite` | `^8.4.5` | Dev server, HMR, API proxy, production bundler |
| `@vitejs/plugin-react` | `^6.3.1` | React JSX transform & Fast Refresh |
| `vitest` | `^5.1.2` | Test runner |
| `@testing-library/react` / `@testing-library/jest-dom` | `^16.3.3` / `^8.0.0` | Component & DOM testing |
| `jsdom` | `^31.3.0` | Browser environment for Vitest |
| `oxlint` | `^1.98.0` | Fast linting (`react` + `oxc` rules) |

### `package.json` scripts
| Command | Action |
| --- | --- |
| `npm run dev` | Start Vite dev server on `http://localhost:5173` with backend proxy |
| `npm run build` | Bundle optimized production static assets into `dist/` |
| `npm run preview` | Serve the production `dist/` build locally |
| `npm run lint` | Run `oxlint` with rules from `.oxlintrc.json` |
| `npm test` | Run Vitest (use `npx vitest run` for a single non-watch pass) |

---

## 3. Directory Structure

```text
frontend/
├── .env.example                 # Template for public Vite env vars (copy to .env)
├── .oxlintrc.json               # Oxlint configuration (react, oxc plugins)
├── index.html                   # HTML shell, metadata, theme color (#164B35), favicon
├── package.json                 # Dependencies and scripts
├── vercel.json                  # /api/v1/* proxy rewrite, SPA fallback & security headers
├── vite.config.js               # Port 5173, backend dev proxy, Vitest jsdom config
├── public/
│   ├── favicon.svg
│   ├── icons.svg
│   └── images/                  # Real orchard & mango photography served statically
│       ├── bangalore.png
│       ├── banganapalli.jpg
│       ├── hero-bucket.jpg
│       ├── neelam.jpg
│       ├── orchard-story.jpg
│       └── totapuri.jpg
└── src/
    ├── main.jsx                 # React root mount + global CSS imports
    ├── App.jsx                  # BrowserRouter, providers, full route table
    ├── index.css                # Storefront design system, header (#FDE7D7), responsive rules
    ├── manage.css               # Staff console layout, tables, and ON/OFF toggle styling
    ├── App.css
    ├── api/
    │   └── client.js            # Fetch wrapper, CSRF bootstrap, cookie auth, typed ApiError
    ├── config/
    │   └── siteConfig.js        # Env vars, localStorage/sessionStorage keys, route helpers
    ├── lib/
    │   └── format.js            # en-IN currency, weight, IST time, phone/PIN validators, safe paths
    ├── context/
    │   ├── StoreContext.jsx     # StoreSettings, FAQs, ordersPaused guard, refreshSettings
    │   ├── AuthContext.jsx      # Session hydration, email/Google login, logout listeners
    │   └── CartContext.jsx      # Guest cart, server cart, one-time merge, Buy Now state
    ├── components/
    │   ├── BrandMark.jsx        # Brand logo mark (normal & inverted)
    │   ├── GoogleSignInButton.jsx # Google Identity Services loader & client ID fallback
    │   ├── Layout.jsx           # Storefront navbar, mobile drawer, sample banner, footer
    │   ├── ManageLayout.jsx     # Console sidebar, mobile drawer, sidebar ordering switch
    │   ├── ManageRoute.jsx      # Auth + staff + permission guard for /manage/*
    │   ├── MangoBucketIntro.jsx # First-visit SVG bucket animation (< 3s, skippable)
    │   ├── OrderSessionToggle.jsx # Sliding ON/OFF ordering switch (card & sidebar variants)
    │   ├── PasswordInput.jsx    # Accessible show/hide password input
    │   ├── ProtectedRoute.jsx   # Auth guard for customer routes
    │   ├── Skeletons.jsx        # Loading skeletons
    │   └── StatusBadge.jsx      # Order & COD status badges
    ├── pages/
    │   ├── HomePage.jsx
    │   ├── ShopPage.jsx
    │   ├── ProductPage.jsx
    │   ├── CartPage.jsx
    │   ├── CheckoutPage.jsx
    │   ├── OrderConfirmationPage.jsx
    │   ├── OrdersPage.jsx
    │   ├── AccountPage.jsx
    │   ├── AuthPages.jsx        # LoginPage, RegisterPage, ForgotPasswordPage, ResetPasswordPage
    │   ├── FarmPage.jsx
    │   ├── HelpPage.jsx
    │   └── NotFoundPage.jsx
    ├── pages/manage/
    │   ├── ManageOverviewPage.jsx
    │   ├── ManageOrdersPage.jsx
    │   ├── ManageOrderDetailPage.jsx
    │   ├── ManageCustomersPage.jsx
    │   ├── ManageCatalogPage.jsx
    │   ├── ManageSettingsPage.jsx
    │   └── ManageTeamPage.jsx
    └── test/
        ├── setup.js             # jest-dom setup
        ├── app.test.jsx         # 13 storefront & manage console integration tests
        ├── format.test.js       # 6 formatting & validation unit tests
        └── intro.test.jsx       # 5 intro animation accessibility/session tests
```

---

## 4. How to Download, Install & Run Locally

### Prerequisites
- **Node.js** 18+ (20+ recommended) and `npm`
- **Git** (to clone the repository)
- The **Django backend** running locally (see [root README.md](../README.md#13-local-development-setup-windows-powershell)) for live data, login, cart sync, and orders

### Step-by-step (Windows PowerShell)

1. **Download / clone the project and enter `frontend/`:**
   ```powershell
   git clone <YOUR_GITHUB_REPO_URL> GetMango
   cd GetMango\frontend
   ```
   *(If you already have the repository locally, just `cd frontend`.)*

2. **Install dependencies:**
   ```powershell
   npm install
   ```

3. **Create your local `.env` file from the template:**
   ```powershell
   Copy-Item .env.example .env
   ```
   The defaults work immediately for localhost:
   ```dotenv
   VITE_API_BASE_URL=
   VITE_DEV_PROXY_TARGET=http://127.0.0.1:8000
   VITE_SHOW_SAMPLE_BANNER=false
   VITE_GOOGLE_CLIENT_ID=
   ```

4. **Start the Django backend in a separate terminal (from repo root):**
   ```powershell
   .\venv\Scripts\python.exe backend\manage.py runserver 127.0.0.1:8000
   ```

5. **Start the frontend dev server:**
   ```powershell
   npm run dev
   ```
   Open `http://localhost:5173/`.

### Running from the repo root (optional shortcuts)
```powershell
npm --prefix frontend install
npm --prefix frontend run dev
npm --prefix frontend run build
```

---

## 5. Frontend ↔ Backend Connectivity (Complete Guide)

Get Mango uses **cookie-based Django session authentication + CSRF protection** (`credentials: 'include'`), **not** `localStorage` JWT tokens. Because cookies and CSRF depend on origin matching, there are three supported ways to connect the frontend to the backend:

### Mode 1: Local Development (Vite Dev Proxy — Automatic)
Configured in [vite.config.js](vite.config.js):

```text
Browser (http://localhost:5173)
   │  fetch('/api/v1/...')
   ▼
Vite Dev Server (port 5173)
   ├── /api    ──► http://127.0.0.1:8000
   ├── /admin  ──► http://127.0.0.1:8000
   ├── /static ──► http://127.0.0.1:8000
   └── /media  ──► http://127.0.0.1:8000
```

- **Frontend env:** Keep `VITE_API_BASE_URL=` **empty** and `VITE_DEV_PROXY_TARGET=http://127.0.0.1:8000`.
- `changeOrigin: false` preserves the original `Host` header, so session and CSRF cookies stay strictly first-party on `localhost:5173`.
- **Backend env (`backend/.env`):** `DJANGO_ENV=development` automatically allows `localhost` / `127.0.0.1` in `ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS`, and `CORS_ALLOWED_ORIGINS` with `SESSION_COOKIE_SAMESITE=Lax` and `*_COOKIE_SECURE=False`.

---

### Mode 2: Production — Vercel Rewrite Proxy (Recommended)
Configured in [vercel.json](vercel.json):

```json
{
  "rewrites": [
    {
      "source": "/api/v1/:path*/",
      "destination": "https://getmango-backend.onrender.com/api/v1/:path*/"
    },
    {
      "source": "/api/v1/:path*",
      "destination": "https://getmango-backend.onrender.com/api/v1/:path*/"
    },
    {
      "source": "/((?!api/).*)",
      "destination": "/index.html"
    }
  ]
}
```

```text
Browser (https://getmangoo.vercel.app)
   │  fetch('/api/v1/...')   [First-party HTTPS cookies]
   ▼
Vercel Edge Rewrite Proxy
   │  https://getmango-backend.onrender.com/api/v1/...
   ▼
Render (Django 6.1 + DRF)
```

**Why this is recommended:**
- Cookies remain **first-party** on your storefront domain (`getmangoo.vercel.app`).
- Works reliably across Safari/iOS, Brave, and strict browser privacy settings without third-party cookie blocking.
- Requires **zero** frontend API URL hardcoding inside the JS bundle.

**What to set to connect:**
- **Frontend (Vercel Env):**
  - `VITE_API_BASE_URL=` *(leave empty!)*
  - If your Render backend URL differs, update the `destination` URLs in `frontend/vercel.json` and redeploy.
- **Backend (Render Env):**
  - `DJANGO_ALLOWED_HOSTS=.onrender.com,getmangoo.vercel.app`
  - `DJANGO_CSRF_TRUSTED_ORIGINS=https://getmangoo.vercel.app`
  - `DJANGO_CORS_ALLOWED_ORIGINS=https://getmangoo.vercel.app`
  - `PUBLIC_SITE_URL=https://getmangoo.vercel.app`
  - `SESSION_COOKIE_SAMESITE=Lax` and `CSRF_COOKIE_SAMESITE=Lax`
  - `SESSION_COOKIE_SECURE=True` and `CSRF_COOKIE_SECURE=True`

---

### Mode 3: Production — Direct Cross-Origin (`VITE_API_BASE_URL`)
Use this only if you want the browser to call Render directly without the Vercel rewrite proxy:

```text
Browser (https://getmangoo.vercel.app)
   │  fetch('https://getmango-backend.onrender.com/api/v1/...')
   ▼
Render (Django 6.1 + DRF)  [Cross-origin CORS + SameSite=None cookies]
```

**What to set to connect:**
- **Frontend (Vercel Env):**
  - `VITE_API_BASE_URL=https://getmango-backend.onrender.com` *(no trailing slash!)*
- **Backend (Render Env):**
  - `DJANGO_CORS_ALLOWED_ORIGINS=https://getmangoo.vercel.app` *(exact origin; wildcard `*` is forbidden with credentials)*
  - `DJANGO_CSRF_TRUSTED_ORIGINS=https://getmangoo.vercel.app`
  - `SESSION_COOKIE_SAMESITE=None` and `CSRF_COOKIE_SAMESITE=None`
  - `SESSION_COOKIE_SECURE=True` and `CSRF_COOKIE_SECURE=True`
- Note: Browsers that block third-party cookies may break login in this mode—prefer Mode 2 whenever possible.

---

### How CSRF & Session Authentication Handshake Works (`src/api/client.js`)
1. On app load, `AuthProvider` calls `GET /api/v1/auth/csrf/` (setting the `csrftoken` cookie and caching the token in memory) and then `GET /api/v1/auth/me/`.
2. For every unsafe request (`POST`, `PATCH`, `PUT`, `DELETE`), `apiRequest()`:
   - Reads `csrftoken` from `document.cookie` (or cached fallback from JSON responses).
   - If missing, automatically calls `ensureCsrfToken()` (`GET /api/v1/auth/csrf/`) first.
   - Attaches `X-CSRFToken: <token>` and `credentials: 'include'`.
   - Sets `Content-Type: application/json` automatically unless the body is `FormData` (used for image uploads and variety+pack creation).
3. Whenever the backend returns `{ csrfToken: "..." }` (after login, register, Google login, logout, or password change—because Django rotates the CSRF token on auth changes), `client.js` automatically refreshes `cachedCsrfToken`.
4. **Misconfigured deployment detection:** If an API route accidentally returns `text/html` instead of `application/json` (for example, SPA fallback caught `/api/v1/*`), `client.js` throws a clear `ApiError` with code `backend_not_configured` explaining how to fix `VITE_API_BASE_URL` or `frontend/vercel.json`.

### How Google Sign-In ("Continue with Google") Connects
1. If `VITE_GOOGLE_CLIENT_ID` is set in frontend `.env`, `GoogleSignInButton` uses it immediately.
2. If `VITE_GOOGLE_CLIENT_ID` is empty, it automatically queries **`GET /api/v1/auth/google/`** on the backend to check `enabled` and fetch `client_id` (`GOOGLE_OAUTH_CLIENT_ID`).
3. If neither is configured, it renders a disabled button with setup instructions.
4. When configured, it dynamically loads `https://accounts.google.com/gsi/client`, renders the Google pill button, receives the Google ID token (`response.credential`), and sends it to **`POST /api/v1/auth/google/`** where Django verifies signature, audience, issuer, and `email_verified`.
5. In Google Cloud Console, your **Authorized JavaScript origins** must include every frontend origin (`http://localhost:5173` and `https://getmangoo.vercel.app`).

---

## 6. Environment Variables Reference

Copy [`.env.example`](.env.example) to `frontend/.env`.

> **Security rule:** Never put `DATABASE_URL`, `DJANGO_SECRET_KEY`, `AWS_SECRET_ACCESS_KEY`, or SMTP passwords in `frontend/.env`. Every `VITE_*` variable is embedded into public browser JavaScript at build time.

| Variable | Default | Used When | Description |
| --- | --- | --- | --- |
| `VITE_API_BASE_URL` | `""` (empty) | Build & Runtime | Leave empty for Vite dev proxy & Vercel rewrite proxy (recommended). Set to `https://<your-backend>` (no trailing slash) only for direct cross-origin requests. |
| `VITE_DEV_PROXY_TARGET` | `http://127.0.0.1:8000` | Local `npm run dev` only | Local Django backend target used by `vite.config.js`. Ignored by Vercel builds. |
| `VITE_SHOW_SAMPLE_BANNER` | `false` | Build & Runtime | Fallback flag for showing the sample catalog banner (`true` \| `false`). Backend `StoreSettings.show_sample_notice` overrides when fetched. |
| `VITE_GOOGLE_CLIENT_ID` | `""` (empty) | Build & Runtime | Optional public Google OAuth 2.0 Web Client ID. If blank, fetched automatically from backend `GET /api/v1/auth/google/`. |

*(Remember: after changing any `VITE_*` variable in Vercel or locally, restart Vite / trigger a Vercel redeploy.)*

---

## 7. API Client Map (`src/api/client.js`)

All network calls go through domain-grouped exports in [src/api/client.js](src/api/client.js), throwing typed `ApiError` objects (`status`, `code`, `fields`, `data`, `message`):

| Export | Methods | Backend Prefix |
| --- | --- | --- |
| `authApi` | `initCsrf`, `me`, `register`, `login`, `getGoogleConfig`, `loginWithGoogle`, `logout`, `updateProfile`, `changePassword`, `requestPasswordReset`, `confirmPasswordReset` | `/api/v1/auth/*` |
| `catalogApi` | `getSettings`, `listVarieties(params)`, `getVariety(slug)`, `lookupPacks(ids)`, `checkPincode(pincode)` | `/api/v1/catalog/*` |
| `accountApi` | `listAddresses`, `createAddress`, `updateAddress(id, payload)`, `deleteAddress(id)` | `/api/v1/account/addresses/*` |
| `cartApi` | `get`, `addItem(pack_id, quantity)`, `updateItem(pack_id, quantity)`, `removeItem(pack_id)`, `mergeGuest(merge_id, items)` | `/api/v1/cart/*` |
| `checkoutApi` | `quote(items, pincode)`, `placeOrder(payload)`, `recoverAttempt(idempotencyKey)` | `/api/v1/checkout/*` |
| `ordersApi` | `list(page)`, `detail(reference)`, `cancel(reference, reason)` | `/api/v1/orders/*` |
| `manageApi` | `overview`, `listOrders`, `getOrder`, `orderAction`, `listCustomers`, `getCatalog`, `createVariety`, `updateVariety`, `deleteVariety`, `createPack`, `updatePack`, `deletePack`, `createPincode`, `updatePincode`, `deletePincode`, `getOrderingStatus`, `updateOrderingStatus`, `getSettings`, `updateSettings`, `listTeam`, `createManager`, `updateTeamUser` | `/api/v1/manage/*` |

---

## 8. State Management & Browser Storage

### React Contexts (`src/context/`)
1. **`StoreContext.jsx`**
   - Fetches `/api/v1/catalog/settings/` on mount.
   - Exposes `{ settings, loading, error, ordersPaused, refreshSettings }`.
   - `ordersPaused` is strictly `!loading && !error && settings.ordering_open === false`—so a temporary backend outage never falsely shows "Orders are currently paused".
2. **`AuthContext.jsx`**
   - Hydrates session via `initCsrf()` + `me()`.
   - Uses `authEpochRef` so a slow mount-time `401` cannot overwrite a newer successful login/register.
   - Supports logout listeners (`registerLogoutListener`) so other contexts (like `CartContext`) wipe in-memory private data immediately on sign-out.
3. **`CartContext.jsx`**
   - Switches seamlessly between guest `localStorage` cart (priced live via `/api/v1/catalog/packs/`) and authenticated server cart (`/api/v1/cart/`).
   - **Idempotent login merge:** Generates a persistent `merge_id` before calling `/api/v1/cart/merge/`, and removes guest storage **only after** the backend confirms success (retaining items safely if the network drops).
   - **Isolated Buy Now:** Uses `sessionStorage` so a single-item Buy Now checkout leaves existing cart items untouched.

### Browser Storage Keys (`src/config/siteConfig.js`)
| Key | Storage | Purpose |
| --- | --- | --- |
| `getmango_intro_seen_v1` | `sessionStorage` | Tracks that `MangoBucketIntro` already played in this browser tab |
| `getmango_guest_cart_v1` | `localStorage` | Guest cart `{ merge_id, items: [{ pack_id, quantity }] }` |
| `getmango_buy_now_v1` | `sessionStorage` | Single pack selected for **Buy now** checkout |
| `getmango_checkout_attempt_v1` | `sessionStorage` | Idempotency key for recovering dropped checkout responses |

---

## 9. Routes & Access Guards

Defined in [src/App.jsx](src/App.jsx):

### Customer Storefront Routes (`<Layout>`)
| Path | Component | Guard |
| --- | --- | --- |
| `/` | `HomePage` | Public |
| `/shop` | `ShopPage` | Public |
| `/mangoes/:slug` | `ProductPage` | Public |
| `/cart` | `CartPage` | Public |
| `/checkout` | `CheckoutPage` | `ProtectedRoute` (redirects to `/login?next=...`) |
| `/orders` | `OrdersPage` | `ProtectedRoute` |
| `/orders/:reference` | `OrderConfirmationPage` | `ProtectedRoute` |
| `/account` | `AccountPage` | `ProtectedRoute` |
| `/login` | `LoginPage` | Public (shared by Customer, Manager & Admin) |
| `/register` | `RegisterPage` | Public |
| `/forgot-password` | `ForgotPasswordPage` | Public |
| `/reset-password` | `ResetPasswordPage` | Public (`?uid=&token=`) |
| `/our-farm` | `FarmPage` | Public |
| `/help` | `HelpPage` | Public |
| `*` | `NotFoundPage` | Public |

### Operations Console Routes (`<ManageRoute>` + `<ManageLayout>`)
| Path | Component | Requirement |
| --- | --- | --- |
| `/manage` | `ManageOverviewPage` | Any staff (`can_access_console`) |
| `/manage/orders` | `ManageOrdersPage` | Any staff |
| `/manage/orders/:reference` | `ManageOrderDetailPage` | Any staff |
| `/manage/customers` | `ManageCustomersPage` | `requirePerm="can_view_customers"` |
| `/manage/catalog` | `ManageCatalogPage` | `requirePerm="can_manage_catalog"` |
| `/manage/settings` | `ManageSettingsPage` | `requireAdmin` (Superuser only) |
| `/manage/team` | `ManageTeamPage` | `requireAdmin` (Superuser only) |

> `isSafeInternalPath()` in `src/lib/format.js` validates post-login `?next=` redirect targets, rejecting external URLs (`//`, `://`) and `/admin` paths.

---

## 10. Key Components & UI Features

- **`MangoBucketIntro.jsx`:** Animated layered wooden orchard bucket with clipped golden mangoes dropping in and an expanding soft-oval aperture reveal over the real homepage underneath.
  - Plays **only on `/`**, **once per tab session** (`sessionStorage`), and **never** when `prefers-reduced-motion: reduce` is enabled in the OS/browser.
  - Dismissible via **Skip** button, **`Escape`** key, auto-finishes at `~2.2s` (hard safety cap `2.85s`).
  - *Tip:* To replay during testing, clear `sessionStorage` key `getmango_intro_seen_v1` in DevTools (and ensure OS reduced-motion is off).
- **`OrderSessionToggle.jsx`:** Reusable accessible `role="switch"` sliding ON/OFF button (`variant="sidebar"` and `variant="card"` with optional `showNoteEditor`). Updates backend via `PATCH /api/v1/manage/ordering-status/` and immediately calls `refreshSettings()`.
- **`GoogleSignInButton.jsx`:** Lazy-loads Google Identity Services, auto-reads backend client ID if not set in Vite env, displays clear setup hint when unconfigured.
- **`PasswordInput.jsx`:** Accessible password field with show/hide eye toggle.
- **`Layout.jsx`:** Warm orange-tinted sticky header (`#FDE7D7`), skip-to-content link, conditional sample notice banner, dynamic **Admin Console / Manager Console** button for staff, live cart badge (`aria-live="polite"`), mobile menu drawer, and footer hiding unconfigured contacts.
- **`public/images/`:** Uses real photographs for the hero, farm story, and mango varieties (no AI placeholder illustrations).

---

## 11. Deploying the Frontend to Vercel

1. **Import the repository** into Vercel and set:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
2. **Verify `frontend/vercel.json`:** Confirm the `/api/v1/:path*` rewrite destinations point to your live Render backend URL (currently `https://getmango-backend.onrender.com`).
3. **Set Vercel Environment Variables:**
   - Recommended (rewrite proxy mode): leave `VITE_API_BASE_URL` **empty**.
   - `VITE_SHOW_SAMPLE_BANNER=false` (once real catalog data is live).
   - `VITE_GOOGLE_CLIENT_ID=` (optional; automatically fetched from backend if left blank).
4. **Configure the Backend to trust Vercel:**
   - Add your Vercel domain to `DJANGO_ALLOWED_HOSTS`, `DJANGO_CSRF_TRUSTED_ORIGINS`, `DJANGO_CORS_ALLOWED_ORIGINS`, and `PUBLIC_SITE_URL` on Render.
5. **Security Headers:** `frontend/vercel.json` automatically sends `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin`, and `X-Frame-Options: DENY`.
6. **Deploy** and verify `https://<your-site>/api/v1/health/ready/` returns `{"status": "ok"}`.

---

## 12. Testing, Linting & Build

Run inside `frontend/` (24 automated tests total):

```powershell
# Run all tests once (non-watch)
npx vitest run --reporter=verbose

# Run linter
npm run lint

# Create production bundle in dist/
npm run build

# Preview production bundle locally
npm run preview
```

| Test File | Tests | What It Verifies |
| --- | :---: | --- |
| `src/test/app.test.jsx` | 13 | Add pack to existing variety, create new variety with multiple packs atomically, homepage rendering & hidden unconfigured contacts, deep-link intro skip, password toggle, 404 page, manager login redirect to `/manage`, ordering ON/OFF switch, paused banner error guard, Google button setup guidance, `/account` old/new password vs. Google email-link flow, hide/restore/delete catalog UI |
| `src/test/format.test.js` | 6 | `en-IN` paise formatting, kg/g formatting, Indian mobile normalization/rejection, 6-digit PIN validation, safe redirect check |
| `src/test/intro.test.jsx` | 5 | First-visit render & Skip, `Escape` dismissal, `< 3s` auto-dismiss, `prefers-reduced-motion` skip, once-per-tab `sessionStorage` flag |

---

## 13. Troubleshooting Connectivity Issues

| Symptom | Likely Cause | Fix |
| --- | --- | --- |
| `Unable to reach the Get Mango backend API` (`network_error`) | Django server isn't running on port `8000` (local) or Render is unreachable/sleeping | Start `backend\manage.py runserver 127.0.0.1:8000` locally, or wait for Render free tier wake-up and verify `/api/v1/health/ready/`. |
| `received HTML instead of JSON` (`backend_not_configured`) | Deployed SPA returned `index.html` for `/api/v1/*` | Ensure `frontend/vercel.json` contains the `/api/v1/*` rewrite rules pointing to Render, or set `VITE_API_BASE_URL` and redeploy. |
| `403 Forbidden` / CSRF error on login or POST | Origin missing from `DJANGO_CSRF_TRUSTED_ORIGINS` or stale cookie | Add frontend origin (no trailing slash) to `DJANGO_CSRF_TRUSTED_ORIGINS`, keep `SameSite=Lax` with rewrite proxy, hard-refresh browser. |
| Login succeeds, then `/auth/me/` returns `401` on Vercel | Direct cross-origin mode with third-party cookies blocked or `SameSite=Lax` | Switch to **Mode 2 (Vercel rewrite proxy)** with `VITE_API_BASE_URL=""` and `SameSite=Lax`, or enable HTTPS + `SameSite=None; Secure=True` for direct cross-origin. |
| CORS error in browser console | Calling Render directly without allowlisting Vercel | Add exact frontend origin to `DJANGO_CORS_ALLOWED_ORIGINS` (never `*`), or use the Vercel rewrite proxy so requests are same-origin. |
| Google button disabled with setup message | `GOOGLE_OAUTH_CLIENT_ID` not set on backend or `VITE_GOOGLE_CLIENT_ID` | Add Web Client ID to `backend/.env` (or Render env) and restart/redeploy. |
| Google popup says invalid origin | Origin not registered in Google Cloud Console | Add `http://localhost:5173` and `https://getmangoo.vercel.app` to **Authorized JavaScript origins**. |
| `MangoBucketIntro` doesn't play on laptop | OS/browser **reduced motion** enabled, or already played in this tab | Turn off reduced motion or clear `sessionStorage.removeItem('getmango_intro_seen_v1')` on `/`. |

---

## 14. Notes on Current Testing Defaults

- In `CheckoutPage.jsx` and `AccountPage.jsx`, delivery and address fields are currently **optional** (no `*` required markers) for fast local testing; blank PIN codes quote `₹0` delivery fee. Re-enable required fields before public launch.
- Password hint text in `AuthPages.jsx` matches the backend's current 4-character minimum testing policy (`MinimumLengthValidator(min_length=4)`). Update the copy when restoring stronger production validators.
