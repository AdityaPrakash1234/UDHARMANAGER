-- UDHARMANAGER - Supabase PostgreSQL Schema
-- "Simple Khata. Clear Hisab."
-- UTC timestamps stored via TIMESTAMPTZ; display formatting handled in Asia/Kolkata.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. USERS
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(120) NOT NULL,
    username VARCHAR(60) UNIQUE,
    mobile_number VARCHAR(20) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('SHOPKEEPER', 'CUSTOMER')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_users_mobile_role UNIQUE (mobile_number, role)
);

CREATE INDEX IF NOT EXISTS ix_users_mobile_number ON users (mobile_number);
CREATE INDEX IF NOT EXISTS ix_users_role ON users (role);

-- 2. SHOPS (One shopkeeper owns exactly one shop)
CREATE TABLE IF NOT EXISTS shops (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE RESTRICT,
    shop_name VARCHAR(150) NOT NULL,
    owner_name VARCHAR(120) NOT NULL,
    mobile_number VARCHAR(20) NOT NULL,
    address TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_shops_owner_user_id ON shops (owner_user_id);

-- 3. SHOP_CUSTOMERS (Independent customer ledger per shop)
CREATE TABLE IF NOT EXISTS shop_customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE RESTRICT,
    linked_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    customer_name VARCHAR(120) NOT NULL,
    mobile_number VARCHAR(20) NOT NULL,
    normalized_mobile_number VARCHAR(20) NOT NULL,
    address TEXT,
    identification_details VARCHAR(255),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Prevent duplicate ACTIVE customer profiles for the same shop and normalized mobile number
CREATE UNIQUE INDEX IF NOT EXISTS uq_shop_customers_active_mobile
    ON shop_customers (shop_id, normalized_mobile_number)
    WHERE status = 'ACTIVE';

-- Prevent linking the same customer user twice to the same shop
CREATE UNIQUE INDEX IF NOT EXISTS uq_shop_customers_shop_linked_user
    ON shop_customers (shop_id, linked_user_id)
    WHERE linked_user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS ix_shop_customers_shop_id ON shop_customers (shop_id);
CREATE INDEX IF NOT EXISTS ix_shop_customers_linked_user_id ON shop_customers (linked_user_id);
CREATE INDEX IF NOT EXISTS ix_shop_customers_norm_mobile ON shop_customers (normalized_mobile_number);

-- 4. TRANSACTIONS (UDHAR and PAYMENT only; soft-deleted, never permanently erased)
CREATE TABLE IF NOT EXISTS transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_customer_id UUID NOT NULL REFERENCES shop_customers(id) ON DELETE RESTRICT,
    transaction_type VARCHAR(20) NOT NULL CHECK (transaction_type IN ('UDHAR', 'PAYMENT')),
    amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    payment_method VARCHAR(20) CHECK (payment_method IN ('CASH', 'UPI')),
    description TEXT,
    transaction_date DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT chk_transaction_payment_method CHECK (
        (transaction_type = 'UDHAR' AND payment_method IS NULL)
        OR (transaction_type = 'PAYMENT' AND payment_method IN ('CASH', 'UPI'))
    )
);

CREATE INDEX IF NOT EXISTS ix_transactions_shop_customer_id ON transactions (shop_customer_id);
CREATE INDEX IF NOT EXISTS ix_transactions_date ON transactions (transaction_date);
CREATE INDEX IF NOT EXISTS ix_transactions_not_deleted ON transactions (shop_customer_id, is_deleted);

-- 5. TRANSACTION_AUDIT_LOGS
CREATE TABLE IF NOT EXISTS transaction_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID NOT NULL REFERENCES transactions(id) ON DELETE RESTRICT,
    action VARCHAR(20) NOT NULL CHECK (action IN ('EDIT', 'DELETE')),
    old_values JSONB,
    new_values JSONB,
    reason TEXT NOT NULL,
    performed_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_audit_logs_transaction_id ON transaction_audit_logs (transaction_id);

-- 6. NOTIFICATIONS (In-app only)
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recipient_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    transaction_id UUID REFERENCES transactions(id) ON DELETE SET NULL,
    notification_type VARCHAR(50) NOT NULL,
    title VARCHAR(160) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_notifications_recipient_unread
    ON notifications (recipient_user_id, is_read, created_at DESC);

-- 7. LEDGER_LINK_REQUESTS (Manual customer-to-shopkeeper linking workflow)
CREATE TABLE IF NOT EXISTS ledger_link_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_customer_id UUID NOT NULL REFERENCES shop_customers(id) ON DELETE CASCADE,
    customer_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    reviewed_at TIMESTAMPTZ,
    reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_link_requests_pending
    ON ledger_link_requests (shop_customer_id, customer_user_id)
    WHERE status = 'PENDING';

CREATE INDEX IF NOT EXISTS ix_link_requests_customer_user_id ON ledger_link_requests (customer_user_id);
CREATE INDEX IF NOT EXISTS ix_link_requests_shop_customer_id ON ledger_link_requests (shop_customer_id);
