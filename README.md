# NLD Full Stack Assessment

Logistics product inventory and order management application built for the **NLD India Software Pvt. Ltd.** Full Stack Assessment.

> **Current Phase:** Initial Project Setup & Architecture Foundation. Business logic (authentication, JWT issuance, transactional order creation/cancellation, stock deduction, search, and pagination) will be implemented in subsequent phases.

---

## Technology Stack

- **Frontend:** Angular 22 (Standalone Components), TypeScript (strict mode), Reactive Forms, RxJS, Custom SCSS
- **Backend:** Node.js, Express.js, Sequelize ORM, MySQL (`mysql2`), JWT (`jsonwebtoken`), `bcryptjs`

---

## Project Structure

```text
nld-assessment/
├── frontend/                  # Angular standalone application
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
├── backend/                   # Node.js / Express / Sequelize API
│   └── src/
│       ├── config/            # Environment & Sequelize database config
│       ├── models/            # Sequelize models & associations
│       ├── migrations/        # Sequelize schema migrations
│       ├── seeders/
│       ├── controllers/       # HTTP request/response handlers
│       ├── services/          # Business logic layer
│       ├── routes/            # Express API route definitions
│       ├── middleware/        # Auth, RBAC, validation, error handling
│       ├── app.js
│       └── server.js
│
├── .gitignore
└── README.md
```

---

## Database Schema (MySQL + Sequelize)

The schema consists of four tables defined via Sequelize migrations and models:

1. **`users`**: `id`, `email` (UNIQUE), `password_hash`, `role` (`ADMIN`, `USER`), `access` (`VIEW`, `CREATE` — for `USER` role), `created_at`
2. **`products`**: `id`, `name`, `sku` (UNIQUE), `stock_qty` (unsigned), `price`, `created_at`
3. **`orders`**: `id`, `user_id` (FK → `users.id`), `order_number` (UNIQUE), `status` (`PENDING`, `CONFIRMED`, `CANCELLED`), `total_amount`, `created_at`
4. **`order_items`**: `id`, `order_id` (FK → `orders.id`), `product_id` (FK → `products.id`), `quantity` (unsigned), `unit_price`, `created_at`

---

## Planned API Endpoints

| Method | Endpoint | Purpose | Protection |
|---|---|---|---|
| `GET` | `/health` | Service & DB health check | Public |
| `POST` | `/auth/register` | Register user (`ADMIN` / `USER`) | Public |
| `POST` | `/auth/login` | Authenticate user & issue JWT | Public |
| `GET` | `/products` | List and search products | JWT (`ADMIN`, `USER`) |
| `POST` | `/orders` | Create order (transactional stock deduction) | JWT (`ADMIN`, `USER` + `CREATE`) |
| `GET` | `/orders` | Get filtered, paginated orders | JWT (`ADMIN`, `USER`) |
| `POST` | `/orders/:id/cancel` | Cancel eligible order & restore stock | JWT (`ADMIN`, `USER` + `CREATE`) |

---

## Environment Configuration

Copy `backend/.env.example` to `backend/.env` and configure your local MySQL and JWT settings:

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

## Running the Project

### 1. Backend

```bash
cd backend
npm install
# Ensure MySQL is running and database exists, then run migrations:
npm run db:migrate
# Start development server:
npm run dev
```

### 2. Frontend

```bash
cd frontend
npm install
npm start
```

- Frontend runs on `http://localhost:4200`
- Backend runs on `http://localhost:5000`
