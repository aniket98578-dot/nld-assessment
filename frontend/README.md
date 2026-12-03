# NLD Logistics Portal — Frontend

Angular 22 standalone application for the **NLD India Software Pvt. Ltd.** Full Stack Assessment.

---

## Technology Stack

- **Framework:** Angular 22.3 (Standalone Components, lazy-loaded routes)
- **Language:** TypeScript (`strict: true`)
- **State & Async:** Angular Signals + RxJS (`switchMap`, `debounceTime`, `distinctUntilChanged`, `forkJoin`)
- **Forms & Validation:** Reactive Forms (`EMAIL_PATTERN`, length/numeric/integer bounds, date range checks)
- **Styling:** Custom SCSS (`src/styles.scss` design tokens + component styles)
- **Testing:** Vitest (`ng test`)

---

## Folder Structure

```text
frontend/src/app/
├── core/
│   ├── guards/
│   │   ├── auth.guard.ts          # authGuard & guestGuard
│   │   └── role.guard.ts          # Role & access-based route protection
│   ├── interceptors/
│   │   └── jwt.interceptor.ts     # Attaches Bearer JWT & handles 401 logout
│   └── services/
│       ├── api.constants.ts       # API endpoints, EMAIL_PATTERN, extractApiError
│       ├── auth.service.ts        # Auth state, JWT session, role/access signals
│       ├── product.service.ts     # GET /products, POST /products, PATCH /products/:id
│       ├── cart.service.ts        # Cart signals, stock sync, total calculation
│       └── order.service.ts       # POST /orders, GET /orders, POST /orders/:id/cancel
├── features/
│   ├── auth/
│   │   ├── login/                 # /login
│   │   └── register/              # /register
│   ├── products/product-list/     # /products
│   ├── cart/                      # /cart (USER CREATE only)
│   └── orders/order-list/         # /orders
└── shared/
    ├── components/navbar/         # Role-aware top navigation bar
    └── models/api.models.ts       # Typed request/response interfaces
```

---

## Pages & Role Behavior

1. **Login (`/login`) & Register (`/register`):**
   - Reactive Form validation with strict email pattern (`EMAIL_PATTERN`) and min 6-character password.
   - Supports `ADMIN` and `USER` (`VIEW` or `CREATE` access).
2. **Products (`/products`):**
   - Automatic real-time search by product name or SKU (`debounceTime(300)` + `switchMap`, no search button) and pagination.
   - **`ADMIN`:** Inline **`+ Add Product`** creation and **`Edit / Stock`** row updates.
   - **`USER (CREATE)`:** **Add to Cart** actions capped by live `stock_qty`.
   - **`USER (VIEW)`:** Read-only inventory view with access notice.
3. **Shopping Cart (`/cart` — `USER` with `CREATE` access only):**
   - Live quantity updates, item removal, and order total calculation.
   - On `409 Conflict` (concurrent order depleted stock), automatically refreshes live stock (`Refresh Stock`), highlights out-of-stock items, and switches **Place Order** to **Notify Me** with **Refresh Again** support.
4. **Orders (`/orders`):**
   - Filters by status (`PENDING`, `CONFIRMED`, `CANCELLED`) and date range (`from` / `to`), pagination, item counts, and cancellation of eligible orders.
   - **`ADMIN`:** Views all users' orders with a **Customer** email column.
   - **`USER`:** Views only their own orders.

---

## Role Separation & User Workflows

- **New `USER` (`VIEW` — Default Read-Only):** When a new user registers with `USER` (`VIEW`), they get read-only access—they can search/view products and view their own orders, while **Add to Cart**, `/cart`, **Place Order**, **Cancel Order**, and admin product actions are hidden and restricted.
- **`USER` (`CREATE` — Separate Order-Placing Workflow):** Works separately from `VIEW` and `ADMIN`—can add available products to `/cart`, update quantities, place orders (`POST /orders`), view their own orders, and cancel their own eligible orders (`PENDING`/`CONFIRMED`), but cannot add or edit products.
- **`ADMIN` (Catalog & Order Management):** Can add new products (`+ Add Product`), edit existing product prices and `stock_qty` (`Edit / Stock`), view all customer orders, and cancel eligible orders—does not place orders.

---

## Commands

```bash
# Install dependencies
npm install

# Start development server (http://localhost:4200)
npm start

# Production build
npm run build

# Run unit tests
npm test -- --watch=false
```

> Make sure the backend API is running on `http://localhost:5000` (configured in `src/app/core/services/api.constants.ts`).
