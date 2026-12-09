
from datetime import datetime, timezone

from app import db


class SavingsContribution(db.Model):
    __tablename__ = "savings_contributions"

    id = db.Column(
        db.Integer,
        primary_key=True
    )

    savings_goal_id = db.Column(
        db.Integer,
        db.ForeignKey("savings_goals.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    amount = db.Column(
        db.Numeric(12, 2),
        nullable=False
    )

    contributed_at = db.Column(
        db.DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc)
    )

    note = db.Column(
        db.String(255),
        nullable=True
    )

    savings_goal = db.relationship(
        "SavingsGoal",
        back_populates="contributions"
    )

    __table_args__ = (
        db.CheckConstraint(
            "amount > 0",
            name="check_contribution_amount"
        ),
    )
