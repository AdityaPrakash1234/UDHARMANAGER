from datetime import datetime
import uuid

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, String, Text, Uuid, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, UUIDPrimaryKeyMixin, utcnow


class ShopCustomer(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "shop_customers"
    __table_args__ = (
        CheckConstraint("status IN ('ACTIVE', 'INACTIVE')", name="chk_shop_customers_status"),
        Index(
            "uq_shop_customers_active_mobile",
            "shop_id",
            "normalized_mobile_number",
            unique=True,
            postgresql_where=text("status = 'ACTIVE'"),
            sqlite_where=text("status = 'ACTIVE'"),
        ),
        Index(
            "uq_shop_customers_shop_linked_user",
            "shop_id",
            "linked_user_id",
            unique=True,
            postgresql_where=text("linked_user_id IS NOT NULL"),
            sqlite_where=text("linked_user_id IS NOT NULL"),
        ),
        Index("ix_shop_customers_shop_id", "shop_id"),
        Index("ix_shop_customers_linked_user_id", "linked_user_id"),
        Index("ix_shop_customers_norm_mobile", "normalized_mobile_number"),
    )

    shop_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("shops.id", ondelete="RESTRICT"), nullable=False
    )
    linked_user_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    customer_name: Mapped[str] = mapped_column(String(120), nullable=False)
    mobile_number: Mapped[str] = mapped_column(String(20), nullable=False)
    normalized_mobile_number: Mapped[str] = mapped_column(String(20), nullable=False)
    address: Mapped[str | None] = mapped_column(Text, nullable=True)
    identification_details: Mapped[str | None] = mapped_column(String(255), nullable=True)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="ACTIVE")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    shop = relationship("Shop", back_populates="customers")
    linked_user = relationship("User", back_populates="linked_customer_profiles")
    transactions = relationship("Transaction", back_populates="shop_customer")
    link_requests = relationship("LedgerLinkRequest", back_populates="shop_customer")
