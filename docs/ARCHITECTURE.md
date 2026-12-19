# UDHARMANAGER — System Architecture

## 1. Architectural Principles

1. **Single Authoritative Backend**: Python/Flask owns all authentication, role enforcement, validation, decimal ledger arithmetic, audit logging, and database transactions.
2. **Thin Presentation Frontend**: Next.js App Router handles UI rendering, client state, and REST API communication via `frontend/src/services/`.
3. **Strict Shop & Customer Isolation**:
   - Every shopkeeper owns exactly one `Shop` (`shops.owner_user_id UNIQUE`).
   - Every shopkeeper endpoint resolves `g.current_shop_id` on the server from the verified JWT user—never from request parameters.
   - Customer ledger access requires `ShopCustomer.linked_user_id == g.current_user_id`, established only after manual shopkeeper approval of a `LedgerLinkRequest`.

## 2. Ledger Calculation Engine

All financial quantities use fixed-point `NUMERIC(12, 2)` in PostgreSQL and `Decimal` in Python (zero floating-point arithmetic):

```text
Net Balance = Total Valid Udhar - Total Valid Payments
Outstanding = MAX(Net Balance, 0.00)
Advance     = MAX(-Net Balance, 0.00)
```

- Soft-deleted transactions (`is_deleted = TRUE`) are excluded from balance sums while remaining preserved in `transactions` and `transaction_audit_logs`.
- Concurrency protection: Creating, editing, or soft-deleting a transaction acquires a row lock (`SELECT ... FOR UPDATE`) on the parent `shop_customers` row.
- Cross-shop independence: Advances at Shop A never offset outstanding balances at Shop B.

## 3. Manual Customer-Shopkeeper Linking Flow (No OTP)

1. Shopkeeper adds customer profile (e.g. `9876543210`) with `linked_user_id = NULL`.
2. Customer registers independently using mobile `9876543210`.
3. Customer requests access (`POST /api/ledger-link-requests`). Backend verifies the requested mobile matches `current_user.mobile_number` so customers cannot probe other numbers.
4. `LedgerLinkRequest` (`PENDING`) is created for matching unlinked `shop_customers`, and an in-app notification is generated for each shopkeeper.
5. Shopkeeper approves or rejects (`PATCH /api/shop/link-requests/<id>`).
6. Only on approval is `shop_customers.linked_user_id` set, granting read-only access to that shop's ledger.
