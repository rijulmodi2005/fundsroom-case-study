# PROJECT PLAN: MINI ERP + CRM OPERATIONS PORTAL

This document outlines the architecture, database design, API specifications, and development phases for the Mini ERP + CRM Operations Portal.

---

## 1. ARCHITECTURE OVERVIEW

We will implement a layered architecture for the backend and a clean, component-driven architecture for the React frontend.

### Backend Structure (Layered Architecture)
```text
Route Layer (routes/)            --> Express routing, maps URL endpoints to controllers
      ↓
Middleware (middleware/)         --> JWT Auth, RBAC, Validation, Centralized Error Handling
      ↓
Controller Layer (controllers/)  --> Handles HTTP requests, extracts parameters, calls services, sends HTTP responses
      ↓
Service Layer (services/)        --> Business rules & core logic (e.g. stock validation, transaction rollbacks)
      ↓
Repository Layer (Prisma Client) --> Database access & ORM operations
      ↓
Database (MySQL)                 --> Structured persistent data
```

### Frontend Structure
```text
frontend/src/
├── components/                  --> Reusable UI elements (Button, Input, Table, Badges, Modals, Toast, etc.)
├── pages/                       --> Page-level components (Dashboard, Login, Customers, Products, Inventory, Challans)
├── layouts/                     --> Core layouts (DashboardLayout with Sidebar/Header, AuthLayout)
├── context/                     --> React Context for Auth State & Theme
├── services/                    --> Centralized API Client (Axios wrapper & endpoints)
├── hooks/                       --> Custom React hooks (e.g. useDebounce, useAuth)
├── types/                       --> TypeScript type declarations
├── utils/                       --> Helper formatting functions
├── App.tsx                      --> Root app with routing config
└── main.tsx                     --> Entry point
```

---

## 2. DATABASE SCHEMA (MYSQL)

We will use MySQL with Prisma ORM.

### Database Tables & Fields

1. **User**
   - `id` (VARCHAR(36), PK)
   - `name` (VARCHAR(255))
   - `email` (VARCHAR(255), UNIQUE)
   - `password` (VARCHAR(255)) - bcrypt hash
   - `role` (ENUM('ADMIN', 'SALES', 'WAREHOUSE', 'ACCOUNTS'))
   - `createdAt` (DATETIME)
   - `updatedAt` (DATETIME)

2. **Customer**
   - `id` (VARCHAR(36), PK)
   - `name` (VARCHAR(255))
   - `mobile` (VARCHAR(20))
   - `email` (VARCHAR(255))
   - `businessName` (VARCHAR(255))
   - `gstNumber` (VARCHAR(15), NULLABLE)
   - `customerType` (ENUM('RETAIL', 'WHOLESALE', 'DISTRIBUTOR'))
   - `status` (ENUM('LEAD', 'ACTIVE', 'INACTIVE'))
   - `followUpDate` (DATETIME, NULLABLE)
   - `notes` (TEXT, NULLABLE)
   - `createdAt` (DATETIME)
   - `updatedAt` (DATETIME)

3. **CustomerFollowUp**
   - `id` (VARCHAR(36), PK)
   - `customerId` (VARCHAR(36), FK -> Customer)
   - `note` (TEXT)
   - `createdById` (VARCHAR(36), FK -> User)
   - `createdAt` (DATETIME)

4. **Product**
   - `id` (VARCHAR(36), PK)
   - `name` (VARCHAR(255))
   - `sku` (VARCHAR(100), UNIQUE)
   - `category` (VARCHAR(100))
   - `unitPrice` (DECIMAL(12, 2))
   - `currentStock` (INT, Default 0)
   - `minStockAlert` (INT, Default 10)
   - `location` (VARCHAR(255)) - e.g. "Main Warehouse"
   - `createdAt` (DATETIME)
   - `updatedAt` (DATETIME)

5. **StockMovement**
   - `id` (VARCHAR(36), PK)
   - `productId` (VARCHAR(36), FK -> Product)
   - `quantityChanged` (INT)
   - `type` (ENUM('IN', 'OUT'))
   - `reason` (VARCHAR(255))
   - `createdById` (VARCHAR(36), FK -> User)
   - `createdAt` (DATETIME)

6. **SalesChallan**
   - `id` (VARCHAR(36), PK)
   - `challanNumber` (VARCHAR(50), UNIQUE) - E.g. `SC-YYYY-XXXX`
   - `customerId` (VARCHAR(36), FK -> Customer)
   - `status` (ENUM('DRAFT', 'CONFIRMED', 'CANCELLED'))
   - `totalQuantity` (INT)
   - `createdById` (VARCHAR(36), FK -> User)
   - `createdAt` (DATETIME)
   - `updatedAt` (DATETIME)

7. **SalesChallanItem**
   - `id` (VARCHAR(36), PK)
   - `challanId` (VARCHAR(36), FK -> SalesChallan, ON DELETE CASCADE)
   - `productId` (VARCHAR(36), FK -> Product, NULLABLE ON DELETE SET NULL)
   - `productNameSnapshot` (VARCHAR(255))
   - `skuSnapshot` (VARCHAR(100))
   - `unitPriceSnapshot` (DECIMAL(12,2))
   - `quantity` (INT)

---

## 3. ROLE-BASED ACCESS CONTROL (RBAC) MATRIX

| Role | Customers CRUD | Add Follow-Up Notes | Product View | Product CRUD | Stock Adj (IN/OUT) | Create/Draft Challan | Confirm Challan | View Reports/Stats |
|---|---|---|---|---|---|---|---|---|
| **ADMIN** | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| **SALES** | Yes | Yes | Yes | No | No | Yes | Yes | No |
| **WAREHOUSE**| No | No | Yes | Yes | Yes | No | No | No |
| **ACCOUNTS** | View Only | No | Yes | No | No | No | View Only | Yes |

---

## 4. API SPECIFICATION

### Base Path: `/api`

#### Authentication (`/api/auth`)
- `POST /auth/login` - Public. Validates credentials, returns JWT token + user details.
- `GET /auth/me` - Authenticated. Returns current user details.

#### Customers (`/api/customers`)
- `GET /customers` - Query: `page`, `limit`, `search`, `status`, `type`. Returns paginated customer list.
- `POST /customers` - Admin/Sales. Creates a customer.
- `GET /customers/:id` - Authenticated. Returns single customer with follow-up history.
- `PUT /customers/:id` - Admin/Sales. Updates a customer.
- `DELETE /customers/:id` - Admin. Deletes a customer.
- `POST /customers/:id/follow-ups` - Admin/Sales. Adds a follow-up note.

#### Products (`/api/products`)
- `GET /products` - Query: `page`, `limit`, `search`. Returns paginated products.
- `POST /products` - Admin/Warehouse. Creates a product.
- `GET /products/:id` - Authenticated. Returns single product details.
- `PUT /products/:id` - Admin/Warehouse. Updates product details.
- `DELETE /products/:id` - Admin. Deletes a product.

#### Inventory (`/api/inventory`)
- `GET /inventory` - Authenticated. Returns stock levels with status alerts (`IN STOCK`, `LOW STOCK`, `OUT OF STOCK`).
- `GET /inventory/movements` - Query: `page`, `limit`, `productId`, `type`. Returns stock movements history.
- `POST /inventory/stock-in` - Admin/Warehouse. Increases product stock, logs movement.
- `POST /inventory/stock-out` - Admin/Warehouse. Manually decreases product stock, logs movement. (Cannot go negative).

#### Challans (`/api/challans`)
- `GET /challans` - Query: `page`, `limit`, `search`, `status`, `customerId`. Returns paginated challans.
- `POST /challans` - Admin/Sales. Creates a challan (Draft or Confirmed).
- `GET /challans/:id` - Authenticated. Returns detailed challan with items (snapshots included).
- `PUT /challans/:id` - Admin/Sales. Edit/Save a draft challan.
- `POST /challans/:id/confirm` - Admin/Sales. Confirms a draft challan, performs transaction-safe stock check & deduction, creates OUT stock movements.
- `POST /challans/:id/cancel` - Admin/Sales. Cancels a draft or confirmed challan (if confirmed, restores stock and creates IN stock movements).

#### Dashboard (`/api/dashboard`)
- `GET /dashboard/stats` - Authenticated. Aggregates counts and statuses for the admin dashboard.

---

## 5. SECURITY & WORKFLOW TRANSACTION SAFETY

- **Password Hashing**: `bcryptjs` for encryption.
- **JWT Authentication**: Expiring tokens (1 day), secure auth header validation.
- **Input Validation**: Backend validation with `zod` for every POST/PUT payload.
- **Transaction Safety**: Confirming a challan will be wrapped inside a **Prisma Database Transaction** (`$transaction`). If any product fails the stock check (requested quantity > current stock), the entire transaction rolls back, leaving stock unchanged and creating no partial stock movement records.
- **Challan Numbers**: Generated transaction-safely on the server with format `SC-YYYY-XXXX`.

---

## 6. FRONTEND DESIGN SYSTEM & PAGES

The UI will be styled using **Vanilla CSS`** with a professional, cohesive dark/light mode palette (slate, dark blue, white, gray, emerald, amber, and crimson).

### Core Components
- **Sidebar & Header Layout**: Fluid sidebar navigation that collapses into a drawer on mobile.
- **Stat Cards**: Dynamic cards showing totals, alert counts, and trends.
- **Tables with Pagination**: Accessible tables with horizontal scroll wrappers and pagination controls.
- **Modals & Confirmation Dialogs**: Custom components to handle forms, stock-in/out, and safety confirmations.
- **Toast Notifications**: Interactive stateful toast messages for success, info, and errors.
- **Status Badges**: Visually accessible status badges (e.g. `[Icon] IN STOCK` vs `[Icon] OUT OF STOCK`).

---

## 7. DEVELOPMENT PHASES

- **Phase 2.1**: Directory initialization and installation of NPM dependencies (frontend/backend).
- **Phase 2.2**: Prisma configuration, migrations, and database seed script (mock users and data).
- **Phase 2.3**: Backend Auth routes, middlewares (auth/role), and validation helper.
- **Phase 2.4**: Backend Business routes (Customer, Product, Inventory, Challan) with transactions.
- **Phase 3**: React Frontend Setup (Vite + TS), Layouts, Auth context, Components, CRM & Products, Inventory, Challans UI, and Dashboard UI.
- **Phase 4 & 5**: API integrations, End-to-end Verification, Automated backend test script.
- **Phase 6 & 7**: Documentation (README, API docs, Postman, walkthrough) and Deployment config.
