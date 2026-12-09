
from datetime import datetime, timezone

from app import db


class Transaction(db.Model):
    __tablename__ = "transactions"

    id = db.Column(db.Integer, primary_key=True)

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    transaction_type = db.Column(
        db.String(10),
        nullable=False
    )

    amount = db.Column(
        db.Numeric(12, 2),
        nullable=False
    )

    category = db.Column(
        db.String(80),
        nullable=False
    )

    description = db.Column(
        db.String(255)
    )

    transaction_date = db.Column(
        db.Date,
        nullable=False,
        default=lambda: datetime.now(timezone.utc).date()
    )

    created_at = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    __table_args__ = (
        db.CheckConstraint(
            "transaction_type IN ('income', 'expense')",
            name="check_transaction_type"
        ),
        db.CheckConstraint(
            "amount > 0",
            name="check_transaction_amount"
        ),
    )
