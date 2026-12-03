# NLD Logistics API — Backend

Node.js, Express 5, Sequelize ORM, and MySQL backend for the **NLD India Software Pvt. Ltd.** Full Stack Assessment.

---

## Technology Stack

- **Runtime & Framework:** Node.js, Express.js (`^5.3.0`)
- **ORM & Database:** Sequelize (`^6.37.8`), `mysql2` (`^3.26.0`), MySQL 8
- **Authentication & Security:** `jsonwebtoken`, `bcryptjs`, `cors`, `dotenv`
- **Tooling:** `sequelize-cli`, `nodemon`

---

## Folder Structure

```text
backend/
├── .env.example
├── .sequelizerc               # Points sequelize-cli to src/config, models, migrations, seeders
├── package.json
└── src/
    ├── config/
    │   ├── env.js             # Loads backend/.env variables
    │   └── database.js        # MySQL + Sequelize connection config
    ├── models/                # User, Product, Order, OrderItem & associations
    ├── migrations/            # 4 versioned schema migrations
    ├── seeders/               # Idempotent sample product seeder (SKU001-SKU012)
    ├── middleware/
    │   ├── auth.middleware.js # JWT Bearer authentication
    │   ├── rbac.middleware.js # authorizeRoles & authorizeAccess
    │   ├── validate.middleware.js # Payload validation rules
    │   └── error.middleware.js    # AppError, 404, Sequelize/JSON error normalization
    ├── routes/                # /health, /auth, /products, /orders
    ├── controllers/           # HTTP request/response handlers
    ├── services/              # Business logic & ORM transactions
    ├── app.js                 # Express app setup
    └── server.js              # DB auth check & HTTP listener
```

---

## Database Schema

1. **`users`**: `id`, `email` (`UNIQUE`), `password_hash`, `role` (`ADMIN`, `USER`), `access` (`VIEW`, `CREATE` — nullable, for `USER` role only), `created_at`
2. **`products`**: `id`, `name`, `sku` (`UNIQUE`), `stock_qty` (`UNSIGNED`), `price` (`DECIMAL(10, 2)`), `created_at`
3. **`orders`**: `id`, `user_id` (FK → `users.id`), `order_number` (`UNIQUE`), `status` (`PENDING`, `CONFIRMED`, `CANCELLED`), `total_amount` (`DECIMAL(10, 2)`), `created_at`
4. **`order_items`**: `id`, `order_id` (FK → `orders.id`), `product_id` (FK → `products.id`), `quantity` (`UNSIGNED`), `unit_price` (`DECIMAL(10, 2)`), `created_at`

---

## API Endpoints

| Method | Endpoint | Access | Notes |
|---|---|---|---|
| `GET` | `/health` | Public | Returns service & MySQL connection status |
| `POST` | `/auth/register` | Public | Validates unique email, min 6 password, `ADMIN`/`USER`, `VIEW`/`CREATE` (defaults `USER` to `VIEW`) |
| `POST` | `/auth/login` | Public | Verifies credentials and returns JWT + sanitized user |
| `GET` | `/products` | JWT (`ADMIN`, `USER`) | `search` (`name`/`sku`) and pagination (`page`, `limit`) |
| `POST` | `/products` | JWT (`ADMIN`) | Creates product with unique `sku` |
| `PATCH` | `/products/:id` | JWT (`ADMIN`) | Updates `name`, `price`, `stock_qty` inside row-locked transaction |
| `POST` | `/orders` | JWT (`USER` + `CREATE`) | Creates order & deducts stock atomically using transaction + `LOCK.UPDATE` |
| `GET` | `/orders` | JWT (`ADMIN`, `USER`) | Filters (`status`, `from`, `to`), pagination, `created_at DESC`, `item_count`; `ADMIN` sees all orders |
| `POST` | `/orders/:id/cancel` | JWT (`ADMIN`, `USER` + `CREATE`) | Cancels `PENDING`/`CONFIRMED` order and restores stock in transaction |

### Sample Payloads

```json
// POST /auth/register
{ "email": "test@example.com", "password": "Pwd@123", "role": "USER", "access": "CREATE" }

// POST /auth/login
{ "email": "test@example.com", "password": "Pwd@123" }

// POST /products (ADMIN only)
{ "name": "Shipping Crate", "sku": "SKU013", "stock_qty": 50, "price": 45.00 }

// POST /orders (USER CREATE only)
{ "items": [{ "sku": "SKU001", "qty": 2 }, { "sku": "SKU002", "qty": 1 }] }
```

---

## Concurrency, RBAC & Error Handling

- **Role Separation (`rbac.middleware.js`):**
  - **New `USER` (`VIEW`, default):** Read-only access to `GET /products` and own `GET /orders`; blocked (`403`) from creating/updating products, placing orders, or cancelling orders.
  - **`USER` (`CREATE`):** Separate order-placing workflow—can place orders (`POST /orders`), view own orders, and cancel own eligible orders; blocked (`403`) from `POST /products` and `PATCH /products/:id`.
  - **`ADMIN`:** Can add products (`POST /products`), update product details/stock (`PATCH /products/:id`), view all users' orders (`GET /orders`), and cancel eligible orders; blocked (`403`) from `POST /orders`.
- **Row Locking & Atomic Updates:** `POST /orders`, `POST /orders/:id/cancel`, and `PATCH /products/:id` run inside `sequelize.transaction()` with `Transaction.LOCK.UPDATE` (`SELECT ... FOR UPDATE`) in deterministic SKU/ID order to avoid deadlocks. Stock deductions also enforce `stock_qty >= requestedQty` atomically, backed by `INTEGER.UNSIGNED`.
- **Error Normalization:** `error.middleware.js` maps `SequelizeValidationError` and malformed JSON (`SyntaxError`) to `400`, `SequelizeUniqueConstraintError` to `409`, and operational `AppError`s to their exact HTTP status codes.

---

## Environment & Commands

1. Copy `.env.example` to `.env` and set MySQL and JWT values:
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
2. Run setup & start:
   ```bash
   npm install
   npm run db:migrate
   npm run db:seed
   npm run dev        # development with nodemon
   # or: npm start    # production node src/server.js
   ```
