# Design Decisions

This document records the key design decisions made while building the ecommerce store API. Each entry explains the problem, the options considered, what was chosen, and the reasoning behind the choice.

---

## Decision 1: Runtime-Configurable Business Rules via Admin API

**Context:**
The discount system has two key parameters — the Nth order that triggers a coupon opportunity, and the discount percentage applied. These could be hardcoded, read from environment variables at startup, or changed at runtime via an API.

**Options Considered:**
- **Option A: Hardcode values** — simplest, but requires a code change and redeploy to adjust.
- **Option B: Environment variables** — read once at startup; changing them requires a restart.
- **Option C: Store config in the in-memory store, expose via admin API** — values are mutable at runtime with no restart required.

**Choice:** Option C — both `nthOrder` and `discountPercent` are stored in the in-memory store and updated via `PATCH /api/admin/config`.

**Why:**
A business running a promotion should not need a developer to change a discount rate. Runtime configurability is a standard expectation for any admin-controlled setting. It also makes the system more testable — tests can call `store.setConfig()` directly to exercise different scenarios without touching env vars. The trade-off is that in-memory config does not survive a restart, but that is an acceptable limitation for an in-memory assignment. In a production system this would be persisted to a database.

---

## Decision 2: Integer Cents for All Monetary Values

**Context:**
Monetary values (prices, subtotals, discounts, totals) need to be stored and computed. JavaScript's `number` type is a 64-bit float, which causes precision issues with decimal arithmetic (e.g. `0.1 + 0.2 !== 0.3`).

**Options Considered:**
- **Option A: Use floats** — e.g. `price: 79.99`. Simple to read, but 10% of `$79.99` is `$7.999` which must be rounded at some layer, and rounding rules are subtle.
- **Option B: Store prices as integer cents** — e.g. `price: 7999` means $79.99. All arithmetic stays in integers.
- **Option C: Use a decimal library** — e.g. `decimal.js`. Correct, but adds a dependency and complexity for an assignment.

**Choice:** Option B — integer cents throughout, with `Math.floor` for discount calculation.

**Why:**
Integer arithmetic is deterministic. `Math.floor(subtotal * discountPercent / 100)` always produces a whole number of cents, ensuring the customer is never over-discounted due to floating-point rounding. This is the approach used by Stripe and most payment processors. The API documents that all monetary fields are in cents, so clients know to divide by 100 for display. No external library needed.

---

## Decision 3: Explicit Admin Discount Code Generation (Not Automatic at Checkout)

**Context:**
The spec says "every Nth order gets a coupon code." This could be interpreted two ways: the system auto-generates a code when the Nth checkout completes, or an admin manually triggers code generation after a qualifying order.

**Options Considered:**
- **Option A: Auto-generate inside `checkout()`** — when `orderNumber % N === 0`, a code is generated and returned in the checkout response (or stored for later).
- **Option B: Separate `POST /api/admin/discount/generate` endpoint** — the admin calls it after a qualifying order; the endpoint enforces the condition.

**Choice:** Option B — explicit admin pull, per the assignment spec which lists it as "Admin API 1: Generate a discount code if the condition above is satisfied."

**Why:**
The spec literally lists this as a separate admin endpoint, not a side-effect of checkout. Keeping it separate also preserves single responsibility — checkout places an order, the admin decides when and whether to issue a code. In a real system, the admin might want to review the order first, or send the code to a specific customer via email. Auto-generation on checkout would couple these two concerns. The guard conditions (last order must be Nth, no duplicate generation for the same order) make the endpoint safe to call and easy to reason about.

---

## Decision 4: `orders` as an Array, `orderNumber` Derived from Array Length

**Context:**
Orders need a sequential number (1, 2, 3...) for the Nth-order discount logic. This counter needs to be authoritative and always consistent with the actual order count.

**Options Considered:**
- **Option A: `Map<string, Order>` with a separate `orderCount` counter** — requires keeping two pieces of state in sync; bugs occur when one is updated and the other is not.
- **Option B: `Order[]` array; `orderNumber = orders.length + 1` before push** — the array IS the counter. No separate state to drift.

**Choice:** Option B — array of orders; `orderNumber` is derived, never stored as a separate counter.

**Why:**
Removing hidden state is a core correctness principle. With the array approach, `orders.length % nthOrder === 0` is the entire qualification check for discount generation — no counter variable to forget to increment. The last order is always `orders[orders.length - 1]`. The trade-off is O(n) stats aggregation, but this is completely acceptable for an in-memory store without millions of records.

---

## Decision 5: `discountCodes` as `Map<string, DiscountCode>` Keyed by Code String

**Context:**
Discount codes need to be looked up by their string value during checkout (O(1) matters here — it is a write-path operation), and also listed in full for the admin stats endpoint.

**Options Considered:**
- **Option A: `DiscountCode[]` array** — O(n) linear scan at checkout. Simple but slower and requires careful equality checks.
- **Option B: `Map<string, DiscountCode>` keyed by the code string** — O(1) lookup at checkout; `Array.from(values())` gives the full list for stats.

**Choice:** Option B — Map keyed by code string.

**Why:**
Checkout validation (`map.get(code)`) is O(1) and produces no ambiguity — the code either exists or it doesn't. There is no risk of a linear scan missing a match due to case sensitivity (we normalise to uppercase before lookup). `Array.from(discountCodes.values())` gives all codes in one line for the stats endpoint. The Map is the natural data structure for this access pattern.

---

## Decision 6: Cart Identified by Server-Generated UUID (No Auth)

**Context:**
Multiple API calls (add item, checkout) need to reference the same cart. The assignment has no authentication requirement, so carts can't be linked to a user account.

**Options Considered:**
- **Option A: Client sends a self-generated ID** — simple, but the server has no control over uniqueness or format.
- **Option B: Server generates UUID v4 on `POST /api/cart`; client stores and sends it** — server controls the ID namespace.
- **Option C: Session cookies** — stateful, requires cookie handling, complicates Postman testing.

**Choice:** Option B — server-generated UUID returned on cart creation, passed by the client in subsequent requests.

**Why:**
UUID v4 provides 122 bits of randomness — collision probability is negligible. Server-side generation means no malicious or malformed IDs enter the system from clients. The API is stateless from the server's perspective (no sessions, no cookies), making it easy to test with Postman by saving `cartId` to a collection variable. This is the standard pattern for cart-as-resource APIs.

---

## Decision 7: Admin Endpoints are Unauthenticated (Documented Gap)

**Context:**
The admin APIs (config update, discount generation, stats) are sensitive — in production they should only be accessible to authorised staff.

**Options Considered:**
- **Option A: Add API key auth (`X-Admin-Key` header)** — requires a secret store, key validation middleware, and test fixtures. Adds meaningful scope.
- **Option B: Leave unauthenticated, document the gap explicitly** — the assignment is scoped to demonstrating the discount and cart logic, not auth infrastructure.

**Choice:** Option B — no auth, explicitly acknowledged here.

**Why:**
The assignment specifies "in-memory store, no database needed" and is scoped to core ecommerce logic. Adding half-baked API key auth (with a hardcoded key in `.env.example`) would create a false sense of security while adding noise to the implementation. Explicitly documenting the gap in `DECISIONS.md` demonstrates awareness of the production requirement without pretending the implementation is production-ready. If this were going to production, the admin routes would sit behind an authentication middleware (JWT or API key) with proper key rotation.
