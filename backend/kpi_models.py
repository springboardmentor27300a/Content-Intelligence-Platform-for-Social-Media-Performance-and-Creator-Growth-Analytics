from sqlalchemy import (
    Column,
    Integer,
    String,
    Numeric,
    DateTime,
    ForeignKey
)
from sqlalchemy.sql import func
from database import Base


class KPI(Base):
    __tablename__ = "kpis"

    kpi_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    user_id = Column(
        Integer,
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False
    )

    kpi_name = Column(
        String(100),
        nullable=False
    )

    target_value = Column(
        Numeric(12, 2),
        nullable=False
    )

    actual_value = Column(
        Numeric(12, 2),
        default=0,
        nullable=False
    )

    period = Column(
        String(50),
        default="monthly",
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
