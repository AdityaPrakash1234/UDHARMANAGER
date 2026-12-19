from datetime import datetime

from sqlalchemy import Boolean, CheckConstraint, DateTime, Index, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, UUIDPrimaryKeyMixin, utcnow


class User(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "users"
    __table_args__ = (
        UniqueConstraint("mobile_number", "role", name="uq_users_mobile_role"),
        CheckConstraint("role IN ('SHOPKEEPER', 'CUSTOMER')", name="chk_users_role"),
        Index("ix_users_mobile_number", "mobile_number"),
        Index("ix_users_role", "role"),
    )

    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    username: Mapped[str | None] = mapped_column(String(60), unique=True, nullable=True)
    mobile_number: Mapped[str] = mapped_column(String(20), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(20), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    shop = relationship("Shop", back_populates="owner", uselist=False)
    linked_customer_profiles = relationship("ShopCustomer", back_populates="linked_user")
    notifications = relationship("Notification", back_populates="recipient")
