# Mini ERP + CRM Operations Portal

A full-stack operations portal for a wholesale/distribution business. It covers customer CRM, products, inventory movements, and the complete sales-challan lifecycle.

## Features

- JWT login with ADMIN, SALES, WAREHOUSE, and ACCOUNTS role enforcement.
- Customer CRM with filters, pagination, details, and follow-up history.
- Product catalogue, SKU uniqueness, low-stock alerts, and inventory adjustments.
- Immutable stock-movement audit trail with negative-stock protection.
- Draft, confirm, and cancel sales challans with historical line-item snapshots.
- Transaction-safe challan confirmation: all stock validation occurs before deductions.
- Responsive React dashboard populated from live API data.

## Stack

- Frontend: React 18, TypeScript, Vite, React Router, Axios.
- Backend: Node.js, TypeScript, Express, Prisma, Zod, JWT, bcryptjs.
- Database: MySQL 8.

See [architecture](docs/ARCHITECTURE.md) and [API documentation](docs/API_DOCUMENTATION.md).

## Run locally

Prerequisites: Node.js 20+, npm, and MySQL 8+.

1. Create a MySQL database named `mini_erp_crm`.
2. Copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL` and a strong `JWT_SECRET`.
3. Copy `frontend/.env.example` to `frontend/.env` if the API is not at the default URL.
4. Install and initialise the backend:

```bash
cd backend
npm install
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
npm run dev
```

5. In a second terminal, start the frontend:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## Demo users

All demo accounts use password `Admin@123`.

| Role | Email |
|---|---|
| Admin | `admin@example.com` |
| Sales | `sales@example.com` |
| Warehouse | `warehouse@example.com` |
| Accounts | `accounts@example.com` |

## Verification

```bash
cd backend && npm run build && npm test
cd frontend && npm run build
```

The backend integration suite covers login, RBAC, customer creation/follow-up, duplicate SKU protection, stock in/out, negative-stock rejection, draft challans, confirmation rollback, stock movements, and cancellation reversals. It resets the database; rerun `npm run prisma:seed` afterwards to restore presentation data.

## Deployment

- Deploy the frontend as a Vite static site (Vercel, Netlify, or Render) with `VITE_API_BASE_URL` pointing to the public API URL.
- Deploy the backend to a Node host (Render, Railway, Fly.io) with `PORT`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `FRONTEND_URL`, and `NODE_ENV=production`.
- Run Prisma migrations during deployment (`npx prisma migrate deploy`) and configure CORS through `FRONTEND_URL`.

## Scope notes

Confirmed-challan cancellation is implemented as a compensating inventory transaction, never as deletion. User administration and invoice/PDF generation are intentionally out of scope; the supplied roles are seeded for demonstration. The MySQL database should use a managed backup strategy and HTTPS in production.

