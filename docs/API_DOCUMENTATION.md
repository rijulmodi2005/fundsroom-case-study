# API documentation

Base URL: `/api`. Protected endpoints require `Authorization: Bearer <token>`. Responses use `{ success, message?, data?, pagination? }`.

## Authentication

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/login` | Public | Login with email/password; returns JWT and user |
| GET | `/auth/me` | Authenticated | Get current user |

## Customers

| Method | Endpoint | Role |
|---|---|---|
| GET | `/customers?page&limit&search&status&type` | Any authenticated |
| POST | `/customers` | ADMIN, SALES |
| GET | `/customers/:id` | Any authenticated |
| PUT | `/customers/:id` | ADMIN, SALES |
| DELETE | `/customers/:id` | ADMIN |
| POST | `/customers/:id/follow-ups` | ADMIN, SALES |

## Products and inventory

| Method | Endpoint | Role |
|---|---|---|
| GET | `/products?page&limit&search&category` | Any authenticated |
| POST, PUT | `/products`, `/products/:id` | ADMIN, WAREHOUSE |
| DELETE | `/products/:id` | ADMIN |
| GET | `/inventory?page&limit&search&status` | Any authenticated |
| GET | `/inventory/movements?page&limit&productId&type` | Any authenticated |
| POST | `/inventory/stock-in`, `/inventory/stock-out` | ADMIN, WAREHOUSE |

Stock requests accept `{ "productId": "uuid", "quantity": 5, "reason": "Purchase received" }`. A negative-stock attempt returns HTTP 400.

## Challans and dashboard

| Method | Endpoint | Role |
|---|---|---|
| GET | `/challans?page&limit&search&status&customerId` | Any authenticated |
| POST | `/challans` | ADMIN, SALES |
| GET | `/challans/:id` | Any authenticated |
| PUT | `/challans/:id` | ADMIN, SALES |
| POST | `/challans/:id/confirm` | ADMIN, SALES |
| POST | `/challans/:id/cancel` | ADMIN, SALES |
| GET | `/dashboard/stats` | Any authenticated |

Create/update challan body: `{ "customerId": "uuid", "status": "DRAFT", "items": [{ "productId": "uuid", "quantity": 2 }] }`. Each product may appear only once per challan.

