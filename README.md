# FastAPI Shop — Frontend SPA

![Vue 3](https://img.shields.io/badge/Vue.js-3.5-4FC08D?logo=vuedotjs&logoColor=white)
![Pinia](https://img.shields.io/badge/State-Pinia_3-FFD859)
![Vue Router](https://img.shields.io/badge/Routing-Vue_Router_5-4FC08D)
![Tailwind CSS](https://img.shields.io/badge/Styling-Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white)
![Vite](https://img.shields.io/badge/Bundler-Vite_8-646CFF?logo=vite&logoColor=white)
![Vitest](https://img.shields.io/badge/Tested_with-Vitest-6E9F18?logo=vitest&logoColor=white)

Modern, responsive **Vue 3** Single-Page Application for **FastAPI Shop** — combining a public e-commerce storefront, persistent shopping cart, customer personal account, purchase history, real **PayPal Sandbox** checkout return flows, and a dedicated role-protected **Admin CRM Console** within a unified minimalist monochrome design system.


## Demo

[Live Demo](https://fastapi-shop-web-8x28.onrender.com/)

## Backend

- **GitHub Repository:** [fastapi_store_backend](https://github.com/NikaL25/fastapi_store_backend)
- **Backend API:** [https://fastapi-shop-api-ejrg.onrender.com/](https://fastapi-shop-api-ejrg.onrender.com/)
---

## Table of Contents

1. [Overview & Design System](#1-overview--design-system)
2. [Architecture & Directory Structure](#2-architecture--directory-structure)
3. [State Management (Pinia)](#3-state-management-pinia)
4. [API Layer, Silent Token Refresh & CSRF Security](#4-api-layer-silent-token-refresh--csrf-security)
5. [Application Route Map & Navigation Guards](#5-application-route-map--navigation-guards)
6. [Shopping Cart & PayPal Checkout Lifecycle](#6-shopping-cart--paypal-checkout-lifecycle)
7. [Environment Variables](#7-environment-variables)
8. [Local Development, Linting & Testing](#8-local-development-linting--testing)
9. [Production Build & Static Hosting](#9-production-build--static-hosting)

---

## 1. Overview & Design System

Rather than bolting disparate templates onto an existing storefront, every view across the customer experience and the **Admin CRM** shares one cohesive visual language:

* **High-Contrast Editorial Minimalism:** Clean white surfaces (`bg-white` / `bg-gray-50`), architectural `border-2 border-black` and `border-gray-200` framing, bold geometric typography, and semantic status badges (`StatusBadge.vue`).
* **Compiled Tailwind CSS Pipeline:** Built at bundle time through Vite + PostCSS (`tailwind.config.js`), eliminating runtime CDN scripts for deterministic, fast, CSP-friendly production bundles.
* **Complete UX Feedback States:** Animated skeleton loaders, empty states, inline validation checklists, accessible confirmation modals (`ConfirmModal.vue`), mobile navigation drawers, and non-blocking toast notifications (`ToastContainer.vue`).

---

## 2. Architecture & Directory Structure

```text
frontend/
├── public/
│   └── favicon.ico
├── src/
│   ├── __tests__/
│   │   └── app.spec.js                    # Vitest component, router guard, form & auth-sync tests
│   ├── assets/
│   │   └── main.css                       # Tailwind CSS layers & base layout rules
│   ├── components/
│   │   ├── Header.vue                     # Responsive navbar (Cart badge, Account, Admin CRM link)
│   │   ├── CategoryFilter.vue             # Interactive category sidebar filter
│   │   ├── ProductCard.vue                # Catalog card with stock badges & SVG fallback
│   │   ├── CartItem.vue                   # Quantity controls (+/-) bounded by live stock
│   │   ├── StatusBadge.vue                # Semantic badges for Order, Payment & Role statuses
│   │   ├── ConfirmModal.vue               # Accessible modal replacing native confirm()/alert()
│   │   └── ToastContainer.vue             # Global notification queue UI
│   ├── router/
│   │   └── index.js                       # Route definitions & async auth/RBAC navigation guards
│   ├── services/
│   │   └── api.js                         # Axios instance, CSRF & 401 refresh interceptors, API modules
│   ├── stores/
│   │   ├── auth.js                        # Session lifecycle, RBAC getters & login cart-sync trigger
│   │   ├── cart.js                        # Hybrid localStorage + PostgreSQL persistent cart store
│   │   ├── products.js                    # Catalog state, live search, category filter & sorting
│   │   └── toast.js                       # Reactive toast notification store
│   ├── views/
│   │   ├── HomePage.vue                   # Catalog grid, search bar, price/name sorting & skeletons
│   │   ├── ProductDetailPage.vue          # Product view with stock indicator & quantity selector
│   │   ├── CartPage.vue                   # Order summary, delivery notes & PayPal checkout trigger
│   │   ├── LoginPage.vue                  # Sign-in form with post-login redirect support
│   │   ├── RegisterPage.vue               # Registration form with live password strength rules
│   │   ├── VerifyEmailPage.vue            # Token confirmation page (/verify-email?token=...)
│   │   ├── ProfilePage.vue                # Personal cabinet (name, email change, password, sessions)
│   │   ├── OrdersHistoryPage.vue          # "My Purchases" list with locked historical prices
│   │   ├── OrderDetailPage.vue            # Receipt details, PayPal pay retry, cancel & reorder
│   │   ├── PaymentSuccessPage.vue         # Server-side PayPal capture verification screen
│   │   ├── PaymentCancelPage.vue          # Graceful cancelled-checkout recovery screen
│   │   └── admin/                         # Protected Admin CRM Console
│   │       ├── AdminLayout.vue            # CRM shell & navigation bar
│   │       ├── AdminDashboardPage.vue     # KPI cards, revenue metrics, latest orders & users
│   │       ├── AdminUsersPage.vue         # Customer search, role filter & soft-delete actions
│   │       ├── AdminUserDetailPage.vue    # Customer profile, ordered-products stats & history
│   │       ├── AdminProductsPage.vue      # Product inventory table & inline category manager
│   │       ├── AdminProductFormPage.vue   # Create/Edit product form + Cloudinary/file image upload
│   │       ├── AdminOrdersPage.vue        # Order & payment status filtering and search
│   │       └── AdminOrderDetailPage.vue   # Fulfillment status workflow & PayPal audit metadata
│   ├── App.vue                            # Root layout initializing cart & auth session
│   └── main.js                            # Vue 3 + Pinia + Router bootstrap
├── .env.example
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
└── vite.config.js
```

---

## 3. State Management (Pinia)

Each store adheres to the **Single Responsibility Principle**:

* **`useAuthStore` (`stores/auth.js`):** Bootstraps current user state via `GET /api/auth/me` once prior to route resolution, exposes `isAuthenticated` and `isAdmin` (`role === 'ADMIN'`), coordinates login/registration/logout/logout-all, and triggers guest-to-server cart synchronization on sign-in.
* **`useCartStore` (`stores/cart.js`):** Maintains `{ product_id: quantity }` locally for guests while syncing seamlessly with PostgreSQL (`/api/cart/me`, `/api/cart/sync`) for authenticated customers. Prices and totals are always computed by the backend.
* **`useProductsStore` (`stores/products.js`):** Manages product and category collections, client-side instant search, category filtering, and sorting (`newest`, `price_asc`, `price_desc`, `name_asc`).
* **`useToastStore` (`stores/toast.js`):** Provides non-intrusive `success`, `error`, and `info` notifications across components and API interceptors.

---

## 4. API Layer, Silent Token Refresh & CSRF Security

All HTTP communication is centralized in `src/services/api.js`:

```mermaid
sequenceDiagram
    participant UI as Vue View / Pinia Store
    participant Axios as api.js Interceptors
    participant API as FastAPI Backend

    UI->>Axios: Mutating request (POST / PUT / PATCH / DELETE)
    Axios->>Axios: Attach X-CSRF-Token (from shop_csrf_token) & credentials
    Axios->>API: Request with HttpOnly cookies
    alt Access Token Valid
        API-->>UI: 200 / 201 JSON Response
    else 401 Token Expired
        API-->>Axios: 401 Unauthorized
        Axios->>API: Single-flight POST /api/auth/refresh
        API-->>Axios: Rotated tokens + updated cookies
        Axios->>API: Replay original request automatically
        API-->>UI: 200 JSON Response
    end
```

* **Single-Flight Refresh Queue:** If multiple requests fail with `401` simultaneously, only **one** `/api/auth/refresh` call is sent; queued requests await the rotated token and retry transparently. If the refresh session itself is expired or revoked, local auth state is cleared cleanly and the user is notified via toast.

---

## 5. Application Route Map & Navigation Guards

`router.beforeEach` initializes authentication state before evaluating route metadata (`guestOnly`, `requiresAuth`, `requiresAdmin`):

| Path | Guard | Purpose |
| :--- | :--- | :--- |
| `/` | Public | Product catalog with category sidebar, search & sorting |
| `/product/:id` | Public | Detailed product page with live stock & quantity picker |
| `/cart` | Public | Shopping cart, server-calculated totals & checkout |
| `/login`, `/register` | `guestOnly` | Customer authentication (redirects signed-in users) |
| `/verify-email` | Public | Confirms registration or pending email-change token |
| `/profile` | `requiresAuth` | Personal details, email change, password update & active sessions |
| `/orders`, `/orders/:id` | `requiresAuth` | Purchase history, locked item prices, cancel & 1-click reorder |
| `/payment/success` | `requiresAuth` | Triggers backend PayPal `capture` and renders verified receipt |
| `/payment/cancel` | `requiresAuth` | Marks pending checkout cancelled and offers retry |
| `/admin` | `requiresAdmin` | CRM Dashboard (real-time PostgreSQL KPIs & revenue) |
| `/admin/users`, `/admin/users/:id` | `requiresAdmin` | Customer directory, ordered-item analytics & soft delete |
| `/admin/products`, `/new`, `/:id/edit` | `requiresAdmin` | Full product & category CRUD + validated image upload |
| `/admin/orders`, `/admin/orders/:id` | `requiresAdmin` | Order list & fulfillment status transitions |

> **Security Note:** Route guards exist for UX convenience; every `/api/admin/*` and user-scoped endpoint independently enforces JWT & RBAC authorization on the FastAPI backend.

---

## 6. Shopping Cart & PayPal Checkout Lifecycle

1. **Guest Browsing:** Visitors add items to cart (`localStorage` + backend price/stock validation).
2. **Sign-In Merge:** Upon login or registration, `POST /api/cart/sync` merges guest items into the user's persistent PostgreSQL cart, clamping quantities to available stock.
3. **Idempotent Order Creation:** Clicking **Place Order & Pay with PayPal** sends `POST /api/orders` with a generated `Idempotency-Key` UUID so accidental double-clicks never create duplicate orders.
4. **Real PayPal Sandbox Approval & Server Capture:**
   * Frontend calls `POST /api/payments/paypal/create-order/{order_id}` and redirects the browser to PayPal's official Sandbox checkout (`approve_url`).
   * After buyer approval, PayPal redirects back to `/payment/success?order_id=...&token=...`.
   * `PaymentSuccessPage.vue` invokes `POST /api/payments/paypal/capture/{order_id}` on the backend, displaying **Payment Confirmed** only after server-to-server verification succeeds.

---

## 7. Environment Variables

Copy `.env.example` to `.env`:

```env
# Local development (uses Vite dev proxy in vite.config.js -> http://localhost:8000):
VITE_API_BASE_URL=/api

# Production (points directly to your deployed Render FastAPI Web Service):
# VITE_API_BASE_URL=https://fastapi-shop-api.onrender.com/api
```

---

## 8. Local Development, Linting & Testing

Requirements: **Node.js `>= 20.19` / `>= 22.12`** and **pnpm**.

```bash
cd frontend

# Install dependencies
pnpm install

# Start Vite dev server at http://localhost:5173
pnpm dev

# Run unit & component tests (Vitest + Vue Test Utils)
pnpm test

# Run Oxlint + ESLint static analysis
pnpm lint

# Format source files with Prettier
pnpm format
```

---

## 9. Production Build & Static Hosting

```bash
pnpm build
```

Outputs minified assets into `frontend/dist/`.

When deploying to **Render Static Site**, **Vercel**, **Netlify**, or **Cloudflare Pages**:
1. Set **Root Directory** to `frontend`, **Build Command** to `pnpm install && pnpm build`, and **Publish Directory** to `dist`.
2. Set environment variable `VITE_API_BASE_URL=https://<your-render-backend>.onrender.com/api`.
3. Add an SPA **Rewrite Rule** (`/*` → `/index.html`, HTTP `200`) so direct browser refreshes on client routes (`/orders`, `/profile`, `/admin`) resolve cleanly.
