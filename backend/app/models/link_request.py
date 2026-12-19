from datetime import datetime
import uuid

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, String, Uuid, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, UUIDPrimaryKeyMixin, utcnow


class LedgerLinkRequest(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "ledger_link_requests"
    __table_args__ = (
        CheckConstraint("status IN ('PENDING', 'APPROVED', 'REJECTED')", name="chk_link_request_status"),
        Index(
            "uq_link_requests_pending",
            "shop_customer_id",
            "customer_user_id",
            unique=True,
            postgresql_where=text("status = 'PENDING'"),
            sqlite_where=text("status = 'PENDING'"),
        ),
        Index("ix_link_requests_customer_user_id", "customer_user_id"),
        Index("ix_link_requests_shop_customer_id", "shop_customer_id"),
    )

    shop_customer_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("shop_customers.id", ondelete="CASCADE"), nullable=False
    )
    customer_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="PENDING")
    requested_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    reviewed_by: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )

    shop_customer = relationship("ShopCustomer", back_populates="link_requests")
    customer_user = relationship("User", foreign_keys=[customer_user_id])
    reviewer = relationship("User", foreign_keys=[reviewed_by])
