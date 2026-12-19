from datetime import date, datetime
from decimal import Decimal
import uuid

from sqlalchemy import Boolean, CheckConstraint, Date, DateTime, ForeignKey, Index, Numeric, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, UUIDPrimaryKeyMixin, utcnow


class Transaction(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "transactions"
    __table_args__ = (
        CheckConstraint("transaction_type IN ('UDHAR', 'PAYMENT')", name="chk_transaction_type"),
        CheckConstraint("amount > 0", name="chk_transaction_amount_positive"),
        CheckConstraint(
            "payment_method IS NULL OR payment_method IN ('CASH', 'UPI')",
            name="chk_transaction_payment_method_values",
        ),
        CheckConstraint(
            "(transaction_type = 'UDHAR' AND payment_method IS NULL) OR "
            "(transaction_type = 'PAYMENT' AND payment_method IN ('CASH', 'UPI'))",
            name="chk_transaction_payment_method_rule",
        ),
        Index("ix_transactions_shop_customer_id", "shop_customer_id"),
        Index("ix_transactions_date", "transaction_date"),
        Index("ix_transactions_not_deleted", "shop_customer_id", "is_deleted"),
    )

    shop_customer_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("shop_customers.id", ondelete="RESTRICT"), nullable=False
    )
    transaction_type: Mapped[str] = mapped_column(String(20), nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    payment_method: Mapped[str | None] = mapped_column(String(20), nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    transaction_date: Mapped[date] = mapped_column(Date, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    created_by: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False
    )
    is_deleted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    shop_customer = relationship("ShopCustomer", back_populates="transactions")
    creator = relationship("User", foreign_keys=[created_by])
    audit_logs = relationship("TransactionAuditLog", back_populates="transaction", order_by="TransactionAuditLog.created_at")
