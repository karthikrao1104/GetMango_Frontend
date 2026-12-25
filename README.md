# Get Mango — Frontend

The React storefront and staff management console for **Get Mango**, a direct-from-farm mango ordering platform built around a **Cash on Delivery (COD) call-to-confirm** flow (no online payment gateways).

> For backend setup and API details, see the root [README.md](../README.md).

## Features

- **Customer Storefront:** Browse mango varieties, search/filter/sort packs, check PIN serviceability, manage a guest or signed-in cart (with automatic merge on login), place COD orders, and track or cancel orders awaiting confirmation.
- **Auth & Security:** Email/password login, optional **Continue with Google**, forgot/reset password, and in-account password management.
- **Staff Console (`/manage`):** Unified login redirects Admins and Managers to order management, call queue, live ON/OFF ordering toggle, catalog CRUD (varieties, multi-pack creation, photo uploads, hide/show, safe delete), PIN codes, and team permissions.
- **Polished UX:** Responsive layout, real orchard photography, and a skippable first-visit SVG bucket intro (`prefers-reduced-motion` friendly).

## Tech Stack

- **React 19** + **Vite 8** + **React Router 7**
- **Lucide React** (icons)
- **Vitest** + **Testing Library** (unit/UI tests)
- **Oxlint** (linting)

## Getting Started

**Prerequisites:** Node.js 18+ and the Django backend running locally.

```bash
git clone https://github.com/karthikrao1104/GetMango_Frontend.git
cd GetMango/frontend
npm install
cp .env.example .env      # PowerShell: Copy-Item .env.example .env
npm run dev
```

Open `http://localhost:5173/`.

## Environment Variables

Copy `.env.example` to `.env` and fill only **public** frontend values (never add database URLs, secret keys, or passwords):

| Variable                  | Description                                                                                                                                                                            |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VITE_API_BASE_URL`       | Leave empty when using the Vite dev proxy or a same-origin hosting rewrite proxy (recommended). Set to `<YOUR_BACKEND_URL>` (no trailing slash) only for direct cross-origin requests. |
| `VITE_DEV_PROXY_TARGET`   | Local backend target for Vite dev server (default: `http://127.0.0.1:8000`).                                                                                                           |
| `VITE_SHOW_SAMPLE_BANNER` | `true` or `false` fallback for the sample catalog notice.                                                                                                                              |
| `VITE_GOOGLE_CLIENT_ID`   | Optional public Google OAuth Web Client ID (can also be served from the backend).                                                                                                      |

## Connecting Frontend & Backend

Authentication uses **HTTP-only Django session cookies + CSRF tokens** (`credentials: 'include'`).

- **Local Development:** Leave `VITE_API_BASE_URL` empty. [vite.config.js](vite.config.js) proxies `/api`, `/admin`, `/static`, and `/media` to your local backend.
- **Production (Recommended — Rewrite Proxy):** Configure a `/api/v1/*` rewrite in `vercel.json` pointing to `<YOUR_BACKEND_URL>` and leave `VITE_API_BASE_URL` empty. Requests stay first-party with `SameSite=Lax` cookies.
- **Production (Direct Cross-Origin):** Set `VITE_API_BASE_URL=<YOUR_BACKEND_URL>` on the host, allowlist `<YOUR_FRONTEND_URL>` in the backend CORS and CSRF settings, and use `SameSite=None` + `Secure` cookies over HTTPS.

## Scripts

```bash
npm run dev         # Start dev server (port 5173)
npm run build       # Build production bundle into dist/
npm run preview     # Preview production build
npm run lint        # Run Oxlint
npx vitest run      # Run frontend tests
```

## Project Structure

```text
frontend/
├── public/images/      # Static orchard and variety photos
├── src/
│   ├── api/client.js   # Fetch wrapper, CSRF handling & API endpoints
│   ├── components/     # Layout, guards, intro animation, Google button, toggles
│   ├── config/         # Env bindings, storage keys & route constants
│   ├── context/        # AuthContext, CartContext, StoreContext
│   ├── lib/format.js   # INR, weight, IST & validation helpers
│   ├── pages/          # Storefront pages + manage/ console pages
│   └── test/           # Vitest test suites
├── vercel.json         # Hosting rewrite & security headers template
└── vite.config.js      # Vite proxy & Vitest config
```
