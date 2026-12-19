from decimal import Decimal

from app.services.ledger_service import compute_balances
from app.utils.validators import ist_today


def auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def register_shopkeeper(client, mobile="9811111111", username="ramesh_shop", shop_name="Gupta Kirana"):
    return client.post(
        "/api/auth/shopkeeper/register",
        json={
            "owner_full_name": "Ramesh Gupta",
            "username": username,
            "mobile_number": mobile,
            "shop_name": shop_name,
            "shop_address": "14 Main Market, Jaipur",
            "password": "Password123",
            "confirm_password": "Password123",
            "accepted_terms": True,
        },
    )


def register_customer(client, full_name="Rahul Kumar", mobile="9876543210"):
    return client.post(
        "/api/auth/customer/register",
        json={
            "full_name": full_name,
            "mobile_number": mobile,
            "password": "Password123",
            "confirm_password": "Password123",
            "accepted_terms": True,
        },
    )


def test_health_endpoint(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.get_json()
    assert body["success"] is True
    assert body["data"]["database"] == "connected"


def test_compute_balances_exact_prompt_example():
    # Udhar: 2000 + 700 = 2700; Payments: 500 + 2500 = 3000 -> Net = -300, Outstanding = 0, Advance = 300
    bal = compute_balances(Decimal("2700.00"), Decimal("3000.00"))
    assert bal["net_balance"] == Decimal("-300.00")
    assert bal["outstanding"] == Decimal("0.00")
    assert bal["advance"] == Decimal("300.00")


def test_registration_login_and_role_separation(client):
    # Shopkeeper registration requires terms
    bad = client.post(
        "/api/auth/shopkeeper/register",
        json={
            "owner_full_name": "Ramesh",
            "username": "ramesh",
            "mobile_number": "9811111111",
            "shop_name": "Shop",
            "shop_address": "Main Road",
            "password": "Password123",
            "confirm_password": "Password123",
            "accepted_terms": False,
        },
    )
    assert bad.status_code == 400

    sk_res = register_shopkeeper(client)
    assert sk_res.status_code == 201
    sk_data = sk_res.get_json()["data"]
    sk_token = sk_data["token"]
    assert sk_data["user"]["role"] == "SHOPKEEPER"
    assert "password_hash" not in sk_data["user"]

    # Duplicate shopkeeper username rejected
    dup_user = register_shopkeeper(client, mobile="9811111112", username="ramesh_shop")
    assert dup_user.status_code == 409

    # Customer registration
    cust_res = register_customer(client)
    assert cust_res.status_code == 201
    cust_token = cust_res.get_json()["data"]["token"]

    # Shopkeeper cannot log in on customer login endpoint
    wrong_portal = client.post(
        "/api/auth/customer/login",
        json={"mobile_number": "9811111111", "password": "Password123"},
    )
    assert wrong_portal.status_code == 401

    # Role-based authorization: customer cannot access shopkeeper dashboard
    forbidden = client.get("/api/shop/dashboard", headers=auth_headers(cust_token))
    assert forbidden.status_code == 403

    # Shopkeeper cannot access customer-only ledgers endpoint
    forbidden_sk = client.get("/api/customer/my-ledgers", headers=auth_headers(sk_token))
    assert forbidden_sk.status_code == 403

    # Change password flow
    cp = client.post(
        "/api/auth/change-password",
        headers=auth_headers(cust_token),
        json={
            "current_password": "Password123",
            "new_password": "NewPassword123",
            "confirm_password": "NewPassword123",
        },
    )
    assert cp.status_code == 200

    old_login = client.post(
        "/api/auth/customer/login",
        json={"mobile_number": "9876543210", "password": "Password123"},
    )
    assert old_login.status_code == 401

    new_login = client.post(
        "/api/auth/customer/login",
        json={"mobile_number": "9876543210", "password": "NewPassword123"},
    )
    assert new_login.status_code == 200


def test_ledger_calculations_edit_soft_delete_and_inactive_rules(client):
    sk_token = register_shopkeeper(client).get_json()["data"]["token"]

    # Create customer Rahul
    c_res = client.post(
        "/api/customers",
        headers=auth_headers(sk_token),
        json={
            "customer_name": "Rahul Kumar",
            "mobile_number": "+91 98765 43210",
            "address": "Shastri Nagar",
            "identification_details": "Near Milk Booth",
        },
    )
    assert c_res.status_code == 201
    customer_id = c_res.get_json()["data"]["customer"]["id"]

    # Prevent duplicate active customer in same shop with normalized mobile
    dup = client.post(
        "/api/customers",
        headers=auth_headers(sk_token),
        json={"customer_name": "Rahul Duplicate", "mobile_number": "9876543210"},
    )
    assert dup.status_code == 409

    # Record Udhar 2000, Payment 500 (UPI), Udhar 700, Payment 2500 (CASH)
    today = ist_today().isoformat()
    t1 = client.post(
        "/api/transactions",
        headers=auth_headers(sk_token),
        json={
            "shop_customer_id": customer_id,
            "transaction_type": "UDHAR",
            "amount": "2000.00",
            "description": "Monthly ration",
            "transaction_date": today,
        },
    )
    assert t1.status_code == 201
    tx1_id = t1.get_json()["data"]["transaction"]["id"]

    t2 = client.post(
        "/api/transactions",
        headers=auth_headers(sk_token),
        json={
            "shop_customer_id": customer_id,
            "transaction_type": "PAYMENT",
            "amount": "500.00",
            "payment_method": "UPI",
            "transaction_date": today,
        },
    )
    assert t2.status_code == 201

    t3 = client.post(
        "/api/transactions",
        headers=auth_headers(sk_token),
        json={
            "shop_customer_id": customer_id,
            "transaction_type": "UDHAR",
            "amount": "700.00",
            "transaction_date": today,
        },
    )
    assert t3.status_code == 201

    t4 = client.post(
        "/api/transactions",
        headers=auth_headers(sk_token),
        json={
            "shop_customer_id": customer_id,
            "transaction_type": "PAYMENT",
            "amount": "2500.00",
            "payment_method": "CASH",
            "transaction_date": today,
        },
    )
    assert t4.status_code == 201
    tx4_id = t4.get_json()["data"]["transaction"]["id"]
    balances = t4.get_json()["data"]["balances"]
    assert balances["net_balance"] == "-300.00"
    assert balances["outstanding"] == "0.00"
    assert balances["advance"] == "300.00"

    # Edit requires correction reason
    edit_no_reason = client.patch(
        f"/api/transactions/{tx1_id}",
        headers=auth_headers(sk_token),
        json={"amount": "2100.00"},
    )
    assert edit_no_reason.status_code == 400

    # Edit tx1 from 2000 to 2100 with reason -> Net = (2100+700) - 3000 = -200, Advance = 200
    edit_ok = client.patch(
        f"/api/transactions/{tx1_id}",
        headers=auth_headers(sk_token),
        json={"amount": "2100.00", "reason": "Added forgotten oil bottle"},
    )
    assert edit_ok.status_code == 200
    assert edit_ok.get_json()["data"]["balances"]["advance"] == "200.00"
    assert len(edit_ok.get_json()["data"]["transaction"]["audit_logs"]) == 1

    # Soft delete tx4 (Payment 2500) -> Net = 2800 - 500 = 2300 Outstanding!
    del_ok = client.delete(
        f"/api/transactions/{tx4_id}",
        headers=auth_headers(sk_token),
        json={"reason": "Recorded against wrong customer"},
    )
    assert del_ok.status_code == 200
    assert del_ok.get_json()["data"]["balances"]["outstanding"] == "2300.00"
    assert del_ok.get_json()["data"]["transaction"]["is_deleted"] is True

    # Mark customer INACTIVE -> cannot record new tx, but still appears in pending follow-ups
    inact = client.patch(
        f"/api/customers/{customer_id}/status",
        headers=auth_headers(sk_token),
        json={"status": "INACTIVE"},
    )
    assert inact.status_code == 200

    blocked_tx = client.post(
        "/api/transactions",
        headers=auth_headers(sk_token),
        json={
            "shop_customer_id": customer_id,
            "transaction_type": "UDHAR",
            "amount": "100.00",
        },
    )
    assert blocked_tx.status_code == 400

    dash = client.get("/api/shop/dashboard", headers=auth_headers(sk_token)).get_json()["data"]
    assert dash["summary"]["total_outstanding"] == "2300.00"
    assert dash["summary"]["total_customers"] == 0  # active count is 0
    assert len(dash["pending_followups"]) == 1
    assert dash["pending_followups"][0]["status"] == "INACTIVE"


def test_linking_workflow_notifications_and_cross_shop_isolation(client):
    sk1_token = register_shopkeeper(client, mobile="9811111111", username="shop_one", shop_name="Shop One").get_json()["data"]["token"]
    sk2_token = register_shopkeeper(client, mobile="9822222222", username="shop_two", shop_name="Shop Two").get_json()["data"]["token"]

    # Both shops add Rahul (9876543210) independently
    c1_id = client.post(
        "/api/customers",
        headers=auth_headers(sk1_token),
        json={"customer_name": "Rahul Kumar", "mobile_number": "9876543210"},
    ).get_json()["data"]["customer"]["id"]

    c2_id = client.post(
        "/api/customers",
        headers=auth_headers(sk2_token),
        json={"customer_name": "Rahul K.", "mobile_number": "9876543210"},
    ).get_json()["data"]["customer"]["id"]

    # Shop 1 cannot view Shop 2's customer
    assert client.get(f"/api/customers/{c2_id}", headers=auth_headers(sk1_token)).status_code == 404

    # Shop 1 records 1500 Udhar; Shop 2 records 400 Udhar + 1000 Payment (600 Advance)
    client.post(
        "/api/transactions",
        headers=auth_headers(sk1_token),
        json={"shop_customer_id": c1_id, "transaction_type": "UDHAR", "amount": "1500.00"},
    )
    client.post(
        "/api/transactions",
        headers=auth_headers(sk2_token),
        json={"shop_customer_id": c2_id, "transaction_type": "UDHAR", "amount": "400.00"},
    )
    client.post(
        "/api/transactions",
        headers=auth_headers(sk2_token),
        json={"shop_customer_id": c2_id, "transaction_type": "PAYMENT", "amount": "1000.00", "payment_method": "UPI"},
    )

    # Customer Rahul registers independently
    cust_token = register_customer(client, full_name="Rahul Kumar", mobile="9876543210").get_json()["data"]["token"]

    # Before linking, customer sees 0 ledgers and cannot open c1_id
    pre_ledgers = client.get("/api/customer/my-ledgers", headers=auth_headers(cust_token)).get_json()["data"]
    assert pre_ledgers["summary"]["linked_shops_count"] == 0
    assert client.get(f"/api/customer/my-ledgers/{c1_id}", headers=auth_headers(cust_token)).status_code == 404

    # Customer cannot probe another mobile number
    probe = client.post(
        "/api/ledger-link-requests",
        headers=auth_headers(cust_token),
        json={"mobile_number": "9999999999"},
    )
    assert probe.status_code == 403

    # Customer submits valid link request for their own number
    req_res = client.post(
        "/api/ledger-link-requests",
        headers=auth_headers(cust_token),
        json={"mobile_number": "9876543210"},
    )
    assert req_res.status_code == 201
    assert req_res.get_json()["data"]["created_count"] == 2

    # Shop 1 approves, Shop 2 also approves
    s1_reqs = client.get("/api/shop/link-requests", headers=auth_headers(sk1_token)).get_json()["data"]["requests"]
    assert len(s1_reqs) == 1
    assert client.patch(
        f"/api/shop/link-requests/{s1_reqs[0]['id']}",
        headers=auth_headers(sk1_token),
        json={"action": "APPROVE"},
    ).status_code == 200

    s2_reqs = client.get("/api/shop/link-requests", headers=auth_headers(sk2_token)).get_json()["data"]["requests"]
    assert client.patch(
        f"/api/shop/link-requests/{s2_reqs[0]['id']}",
        headers=auth_headers(sk2_token),
        json={"action": "APPROVE"},
    ).status_code == 200

    # Customer now sees both shops independently: Combined Outstanding = 1500, Combined Advance = 600 (NOT offset!)
    my_ledgers = client.get("/api/customer/my-ledgers", headers=auth_headers(cust_token)).get_json()["data"]
    assert my_ledgers["summary"]["linked_shops_count"] == 2
    assert my_ledgers["summary"]["combined_outstanding"] == "1500.00"
    assert my_ledgers["summary"]["combined_advance"] == "600.00"

    # Shop 1 records new Udhar -> triggers in-app notification for customer
    client.post(
        "/api/transactions",
        headers=auth_headers(sk1_token),
        json={"shop_customer_id": c1_id, "transaction_type": "UDHAR", "amount": "250.00", "description": "Rice"},
    )
    notifs = client.get("/api/notifications", headers=auth_headers(cust_token)).get_json()
    assert notifs["meta"]["unread_count"] >= 1
    tx_notif = next(n for n in notifs["data"]["notifications"] if n["notification_type"] == "UDHAR_CREATED")
    assert tx_notif["shop_name"] == "Shop One"
    assert tx_notif["amount"] == "250.00"
    assert tx_notif["transaction_type"] == "UDHAR"

    # Mark all notifications read
    read_all = client.patch("/api/notifications/read-all", headers=auth_headers(cust_token))
    assert read_all.status_code == 200
    after_notifs = client.get("/api/notifications", headers=auth_headers(cust_token)).get_json()
    assert after_notifs["meta"]["unread_count"] == 0


def test_customer_search_link_rejection_and_rate_limit(client):
    sk_token = register_shopkeeper(client).get_json()["data"]["token"]
    client.post(
        "/api/customers",
        headers=auth_headers(sk_token),
        json={"customer_name": "Aman Sharma", "mobile_number": "9812345678"},
    )
    client.post(
        "/api/customers",
        headers=auth_headers(sk_token),
        json={"customer_name": "Priya Verma", "mobile_number": "9898989898"},
    )

    by_name = client.get("/api/customers?search=Aman", headers=auth_headers(sk_token)).get_json()["data"]["customers"]
    assert len(by_name) == 1
    assert by_name[0]["customer_name"] == "Aman Sharma"

    by_mobile = client.get("/api/customers?search=989898", headers=auth_headers(sk_token)).get_json()["data"]["customers"]
    assert len(by_mobile) == 1
    assert by_mobile[0]["customer_name"] == "Priya Verma"

    # Link request rejected leaves ledger inaccessible
    cust_token = register_customer(client, full_name="Aman S", mobile="9812345678").get_json()["data"]["token"]
    client.post("/api/ledger-link-requests", headers=auth_headers(cust_token), json={"mobile_number": "9812345678"})
    pending = client.get("/api/shop/link-requests?status=PENDING", headers=auth_headers(sk_token)).get_json()["data"]["requests"]
    assert len(pending) == 1
    rej = client.patch(
        f"/api/shop/link-requests/{pending[0]['id']}",
        headers=auth_headers(sk_token),
        json={"action": "REJECT"},
    )
    assert rej.status_code == 200
    assert rej.get_json()["data"]["request"]["status"] == "REJECTED"

    my_ledgers = client.get("/api/customer/my-ledgers", headers=auth_headers(cust_token)).get_json()["data"]
    assert my_ledgers["summary"]["linked_shops_count"] == 0

    # Login rate limiting triggers 429 after 10 attempts
    for _ in range(10):
        client.post("/api/auth/customer/login", json={"mobile_number": "9812345678", "password": "WrongPassword1"})
    limited = client.post("/api/auth/customer/login", json={"mobile_number": "9812345678", "password": "WrongPassword1"})
    assert limited.status_code == 429
