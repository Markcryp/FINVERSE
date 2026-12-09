
from datetime import datetime, timezone

from app import db


class Budget(db.Model):
    __tablename__ = "budgets"

    id = db.Column(db.Integer, primary_key=True)

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    category = db.Column(
        db.String(80),
        nullable=False
    )

    monthly_limit = db.Column(
        db.Numeric(12, 2),
        nullable=False
    )

    month = db.Column(
        db.Integer,
        nullable=False
    )

    year = db.Column(
        db.Integer,
        nullable=False
    )

    created_at = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    __table_args__ = (
        db.CheckConstraint(
            "monthly_limit > 0",
            name="check_budget_limit"
        ),
        db.CheckConstraint(
            "month >= 1 AND month <= 12",
            name="check_budget_month"
        ),
        db.UniqueConstraint(
            "user_id",
            "category",
            "month",
            "year",
            name="unique_user_category_budget"
        ),
    )
