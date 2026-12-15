from datetime import UTC, date, datetime
from uuid import UUID, uuid4

from sqlalchemy import JSON, CheckConstraint, DateTime, ForeignKey, Index, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from .database import Base


class User(Base):
    __tablename__ = "users"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    email: Mapped[str] = mapped_column(String(254), unique=True)
    name: Mapped[str] = mapped_column(String(60))
    password_hash: Mapped[str] = mapped_column(String(255))
    version: Mapped[int] = mapped_column(default=1)
    resume: Mapped[dict | None] = mapped_column(JSON)
    analysis: Mapped[dict | None] = mapped_column(JSON)


class Application(Base):
    __tablename__ = "applications"
    __table_args__ = (
        Index("applications_by_owner", "owner", "applied"),
        CheckConstraint("score IS NULL OR score BETWEEN 0 AND 100", name="valid_score"),
        CheckConstraint(
            "status IN ('Applied','Screening','Interview','Offer','Rejected')",
            name="valid_status",
        ),
    )
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    owner: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    company: Mapped[str] = mapped_column(String(100))
    role: Mapped[str] = mapped_column(String(120))
    status: Mapped[str] = mapped_column(String(24))
    applied: Mapped[date]
    interview: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    notes: Mapped[str] = mapped_column(Text)
    score: Mapped[int | None]
    created: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC)
    )
