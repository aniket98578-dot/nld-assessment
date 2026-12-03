# NLD Full Stack Assessment

Logistics product inventory and order management system built for the **NLD India Software Pvt. Ltd.** Full Stack Assessment.

---

## Technology Stack

- **Frontend:** Angular 22 (Standalone Components), TypeScript (strict mode), Reactive Forms, RxJS, Angular Signals, Custom SCSS
- **Backend:** Node.js, Express.js (v5), Sequelize ORM, MySQL (`mysql2`), JWT (`jsonwebtoken`), `bcryptjs`

---

## Architecture Overview

### Backend (Layered Express + Sequelize)
- **Routes (`src/routes/`):** Map REST endpoints and attach authentication, RBAC, and request-validation middleware.
- **Middleware (`src/middleware/`):**
  - `auth.middleware.js`: Verifies `Authorization: Bearer <token>` JWTs and populates `req.user`.
  - `rbac.middleware.js`: Enforces `role` (`ADMIN`, `USER`) and `USER`-specific `access` (`VIEW`, `CREATE`).
  - `validate.middleware.js`: Validates auth (including strict TLD email checks), product, and order payloads and returns structured `400` errors.
  - `error.middleware.js`: Provides `AppError`, `404` fallback, and centralized JSON error handling (normalizing `SequelizeValidationError`, `SequelizeUniqueConstraintError`, and malformed JSON to `400`/`409`).
- **Controllers (`src/controllers/`):** Thin HTTP adapters delegating to services.
- **Services (`src/services/`):** Business logic, password hashing, JWT issuance, search/pagination, and ORM-managed ACID transactions.
- **Models & Migrations (`src/models/`, `src/migrations/`):** Define the 4 relational tables (`users`, `products`, `orders`, `order_items`) with foreign keys, unique constraints, unsigned stock/quantity columns, and query indexes.

### Concurrency & Transaction Strategy
- **`POST /orders` (`order.service.js`):**
  1. Duplicate SKUs in a request are merged and sorted lexicographically to acquire row locks in a deterministic order (preventing deadlocks).
  2. Wrapped in `sequelize.transaction()` using `Transaction.LOCK.UPDATE` (`SELECT ... FOR UPDATE`) on all requested `products`.
  3. Validates SKU existence and stock availability, then deducts `stock_qty` with an atomic `stock_qty >= requestedQty` condition (`UNSIGNED` column + ORM guard ensure stock never goes negative).
  4. Computes `total_amount` in integer cents from DB unit prices and inserts `Order` + `OrderItem` rows; any failure rolls back the entire transaction.
- **`POST /orders/:id/cancel` (`order.service.js`):**
  - Runs inside `sequelize.transaction()` with `Transaction.LOCK.UPDATE` on the order and its product rows (`id ASC`), restricts cancellation to `PENDING` or `CONFIRMED` orders, restores `stock_qty`, and marks the order `CANCELLED`.

### Role-Based Access Control (RBAC)
- **New `USER` (`VIEW` — Default Read-Only):** Whenever a new `USER` registers without `CREATE` access, they default to least-privilege `VIEW` read-only access—permitted to browse/search products (`GET /products`) and view own orders (`GET /orders`), while restricted (`403` + UI route/action guards) from adding to cart, placing orders, cancelling orders, or managing products.
- **`USER` (`CREATE` — Order-Placing Workflow):** Separate from `VIEW` and `ADMIN`—permitted to browse products, add items to `/cart`, place orders (`POST /orders`), view own orders, and cancel own eligible orders, while restricted (`403`) from adding or editing products.
- **`ADMIN` (Catalog & Order Management):** `access` is `null`; permitted to add products (`POST /products`), update product pricing & `stock_qty` (`PATCH /products/:id`), view all users' orders (`GET /orders`), and cancel eligible orders (`POST /orders/:id/cancel`). Not permitted to place orders (`POST /orders` / `/cart`).

### Frontend (Angular Standalone Architecture)
- **`core/`:** `AuthService`, `ProductService`, `CartService`, `OrderService`, `jwtInterceptor`, `authGuard`, `guestGuard`, and `roleGuard`.
- **`features/` (Lazy-Loaded Pages):**
  1. `auth/login` — User sign-in with Reactive Forms validation
  2. `auth/register` — Registration with `ADMIN`/`USER` role and `VIEW`/`CREATE` access selection
  3. `products/product-list` — Debounced real-time search (`switchMap`, no search button), pagination, `ADMIN` inline product creation & stock/price editing, and `USER (CREATE)` cart actions
  4. `cart` — Quantity updates, item removal, total calculation, transactional order submission (`USER (CREATE)` only), automatic live stock refresh on `409` stock conflicts, and `Notify Me` / `Refresh Stock` handling when items go out of stock
  5. `orders/order-list` — Status and date-range filters, pagination, item counts, customer column for `ADMIN`, and order cancellation
- **`shared/`:** Persistent responsive `Navbar` component and typed API interfaces (`api.models.ts`).

---

## Project Structure

```text
nld-assessment/
├── frontend/
│   └── src/app/
│       ├── core/
│       │   ├── guards/        # authGuard, guestGuard, roleGuard
│       │   ├── interceptors/  # jwtInterceptor
│       │   └── services/      # AuthService, ProductService, CartService, OrderService
│       ├── features/
│       │   ├── auth/
│       │   │   ├── login/
│       │   │   └── register/
│       │   ├── products/
│       │   │   └── product-list/
│       │   ├── cart/
│       │   └── orders/
│       │       └── order-list/
│       ├── shared/
│       │   ├── components/navbar/
│       │   └── models/
│       ├── app.config.ts
│       ├── app.routes.ts
│       └── app.ts
│
├── backend/
│   └── src/
│       ├── config/            # env.js, database.js
│       ├── models/            # User, Product, Order, OrderItem & associations
│       ├── migrations/        # 4 Sequelize schema migrations
│       ├── seeders/           # Sample product seeder (SKU001-SKU012)
│       ├── controllers/       # auth, product, order controllers
│       ├── services/          # auth, product, order services
│       ├── routes/            # Express routes
│       ├── middleware/        # auth, rbac, validate, error middleware
│       ├── app.js
│       └── server.js
│
├── .gitignore
└── README.md
```

---

## Database Schema (MySQL + Sequelize)

1. **`users`**: `id` (PK), `email` (UNIQUE), `password_hash`, `role` (`ADMIN`, `USER`), `access` (`VIEW`, `CREATE` — for `USER` role only), `created_at`
2. **`products`**: `id` (PK), `name`, `sku` (UNIQUE), `stock_qty` (`UNSIGNED`), `price` (`DECIMAL(10, 2)`), `created_at`
3. **`orders`**: `id` (PK), `user_id` (FK → `users.id`), `order_number` (UNIQUE), `status` (`PENDING`, `CONFIRMED`, `CANCELLED`), `total_amount` (`DECIMAL(10, 2)`), `created_at`
4. **`order_items`**: `id` (PK), `order_id` (FK → `orders.id`), `product_id` (FK → `products.id`), `quantity` (`UNSIGNED`), `unit_price` (`DECIMAL(10, 2)`), `created_at`

---

## API Endpoints

| Method | Endpoint | Purpose | Auth & RBAC |
|---|---|---|---|
| `GET` | `/health` | Service & DB health check | Public |
| `POST` | `/auth/register` | Register user (`ADMIN` / `USER`) | Public |
| `POST` | `/auth/login` | Authenticate user & issue JWT | Public |
| `GET` | `/products` | Search & paginate products (`search`, `page`, `limit`) | JWT (`ADMIN`, `USER`) |
| `POST` | `/products` | Create new product | JWT (`ADMIN` only) |
| `PATCH` | `/products/:id` | Update product details or `stock_qty` | JWT (`ADMIN` only) |
| `POST` | `/orders` | Create order (transaction + row lock) | JWT (`USER` with `CREATE` only) |
| `GET` | `/orders` | Filter (`status`, `from`, `to`), paginate, sort `created_at DESC` (`ADMIN`: all, `USER`: own) | JWT (`ADMIN`, `USER`) |
| `POST` | `/orders/:id/cancel` | Cancel `PENDING`/`CONFIRMED` order & restore stock | JWT (`ADMIN`, `USER` with `CREATE`) |

---

## Environment Configuration

Copy `backend/.env.example` to `backend/.env` and configure your MySQL and JWT settings:

```env
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_NAME=nld_assessment
DB_USER=root
DB_PASSWORD=your_mysql_password
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=1d
```

> Never commit `backend/.env` to version control.

---

## Setup & Run Instructions

### 1. Create MySQL Database
Ensure MySQL 8 is running and create the empty schema matching `DB_NAME` in `backend/.env`:
```sql
CREATE DATABASE IF NOT EXISTS nld_assessment;
```

### 2. Backend Setup, Migrations & Seed Data
```bash
cd backend
npm install
npm run db:migrate
npm run db:seed
npm run dev
```
- Backend API runs on `http://localhost:5000` (health check: `http://localhost:5000/health`).
- See [backend/README.md](backend/README.md) for backend details and sample API payloads.

### 3. Frontend Setup & Run
```bash
cd frontend
npm install
npm start
```
- Frontend runs on `http://localhost:4200`.
- See [frontend/README.md](frontend/README.md) for frontend structure, routes, and testing details.

### 4. Frontend Build & Tests
```bash
cd frontend
npm run build
npm test -- --watch=false
```
