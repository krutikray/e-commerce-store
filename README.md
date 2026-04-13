# Ecommerce Store App

A full stack application for an ecommerce store with cart management, checkout, and a configurable discount system. Built with **Node.js + React.js + Express + TypeScript**.

**Author:** Krutik Raythatha

---

## Features

- **Product catalog** - seeded in-memory at startup, no database required
- **Cart management** - create carts, add/remove items, view with line totals
- **Checkout** - validates and applies discount codes, decrements stock
- **Discount system** - every Nth order (configurable) becomes eligible for a coupon code at a configurable discount percentage
- **Admin APIs** - update config at runtime, generate discount codes, view stats
- **In-memory store** - all state lives in process memory; resets on restart

---

## Project Structure

```
exercise/
├── backend/                    # Node.js + Express + TypeScript API
│   ├── src/
│   │   ├── config/             # App config and seed data
│   │   ├── models/             # TypeScript interfaces (types.ts)
│   │   ├── store/              # In-memory singleton store
│   │   ├── services/           # Business logic (cart, order, discount)
│   │   ├── controllers/        # HTTP request/response handlers
│   │   ├── routes/             # Express router definitions
│   │   ├── middleware/         # AppError class + error handler
│   │   ├── app.ts              # Express app setup
│   │   └── server.ts           # Port binding entry point
│   └── tests/                  # Jest unit tests
├── frontend/                   # React + Vite + Tailwind + TanStack Query
│   └── src/
│       ├── api/                # API client functions
│       ├── components/         # Shared UI components
│       ├── contexts/           # Cart context
│       ├── hooks/              # TanStack Query hooks
│       ├── pages/              # Products, Cart, Order Confirm, Admin
│       └── types/              # Shared TypeScript types
├── postman/                    # Postman collection
├── DECISIONS.md                # Design decisions
└── README.md
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- npm 9+

### Backend Setup

```bash
cd backend
npm install
npm run dev
```

Server starts at `http://localhost:3000`. Uses `ts-node-dev` for hot reload.

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend starts at `http://localhost:5173`. Expects the backend running on port 3000.

### Running Tests

```bash
cd backend
npm test
```

Runs all unit tests with a coverage report.

### Building for Production

```bash
# Backend
cd backend
npm run build    # compiles TypeScript to dist/
npm start        # runs compiled output

# Frontend
cd frontend
npm run build    # outputs to dist/
```

### Environment Variables

Copy `.env.example` in the backend directory and adjust as needed:

```bash
cp backend/.env.example backend/.env
```

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT`   | `3000`  | HTTP server port |

> The discount business rules (`nthOrder`, `discountPercent`) are configured at runtime via the admin API - no env vars needed.

---

## Frontend

A single-page application built with **React 18 + Vite + TypeScript + TailwindCSS + TanStack Query v5 + React Router v6**.

### Pages

| Route | Page | Description |
|-------|------|-------------|
| `/` | Products | Main storefront |
| `/cart` | Cart | Line items, discount code, checkout |
| `/order/:id` | Order Confirmation | Receipt after successful checkout |
| `/admin` | Admin | Config editor, code generator, stats |

### Page Details

**Products (`/`)**
- Responsive product grid (1 → 2 → 3 columns)
- Skeleton loaders while fetching
- Per-product stock status: `In stock`, `X left in stock`, `Out of stock`
- **Add to Cart** button transitions to an inline **+/−** quantity control once the item is in the cart; the − button becomes a trash icon at quantity = 1
- Floating cart pill at the bottom of the page showing item count; navigates to `/cart`
- Product list is re-fetched after checkout to reflect stock changes

**Cart (`/cart`)**
- Itemized table with unit price, quantity, and line total
- Per-row icon button to remove an item (spinner while pending)
- **Discount code** input - validates on blur against live stats; shows a green "X% off applied" badge and a discount preview in the order summary before checkout
- Order summary sidebar with subtotal, discount line (when a valid code is entered), and estimated total
- Checkout navigates to the order confirmation page and clears cart state

**Order Confirmation (`/order/:id`)**
- Success banner with order number and timestamp
- Full itemized receipt (name, unit price × qty, line total)
- Discount line showing code and amount saved (when applicable)
- Graceful fallback message if the page is accessed directly without checkout state

**Admin (`/admin`)**
- **Business Configuration** - edit `nthOrder` and `discountPercent` with inline validation (digits only, percent clamped 1–100); "Saved" badge on success
- **Generate Discount Code** - one-click generation with contextual error states: amber banner if a code was already generated for the qualifying order, neutral banner if the condition isn't met yet
- Generated code displayed inline with a copy-to-clipboard button
- **Stats dashboard** - four metric tiles (total orders, items purchased, revenue, discounts given) plus a discount codes table showing code, percent, qualifying order number, and Active/Used status with copy button for active codes

### Tech Stack

| Concern | Library |
|---------|---------|
| Build | Vite 6 |
| UI | React 18 + TypeScript |
| Styling | TailwindCSS 4 |
| Routing | React Router v6 |
| Server state | TanStack Query v5 |
| Client state | React Context (cart) + localStorage |

---

## API Reference

All monetary values are in **cents** (e.g. `7999` = $79.99).

### Health Check

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Server liveness check |

---

### Products

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/products` | List all available products |

**Response:**
```json
{
  "products": [
    { "id": "p1", "name": "Wireless Headphones", "price": 7999, "stock": 50 }
  ]
}
```

---

### Cart

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/cart` | Create a new cart |
| GET | `/api/cart/:cartId` | View cart with line totals |
| POST | `/api/cart/:cartId/items` | Add or increment a product |
| DELETE | `/api/cart/:cartId/items/:productId` | Remove a product from cart |

**Create Cart - Response `201`:**
```json
{ "cartId": "550e8400-e29b-41d4-a716-446655440000" }
```

**Add Item - Request:**
```json
{ "productId": "p1", "quantity": 2 }
```

**Cart View - Response:**
```json
{
  "cartId": "...",
  "items": [
    { "productId": "p1", "name": "Wireless Headphones", "quantity": 2, "unitPrice": 7999, "lineTotal": 15998 }
  ],
  "subtotal": 15998,
  "updatedAt": "2026-04-13T10:00:00.000Z"
}
```

---

### Orders

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/orders/checkout` | Checkout a cart and place an order |

**Request:**
```json
{
  "cartId": "550e8400-...",
  "discountCode": "SAVE10-A3X9"
}
```

**Response `201`:**
```json
{
  "orderId": "...",
  "orderNumber": 5,
  "items": [...],
  "subtotal": 15998,
  "discountCode": "SAVE10-A3X9",
  "discountAmount": 1599,
  "total": 14399,
  "createdAt": "2026-04-13T10:00:00.000Z",
  "message": "Order placed successfully"
}
```

**Errors:**
- `400` - empty cart, invalid discount code, or already-used code
- `404` - cart not found

---

### Admin

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/config` | View current business config |
| PATCH | `/api/admin/config` | Update nthOrder and/or discountPercent |
| POST | `/api/admin/discount/generate` | Generate a discount code (if condition met) |
| GET | `/api/admin/stats` | Aggregate statistics |

**Update Config - Request:**
```json
{ "nthOrder": 3, "discountPercent": 20 }
```

**Generate Discount - Response `201`:**
```json
{
  "code": "SAVE10-A3X9",
  "discountPercent": 10,
  "createdForOrderNumber": 5,
  "createdAt": "2026-04-13T10:00:00.000Z",
  "message": "Discount code generated for order #5"
}
```

> The endpoint returns `409` if the last order is not a qualifying Nth order, or if a code was already generated for the same order number.

**Stats - Response:**
```json
{
  "totalOrders": 12,
  "totalItemsPurchased": 47,
  "totalRevenue": 289450,
  "totalDiscountsGiven": 28945,
  "discountCodes": [
    {
      "code": "SAVE10-A3X9",
      "discountPercent": 10,
      "isUsed": true,
      "createdForOrderNumber": 5,
      "usedInOrderId": "...",
      "createdAt": "..."
    }
  ]
}
```

---

## Discount System - How It Works

1. **Configure** the system: `PATCH /api/admin/config` with `{ "nthOrder": 5, "discountPercent": 10 }`
2. **Customers shop** - orders accumulate
3. **After every Nth order**, an admin calls `POST /api/admin/discount/generate`
4. The endpoint checks that `totalOrders % nthOrder === 0` and no code exists for that order
5. A unique code (`SAVE10-XXXX`) is generated and stored
6. The admin distributes the code to a customer (outside the system scope)
7. The customer applies it at checkout via `discountCode` in the checkout request

---

## Testing with Postman

Import `postman/ecommerce.postman_collection.json` into Postman.

The collection includes a pre-request script on **Create Cart** that automatically saves `cartId` as a collection variable, so the full flow can be run sequentially without copy-pasting IDs.

**Recommended flow:**
1. `GET /api/products` - see available products
2. `POST /api/cart` - creates cart, saves `cartId`
3. `POST /api/cart/{{cartId}}/items` - add products
4. `PATCH /api/admin/config` - set `nthOrder` to `1` for quick testing
5. `POST /api/orders/checkout` - place order (without code)
6. `POST /api/admin/discount/generate` - generate a code
7. Repeat steps 2–3, then `POST /api/orders/checkout` with the code

---

## Design Decisions

See [`DECISIONS.md`](./DECISIONS.md) for the full rationale behind 7 key architectural choices.
