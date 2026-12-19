-- UDHARMANAGER - Optional Development Seed Data
-- Note: Demo passwords below use bcrypt hash for 'Password@123'
-- Shopkeeper Login: 9811111111 / Password@123
-- Customer Login:   9876543210 / Password@123

INSERT INTO users (id, full_name, username, mobile_number, password_hash, role, is_active)
VALUES
    ('11111111-1111-1111-1111-111111111111', 'Ramesh Gupta', 'ramesh_kirana', '9811111111', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYIv6P.e1a2', 'SHOPKEEPER', TRUE),
    ('22222222-2222-2222-2222-222222222222', 'Rahul Kumar', NULL, '9876543210', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYIv6P.e1a2', 'CUSTOMER', TRUE)
ON CONFLICT DO NOTHING;

INSERT INTO shops (id, owner_user_id, shop_name, owner_name, mobile_number, address)
VALUES
    ('33333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111', 'Gupta Kirana & General Store', 'Ramesh Gupta', '9811111111', 'Shop 14, Main Market, Sector 4, Jaipur')
ON CONFLICT DO NOTHING;

INSERT INTO shop_customers (id, shop_id, linked_user_id, customer_name, mobile_number, normalized_mobile_number, address, identification_details, status)
VALUES
    ('44444444-4444-4444-4444-444444444444', '33333333-3333-3333-3333-333333333333', '22222222-2222-2222-2222-222222222222', 'Rahul Kumar', '9876543210', '9876543210', 'House 22, Shastri Nagar', 'Regular grocery buyer', 'ACTIVE'),
    ('55555555-5555-5555-5555-555555555555', '33333333-3333-3333-3333-333333333333', NULL, 'Sunita Devi', '9822222222', '9822222222', 'Lane 3, Azad Colony', 'Near water tank', 'ACTIVE')
ON CONFLICT DO NOTHING;

INSERT INTO transactions (id, shop_customer_id, transaction_type, amount, payment_method, description, transaction_date, created_by, is_deleted)
VALUES
    ('66666666-6666-6666-6666-666666666661', '44444444-4444-4444-4444-444444444444', 'UDHAR', 2000.00, NULL, 'Monthly ration & atta', CURRENT_DATE - INTERVAL '5 days', '11111111-1111-1111-1111-111111111111', FALSE),
    ('66666666-6666-6666-6666-666666666662', '44444444-4444-4444-4444-444444444444', 'PAYMENT', 500.00, 'UPI', 'Partial UPI payment', CURRENT_DATE - INTERVAL '2 days', '11111111-1111-1111-1111-111111111111', FALSE),
    ('66666666-6666-6666-6666-666666666663', '55555555-5555-5555-5555-555555555555', 'UDHAR', 850.00, NULL, 'Milk, sugar and oil', CURRENT_DATE, '11111111-1111-1111-1111-111111111111', FALSE)
ON CONFLICT DO NOTHING;
