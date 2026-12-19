# UDHARMANAGER — REST API Documentation

Base URL: `http://localhost:5000/api` (or `NEXT_PUBLIC_API_URL`)

All responses follow a consistent JSON envelope:

**Success**:
```json
{
  "success": true,
  "data": { ... },
  "message": "Optional status message",
  "meta": { "page": 1, "limit": 20, "total": 42, "total_pages": 3 }
}
```

**Error**:
```json
{
  "success": false,
  "error": {
    "message": "Human readable error message",
    "code": "ERROR_CODE",
    "details": { "field": "optional_field" }
  }
}
```

Authenticated endpoints require `Authorization: Bearer <jwt_token>`.

---

## Health
- `GET /api/health` — Checks server and database connectivity.

## Authentication (`/api/auth`)
- `POST /api/auth/customer/register` — Fields: `full_name`, `mobile_number`, `password`, `confirm_password`, `accepted_terms` (`true`).
- `POST /api/auth/shopkeeper/register` — Fields: `owner_full_name`, `username`, `mobile_number`, `shop_name`, `shop_address`, `password`, `confirm_password`, `accepted_terms` (`true`).
- `POST /api/auth/customer/login` — Fields: `mobile_number`, `password` (rate-limited).
- `POST /api/auth/shopkeeper/login` — Fields: `mobile_number`, `password` (rate-limited).
- `POST /api/auth/logout` — Authenticated.
- `POST /api/auth/change-password` — Authenticated. Fields: `current_password`, `new_password`, `confirm_password`.
- `GET /api/auth/me` — Authenticated user profile (and `shop` for shopkeepers).

## Shopkeeper Dashboard & Profile (`/api/shop`) — Role: `SHOPKEEPER`
- `GET /api/shop/dashboard` — Returns `shop`, `summary` (`total_outstanding`, `total_advance`, `total_customers`, `todays_udhar`, `todays_collection`), `recent_transactions`, `pending_followups`, `pending_link_requests_count`, `unread_notifications_count`.
- `GET /api/shop/profile` — Returns shop profile.
- `PATCH /api/shop/profile` — Updates `shop_name`, `owner_name`, `mobile_number`, `address`.
- `GET /api/shop/link-requests` — Optional `?status=PENDING|APPROVED|REJECTED`.
- `PATCH /api/shop/link-requests/<id>` — Body: `{ "action": "APPROVE" | "REJECT" }`.

## Customer Management (`/api/customers`) — Role: `SHOPKEEPER`
- `POST /api/customers` — Fields: `customer_name`, `mobile_number`, optional `address`, `identification_details`.
- `GET /api/customers` — Query: `?search=&status=ACTIVE|INACTIVE&page=1&limit=20`.
- `GET /api/customers/<id>` — Single customer profile with calculated balances.
- `PATCH /api/customers/<id>` — Updates customer profile fields.
- `PATCH /api/customers/<id>/status` — Body: `{ "status": "ACTIVE" | "INACTIVE" }`.
- `GET /api/customers/<id>/ledger` — Customer details, balances, and transactions (`?include_deleted=true|false`).

## Transactions (`/api/transactions`) — Role: `SHOPKEEPER`
- `POST /api/transactions` — Fields: `shop_customer_id`, `transaction_type` (`UDHAR` | `PAYMENT`), `amount`, `payment_method` (`CASH` | `UPI`, required for `PAYMENT`), optional `description`, `transaction_date` (`YYYY-MM-DD`, defaults to IST today).
- `GET /api/transactions` — Query: `?shop_customer_id=&transaction_type=&include_deleted=false&page=1&limit=20`.
- `GET /api/transactions/<id>` — Transaction with full `audit_logs`.
- `PATCH /api/transactions/<id>` — Requires mandatory `reason`, updates values, creates `EDIT` audit log, notifies linked customer.
- `DELETE /api/transactions/<id>` — Soft-delete. Requires JSON body `{ "reason": "..." }`, creates `DELETE` audit log, notifies linked customer.

## Customer Portal (`/api/customer` & `/api/ledger-link-requests`) — Role: `CUSTOMER`
- `GET /api/customer/my-ledgers` — Combined outstanding & advance (separately), independent `shops` cards, `recent_activity`.
- `GET /api/customer/my-ledgers/<id>` — Independent read-only shop ledger for `shop_customer_id` (only if linked).
- `POST /api/ledger-link-requests` — Body: `{ "mobile_number": "..." }` (must match authenticated customer's mobile).
- `GET /api/ledger-link-requests` — Lists customer's submitted link requests.

## Notifications (`/api/notifications`) — Authenticated
- `GET /api/notifications` — Paginated list with `meta.unread_count`, `shop_name`, `transaction_type`, `amount`, `transaction_date`, `event_description`.
- `PATCH /api/notifications/<id>/read` — Marks single notification read.
- `PATCH /api/notifications/read-all` — Marks all user notifications read.
