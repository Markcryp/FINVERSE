
from datetime import datetime, timezone

from app import db


class SavingsGoal(db.Model):
    __tablename__ = "savings_goals"

    id = db.Column(db.Integer, primary_key=True)

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    title = db.Column(
        db.String(120),
        nullable=False
    )

    target_amount = db.Column(
        db.Numeric(12, 2),
        nullable=False
    )

    current_amount = db.Column(
        db.Numeric(12, 2),
        nullable=False,
        default=0
    )

    target_date = db.Column(
        db.Date,
        nullable=True
    )

    created_at = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    contributions = db.relationship(
        "SavingsContribution",
        back_populates="savings_goal",
        cascade="all, delete-orphan",
        order_by="SavingsContribution.contributed_at.desc()"
    )

    __table_args__ = (
        db.CheckConstraint(
            "target_amount > 0",
            name="check_savings_target"
        ),
        db.CheckConstraint(
            "current_amount >= 0 AND current_amount <= target_amount",
            name="check_savings_progress"
        ),
    )
