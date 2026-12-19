"""Seed realistic demo data into the configured local database for UDHARMANAGER."""
from datetime import timedelta

from sqlalchemy import select

from app.config.database import engine, get_db_session
from app.models import Base, LedgerLinkRequest, Notification, Shop, ShopCustomer, Transaction, User
from app.utils.security import hash_password
from app.utils.validators import ist_today


def run_seed():
    Base.metadata.create_all(bind=engine)
    today = ist_today()

    with get_db_session() as session:
        existing = session.execute(
            select(User).where(User.mobile_number == "9811111111", User.role == "SHOPKEEPER")
        ).scalar_one_or_none()
        if existing is not None:
            print("Demo data already exists.")
            return

        # 1. Demo Shopkeeper
        sk = User(
            full_name="Ramesh Gupta",
            username="ramesh_kirana",
            mobile_number="9811111111",
            password_hash=hash_password("Password@123"),
            role="SHOPKEEPER",
            is_active=True,
        )
        session.add(sk)
        session.flush()

        shop = Shop(
            owner_user_id=sk.id,
            shop_name="Gupta Kirana & General Store",
            owner_name="Ramesh Gupta",
            mobile_number="9811111111",
            address="Shop 14, Main Market, Sector 4, Jaipur",
        )
        session.add(shop)
        session.flush()

        # 2. Demo Customer (Linked)
        cust_user = User(
            full_name="Rahul Kumar",
            username=None,
            mobile_number="9876543210",
            password_hash=hash_password("Password@123"),
            role="CUSTOMER",
            is_active=True,
        )
        session.add(cust_user)
        session.flush()

        # 3. Shop Customers
        rahul = ShopCustomer(
            shop_id=shop.id,
            linked_user_id=cust_user.id,
            customer_name="Rahul Kumar",
            mobile_number="9876543210",
            normalized_mobile_number="9876543210",
            address="House 22, Shastri Nagar",
            identification_details="Regular grocery customer",
            status="ACTIVE",
        )
        sunita = ShopCustomer(
            shop_id=shop.id,
            linked_user_id=None,
            customer_name="Sunita Devi",
            mobile_number="9822222222",
            normalized_mobile_number="9822222222",
            address="Lane 3, Azad Colony",
            identification_details="Near water tank",
            status="ACTIVE",
        )
        vikram = ShopCustomer(
            shop_id=shop.id,
            linked_user_id=None,
            customer_name="Vikram Singh",
            mobile_number="9833333333",
            normalized_mobile_number="9833333333",
            address="Plot 8, Civil Lines",
            identification_details="Advance deposit account",
            status="ACTIVE",
        )
        session.add_all([rahul, sunita, vikram])
        session.flush()

        # Approved link record for Rahul
        session.add(
            LedgerLinkRequest(
                shop_customer_id=rahul.id,
                customer_user_id=cust_user.id,
                status="APPROVED",
                reviewed_by=sk.id,
            )
        )

        # 4. Transactions
        tx1 = Transaction(
            shop_customer_id=rahul.id,
            transaction_type="UDHAR",
            amount="2000.00",
            payment_method=None,
            description="Monthly ration, atta & cooking oil",
            transaction_date=today - timedelta(days=3),
            created_by=sk.id,
        )
        tx2 = Transaction(
            shop_customer_id=rahul.id,
            transaction_type="PAYMENT",
            amount="500.00",
            payment_method="UPI",
            description="Partial UPI settlement",
            transaction_date=today,
            created_by=sk.id,
        )
        tx3 = Transaction(
            shop_customer_id=sunita.id,
            transaction_type="UDHAR",
            amount="850.00",
            payment_method=None,
            description="Dairy, sugar & tea",
            transaction_date=today,
            created_by=sk.id,
        )
        tx4 = Transaction(
            shop_customer_id=vikram.id,
            transaction_type="UDHAR",
            amount="400.00",
            payment_method=None,
            description="Snacks & beverages",
            transaction_date=today - timedelta(days=1),
            created_by=sk.id,
        )
        tx5 = Transaction(
            shop_customer_id=vikram.id,
            transaction_type="PAYMENT",
            amount="700.00",
            payment_method="CASH",
            description="Cash paid with ₹300 advance",
            transaction_date=today,
            created_by=sk.id,
        )
        session.add_all([tx1, tx2, tx3, tx4, tx5])
        session.flush()

        # 5. Customer Notifications
        session.add(
            Notification(
                recipient_user_id=cust_user.id,
                shop_id=shop.id,
                transaction_id=tx2.id,
                notification_type="PAYMENT_RECORDED",
                title="Payment of ₹500.00 recorded at Gupta Kirana & General Store",
                message=f"Recorded UPI payment of ₹500.00 on {today.isoformat()} (Partial UPI settlement)",
                is_read=False,
            )
        )
        print("Demo data seeded successfully.")


if __name__ == "__main__":
    run_seed()
