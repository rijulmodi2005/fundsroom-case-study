# Architecture

The portal uses a React single-page application and a TypeScript/Express REST API backed by MySQL through Prisma.

```text
React + Vite
     | HTTPS / JSON + Bearer JWT
Express routes -> middleware -> controllers -> Prisma -> MySQL
```

## Backend design

- Routes define resources and apply authentication, RBAC, and Zod validation.
- Controllers own request/response handling and coordinate domain operations.
- Prisma provides parameterized database access and transactional writes.
- Central error middleware converts expected failures into a consistent response envelope.

## Data model

- `User` owns follow-ups, stock movements, and sales challans.
- `Customer` owns follow-up history and sales challans.
- `Product` owns stock movement history and may be referenced by challan items.
- `SalesChallanItem` stores name, SKU, and unit-price snapshots so historic documents remain accurate after product edits.

## Inventory integrity

Stock changes occur inside Prisma transactions. A confirmed challan validates every line before deducting any stock; an insufficient line throws and rolls back the transaction. Draft challans never alter stock. Every stock change writes an immutable `StockMovement`; cancelled confirmed challans write compensating `IN` records.

## Security

Passwords are bcrypt hashes. JWTs are validated for protected routes and roles are enforced server-side. Helmet, CORS, login rate limiting, Zod validation, and Prisma parameterization provide baseline production safeguards.

