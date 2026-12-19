# UDHARMANAGER — Database Documentation

## Tables Overview

1. **`users`**: Stores both `SHOPKEEPER` and `CUSTOMER` accounts.
   - `UNIQUE (mobile_number, role)` ensures mobile uniqueness per role.
   - `username` is nullable for customers and globally unique for shopkeepers.
2. **`shops`**: One-to-one with shopkeeper user (`owner_user_id UNIQUE`).
3. **`shop_customers`**: Shop-scoped customer profiles.
   - Partial unique index `uq_shop_customers_active_mobile` prevents duplicate `ACTIVE` profiles for `(shop_id, normalized_mobile_number)`.
   - Partial unique index `uq_shop_customers_shop_linked_user` prevents linking the same customer user twice to one shop.
4. **`transactions`**: Financial ledger entries (`UDHAR` and `PAYMENT`).
   - `amount` stored as `NUMERIC(12, 2)` with `CHECK (amount > 0)`.
   - Check constraint enforces `payment_method IN ('CASH', 'UPI')` for `PAYMENT` and `NULL` for `UDHAR`.
   - Soft-deleted via `is_deleted` and `deleted_at`; rows are never permanently deleted.
5. **`transaction_audit_logs`**: Immutable `EDIT` and `DELETE` audit records storing `old_values`, `new_values`, `reason`, `performed_by`, and UTC `created_at`.
6. **`notifications`**: Persistent in-app notifications linked to `recipient_user_id`, `shop_id`, and optional `transaction_id`.
7. **`ledger_link_requests`**: Tracks `PENDING`, `APPROVED`, and `REJECTED` customer linking requests. Partial unique index prevents duplicate `PENDING` requests for the same `(shop_customer_id, customer_user_id)`.

## Timezone Handling

- All `TIMESTAMPTZ` columns store UTC timestamps.
- `transaction_date` is stored as a `DATE` defaulting to the current date in `Asia/Kolkata` (IST).
- API serializers include both UTC ISO timestamps (`created_at`) and formatted IST strings (`created_at_ist`).

## Running Migrations

```powershell
cd f:\UddharManager\backend
.\.venv\Scripts\alembic.exe upgrade head
```

Or run `database/schema.sql` directly in the Supabase PostgreSQL SQL Editor.
