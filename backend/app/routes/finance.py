
from datetime import date, datetime, timedelta
from decimal import Decimal, InvalidOperation
import math

from flask import Blueprint, jsonify, request, session, current_app
from sqlalchemy.exc import IntegrityError
from sqlalchemy.sql.sqltypes import (
    Date,
    DateTime,
    Integer,
    Float,
    Numeric,
    String,
)

from app import db
from app.models import (
    User,
    Transaction,
    Budget,
    SavingsGoal,
    SavingsContribution,
)


finance_bp = Blueprint("finance", __name__, url_prefix="/api")

ZERO = Decimal("0")
HUNDRED = Decimal("100")

PROTECTED_FIELDS = {
    "id",
    "user_id",
    "created_at",
}

MODEL_CONFIG = {
    "transactions": {
        "model": Transaction,
        "fields": {
            "title": "description",
            "description": "description",
            "amount": "amount",
            "type": "transaction_type",
            "transaction_type": "transaction_type",
            "category": "category",
            "date": "transaction_date",
            "transaction_date": "transaction_date",
        },
        "output": {
            "title": "description",
            "type": "transaction_type",
            "date": "transaction_date",
        },
    },
    "budgets": {
        "model": Budget,
        "fields": {
            "name": "category",
            "category": "category",
            "amount": "monthly_limit",
            "monthly_limit": "monthly_limit",
            "month": "month",
            "year": "year",
        },
        "output": {
            "name": "category",
            "amount": "monthly_limit",
        },
    },
    "savings-goals": {
        "model": SavingsGoal,
        "fields": {
            "name": "title",
            "title": "title",
            "target_amount": "target_amount",
            "current_amount": "current_amount",
            "deadline": "target_date",
            "target_date": "target_date",
        },
        "output": {
            "name": "title",
            "deadline": "target_date",
        },
    },
}


# ---------------------------------------------------------
# AUTHENTICATION
# ---------------------------------------------------------

def get_current_user():
    user_id = session.get("user_id")

    if not user_id:
        return None

    return db.session.get(User, user_id)


@finance_bp.before_request
def require_login():
    if request.method == "OPTIONS":
        return None

    if not get_current_user():
        return jsonify({
            "error": "Authentication required"
        }), 401


# ---------------------------------------------------------
# BUDGET CALCULATIONS
# ---------------------------------------------------------

def get_period_expenses(user_id, year, month):
    """
    Calculate all expenses for one user's calendar month.
    Income is never included.
    """

    start_date = date(year, month, 1)

    if month == 12 and year == 9999:
        expenses = (
            Transaction.query
            .filter(
                Transaction.user_id == user_id,
                Transaction.transaction_type == "expense",
                Transaction.transaction_date >= start_date,
                Transaction.transaction_date <= date.max,
            )
            .all()
        )
    else:
        if month == 12:
            end_date = date(year + 1, 1, 1)
        else:
            end_date = date(year, month + 1, 1)

        expenses = (
            Transaction.query
            .filter(
                Transaction.user_id == user_id,
                Transaction.transaction_type == "expense",
                Transaction.transaction_date >= start_date,
                Transaction.transaction_date < end_date,
            )
            .all()
        )

    return sum(
        (
            Decimal(str(transaction.amount))
            for transaction in expenses
        ),
        ZERO
    )


def get_period_budgets(user_id, year, month):
    return (
        Budget.query
        .filter(
            Budget.user_id == user_id,
            Budget.year == year,
            Budget.month == month,
        )
        .order_by(Budget.id.asc())
        .all()
    )


def calculate_budget_spent(budget):
    """
    Allocate monthly expenses across budget records in order.
    The same expense is not counted against every budget.
    """

    budgets = get_period_budgets(
        budget.user_id,
        budget.year,
        budget.month
    )

    total_expenses = get_period_expenses(
        budget.user_id,
        budget.year,
        budget.month
    )

    previous_limits = ZERO

    for current_budget in budgets:
        limit = Decimal(str(current_budget.monthly_limit))

        if current_budget.id == budget.id:
            return max(
                ZERO,
                min(
                    limit,
                    total_expenses - previous_limits
                )
            )

        previous_limits += limit

    return ZERO


def get_budget_period_summary(user_id, year, month):
    budgets = get_period_budgets(user_id, year, month)

    total_limit = sum(
        (
            Decimal(str(budget.monthly_limit))
            for budget in budgets
        ),
        ZERO
    )

    total_spent = get_period_expenses(
        user_id,
        year,
        month
    )

    return {
        "budget_limit": total_limit,
        "budget_spent": total_spent,
        "budget_remaining": max(
            ZERO,
            total_limit - total_spent
        ),
        "budget_overflow": max(
            ZERO,
            total_spent - total_limit
        ),
    }


def get_active_budget_period(user_id):
    today = date.today()

    current_budgets = get_period_budgets(
        user_id,
        today.year,
        today.month
    )

    if current_budgets:
        return today.year, today.month

    latest_budget = (
        Budget.query
        .filter_by(user_id=user_id)
        .order_by(
            Budget.year.desc(),
            Budget.month.desc(),
            Budget.id.desc()
        )
        .first()
    )

    if latest_budget:
        return latest_budget.year, latest_budget.month

    return today.year, today.month


# ---------------------------------------------------------
# BUDGET ALERTS
# ---------------------------------------------------------

def capture_budget_snapshots(user_id):
    """
    Capture combined budget spending percentages by period.
    Used to detect when a change crosses an alert threshold.
    """

    budgets = (
        Budget.query
        .filter_by(user_id=user_id)
        .order_by(
            Budget.year.asc(),
            Budget.month.asc(),
            Budget.id.asc()
        )
        .all()
    )

    snapshots = {}

    periods = {
        (budget.year, budget.month)
        for budget in budgets
    }

    for year, month in periods:
        summary = get_budget_period_summary(
            user_id,
            year,
            month
        )

        limit = summary["budget_limit"]
        spent = summary["budget_spent"]

        percentage = (
            (spent / limit) * HUNDRED
            if limit > ZERO
            else ZERO
        )

        snapshots[(year, month)] = {
            "limit": limit,
            "spent": spent,
            "percentage": percentage,
        }

    return snapshots


def build_budget_alerts(before, after):
    """
    Create alerts only when spending crosses a threshold.

    80%: warning
    100%: critical
    Above 100%: danger

    A jump from below 80% to above 100% produces a warning
    and an exceeded alert.
    """

    alerts = []

    for period, current in after.items():
        previous = before.get(period, {
            "percentage": ZERO
        })

        old_percentage = previous["percentage"]
        new_percentage = current["percentage"]

        if new_percentage < HUNDRED * Decimal("0.8"):
            continue

        year, month = period
        percentage = round(float(new_percentage), 2)

        if (
            old_percentage < HUNDRED * Decimal("0.8")
            and new_percentage >= HUNDRED * Decimal("0.8")
        ):
            alerts.append({
                "level": "warning",
                "title": "Budget warning: 80% reached",
                "message": (
                    "Your combined budget for "
                    "{}/{} has reached {}% of its limit."
                ).format(month, year, percentage),
                "percentage": percentage,
                "page": "Budgets",
            })

        if (
            old_percentage < HUNDRED
            and new_percentage >= HUNDRED
        ):
            if new_percentage > HUNDRED:
                alerts.append({
                    "level": "danger",
                    "title": "Budget exceeded!",
                    "message": (
                        "Your combined budget for "
                        "{}/{} has been exceeded. Spending is at {}%."
                    ).format(month, year, percentage),
                    "percentage": percentage,
                    "page": "Budgets",
                })
            else:
                alerts.append({
                    "level": "critical",
                    "title": "Budget exhausted",
                    "message": (
                        "Your combined budget for "
                        "{}/{} has reached 100%."
                    ).format(month, year),
                    "percentage": percentage,
                    "page": "Budgets",
                })

        elif (
            old_percentage <= HUNDRED
            and new_percentage > HUNDRED
        ):
            alerts.append({
                "level": "danger",
                "title": "Budget exceeded!",
                "message": (
                    "Your combined budget for "
                    "{}/{} has been exceeded. Spending is at {}%."
                ).format(month, year, percentage),
                "percentage": percentage,
                "page": "Budgets",
            })

    return alerts


def get_budget_alerts(user_id, before):
    after = capture_budget_snapshots(user_id)
    return build_budget_alerts(before, after)


# ---------------------------------------------------------
# VALUE CONVERSION AND VALIDATION
# ---------------------------------------------------------

def convert_value(value, column):
    """
    Convert incoming JSON values according to the database
    column type, rejecting invalid and oversized values.
    """

    if value is None or value == "":
        return None

    column_type = column.type

    if isinstance(column_type, DateTime):
        if isinstance(value, datetime):
            return value

        if not isinstance(value, str):
            raise ValueError("Enter a valid date and time.")

        try:
            return datetime.fromisoformat(
                value.replace("Z", "+00:00")
            )
        except ValueError:
            raise ValueError("Enter a valid date and time.")

    if isinstance(column_type, Date):
        if isinstance(value, datetime):
            return value.date()

        if isinstance(value, date):
            return value

        if not isinstance(value, str):
            raise ValueError("Enter a valid date.")

        try:
            return date.fromisoformat(value[:10])
        except ValueError:
            raise ValueError("Enter a valid date.")

    if isinstance(column_type, Integer):
        if isinstance(value, bool):
            raise ValueError("Enter a valid whole number.")

        try:
            converted = int(value)
        except (TypeError, ValueError, OverflowError):
            raise ValueError("Enter a valid whole number.")

        if isinstance(value, float) and not value.is_integer():
            raise ValueError("Enter a valid whole number.")

        return converted

    if isinstance(column_type, Float):
        if isinstance(value, bool):
            raise ValueError("Enter a valid number.")

        try:
            number = float(value)
        except (TypeError, ValueError, OverflowError):
            raise ValueError("Enter a valid number.")

        if not math.isfinite(number):
            raise ValueError("Enter a valid number.")

        return number

    if isinstance(column_type, Numeric):
        if isinstance(value, bool):
            raise ValueError("Enter a valid amount.")

        try:
            number = Decimal(str(value))
        except (InvalidOperation, TypeError, ValueError):
            raise ValueError("Enter a valid amount.")

        if not number.is_finite():
            raise ValueError("Enter a valid amount.")

        precision = column_type.precision
        scale = column_type.scale

        if scale is not None:
            actual_scale = max(
                0,
                -number.as_tuple().exponent
            )

            if actual_scale > scale:
                raise ValueError(
                    "Amount supports at most {} decimal places.".format(
                        scale
                    )
                )

        if precision is not None and scale is not None:
            max_integer_digits = precision - scale

            if (
                number != ZERO
                and number.copy_abs().adjusted() + 1
                > max_integer_digits
            ):
                raise ValueError("Amount is too large.")

        return number

    if isinstance(column_type, String):
        if not isinstance(value, str):
            raise ValueError(
                "{} must be text.".format(
                    column.name.replace("_", " ").title()
                )
            )

        converted = value.strip()

        if (
            column_type.length is not None
            and len(converted) > column_type.length
        ):
            raise ValueError(
                "{} cannot exceed {} characters.".format(
                    column.name.replace("_", " ").title(),
                    column_type.length
                )
            )

        return converted or None

    return value


def serialize_value(value):
    if isinstance(value, (date, datetime)):
        return value.isoformat()

    if isinstance(value, Decimal):
        return float(value)

    return value


def serialize_contribution(contribution):
    return {
        "id": contribution.id,
        "savings_goal_id": contribution.savings_goal_id,
        "amount": serialize_value(contribution.amount),
        "contributed_at": serialize_value(
            contribution.contributed_at
        ),
        "note": contribution.note,
    }


def serialize_record(record, resource):
    config = MODEL_CONFIG[resource]

    result = {}

    for column in record.__table__.columns:
        result[column.name] = serialize_value(
            getattr(record, column.name)
        )

    for public_name, database_name in config["output"].items():
        result[public_name] = serialize_value(
            getattr(record, database_name)
        )

    result["id"] = record.id

    if resource == "budgets":
        spent = calculate_budget_spent(record)
        limit = Decimal(str(record.monthly_limit))

        result["spent"] = float(spent)
        result["remaining"] = float(
            max(ZERO, limit - spent)
        )

    elif resource == "savings-goals":
        target = Decimal(str(record.target_amount))
        saved = Decimal(str(record.current_amount))

        remaining = max(ZERO, target - saved)

        progress = (
            (saved / target) * HUNDRED
            if target > ZERO
            else ZERO
        )

        result["remaining_amount"] = float(remaining)
        result["progress_percentage"] = round(
            float(progress),
            2
        )
        result["is_completed"] = saved >= target

        result["contributions"] = [
            serialize_contribution(item)
            for item in record.contributions
        ]

    return result


# ---------------------------------------------------------
# SAFE PAYLOAD HANDLING
# ---------------------------------------------------------

def apply_payload(record, payload, resource, creating=False):
    """
    Only explicitly configured fields may be modified.
    Unknown fields and protected database fields are ignored.
    """

    config = MODEL_CONFIG[resource]
    model = config["model"]

    if len(payload) > 20:
        raise ValueError("Too many fields in the request.")

    for public_name, value in payload.items():
        database_name = config["fields"].get(public_name)

        # No fallback to arbitrary database columns.
        if database_name is None:
            continue

        if database_name in PROTECTED_FIELDS:
            continue

        if database_name not in model.__table__.columns:
            continue

        column = model.__table__.columns[database_name]

        converted = convert_value(value, column)

        setattr(
            record,
            database_name,
            converted
        )

    if creating:
        record.user_id = session["user_id"]

        if (
            resource == "savings-goals"
            and record.current_amount is None
        ):
            record.current_amount = ZERO


def validate_record(record, resource):
    """
    Enforce required fields, column lengths and
    resource-specific financial rules.
    """

    for column in record.__table__.columns:
        if column.name in PROTECTED_FIELDS:
            continue

        value = getattr(record, column.name)

        if (
            not column.nullable
            and column.default is None
            and column.server_default is None
            and value is None
        ):
            raise ValueError(
                "{} is required.".format(
                    column.name.replace("_", " ").title()
                )
            )

        if (
            isinstance(column.type, String)
            and value is not None
            and column.type.length is not None
            and len(value) > column.type.length
        ):
            raise ValueError(
                "{} cannot exceed {} characters.".format(
                    column.name.replace("_", " ").title(),
                    column.type.length
                )
            )

    if resource == "transactions":
        if record.amount is None or record.amount <= ZERO:
            raise ValueError(
                "Transaction amount must be greater than zero."
            )

        if record.transaction_type not in ("income", "expense"):
            raise ValueError(
                "Transaction type must be income or expense."
            )

        if not record.category:
            raise ValueError(
                "Transaction category is required."
            )

    elif resource == "budgets":
        if record.month is None or not 1 <= record.month <= 12:
            raise ValueError(
                "Month must be between 1 and 12."
            )

        if record.year is None or not 1 <= record.year <= 9999:
            raise ValueError(
                "Enter a valid budget year."
            )

        if (
            record.monthly_limit is None
            or record.monthly_limit <= ZERO
        ):
            raise ValueError(
                "Budget limit must be greater than zero."
            )

        if not record.category:
            raise ValueError(
                "Budget category is required."
            )

    elif resource == "savings-goals":
        if (
            record.target_amount is None
            or record.target_amount <= ZERO
        ):
            raise ValueError(
                "Savings target must be greater than zero."
            )

        if record.current_amount is None:
            record.current_amount = ZERO

        if record.current_amount < ZERO:
            raise ValueError(
                "Saved amount cannot be negative."
            )

        if record.current_amount > record.target_amount:
            raise ValueError(
                "Saved amount cannot exceed the target."
            )

        if not record.title:
            raise ValueError(
                "Savings goal name is required."
            )


def get_resource(resource):
    return MODEL_CONFIG.get(resource)


def get_json_object():
    payload = request.get_json(silent=True)

    if not isinstance(payload, dict):
        raise ValueError(
            "A valid JSON object is required."
        )

    return payload


# ---------------------------------------------------------
# SAVINGS CONTRIBUTIONS
# ---------------------------------------------------------

@finance_bp.route(
    "/savings-goals/<int:goal_id>/contributions",
    methods=["GET", "POST"]
)
def savings_goal_contributions(goal_id):
    goal = (
        SavingsGoal.query
        .filter_by(
            id=goal_id,
            user_id=session["user_id"]
        )
        .with_for_update()
        .first()
    )

    if not goal:
        return jsonify({
            "error": "Savings goal not found."
        }), 404

    if request.method == "GET":
        contributions = (
            SavingsContribution.query
            .filter_by(savings_goal_id=goal.id)
            .order_by(
                SavingsContribution.contributed_at.desc()
            )
            .all()
        )

        return jsonify({
            "items": [
                serialize_contribution(item)
                for item in contributions
            ]
        }), 200

    try:
        payload = get_json_object()

        raw_amount = payload.get("amount")

        if raw_amount is None or isinstance(raw_amount, bool):
            raise ValueError(
                "Enter a valid contribution amount."
            )

        amount = Decimal(str(raw_amount))

        if not amount.is_finite() or amount <= ZERO:
            raise ValueError(
                "Contribution must be greater than zero."
            )

        target = Decimal(str(goal.target_amount))
        current = Decimal(str(goal.current_amount))
        remaining = target - current

        if remaining <= ZERO:
            raise ValueError(
                "This savings goal has already been completed."
            )

        if amount > remaining:
            raise ValueError(
                "Contribution exceeds the remaining target of KSh {}.".format(
                    remaining
                )
            )

        # Respect the database amount precision.
        amount_column = SavingsContribution.__table__.columns["amount"]
        amount = convert_value(amount, amount_column)

        note = payload.get("note")

        if note is not None:
            if not isinstance(note, str):
                raise ValueError(
                    "Contribution note must be text."
                )

            note = note.strip()

            if len(note) > 255:
                raise ValueError(
                    "Contribution note cannot exceed 255 characters."
                )

        contribution = SavingsContribution(
            savings_goal_id=goal.id,
            amount=amount,
            note=note or None
        )

        goal.current_amount = current + amount

        db.session.add(contribution)
        db.session.commit()

        return jsonify({
            "message": "Contribution added successfully.",
            "item": serialize_contribution(contribution),
            "goal": serialize_record(goal, "savings-goals"),
            "budget_alerts": [],
        }), 201

    except (
        ValueError,
        TypeError,
        InvalidOperation,
        OverflowError
    ) as error:
        db.session.rollback()

        return jsonify({
            "error": str(error)
        }), 400

    except IntegrityError:
        db.session.rollback()

        return jsonify({
            "error": "Contribution violates a database rule."
        }), 409

    except Exception:
        db.session.rollback()

        current_app.logger.exception(
            "Could not add savings contribution"
        )

        return jsonify({
            "error": "Could not add contribution. Please try again."
        }), 500


# ---------------------------------------------------------
# COLLECTION ROUTES
# ---------------------------------------------------------

@finance_bp.route("/<resource>", methods=["GET", "POST"])
def collection(resource):
    config = get_resource(resource)

    if not config:
        return jsonify({
            "error": "Resource not found"
        }), 404

    model = config["model"]
    user_id = session["user_id"]

    if request.method == "GET":
        records = (
            model.query
            .filter_by(user_id=user_id)
            .order_by(model.id.desc())
            .all()
        )

        return jsonify({
            "items": [
                serialize_record(record, resource)
                for record in records
            ]
        }), 200

    try:
        payload = get_json_object()

        before = (
            capture_budget_snapshots(user_id)
            if resource in ("transactions", "budgets")
            else {}
        )

        record = model()

        apply_payload(
            record,
            payload,
            resource,
            creating=True
        )

        validate_record(record, resource)

        db.session.add(record)
        db.session.commit()

        alerts = (
            get_budget_alerts(user_id, before)
            if resource in ("transactions", "budgets")
            else []
        )

        return jsonify({
            "message": "Record created successfully",
            "item": serialize_record(record, resource),
            "budget_alerts": alerts,
        }), 201

    except (
        ValueError,
        TypeError,
        InvalidOperation,
        OverflowError
    ) as error:
        db.session.rollback()

        return jsonify({
            "error": str(error)
        }), 400

    except IntegrityError:
        db.session.rollback()

        return jsonify({
            "error": (
                "A record with these details already exists "
                "or violates a database rule."
            )
        }), 409

    except Exception:
        db.session.rollback()

        current_app.logger.exception(
            "Could not create %s",
            resource
        )

        return jsonify({
            "error": "Could not create record. Please try again."
        }), 500


# ---------------------------------------------------------
# INDIVIDUAL RECORD ROUTES
# ---------------------------------------------------------

@finance_bp.route(
    "/<resource>/<int:record_id>",
    methods=["PUT", "PATCH", "DELETE"]
)
def item(resource, record_id):
    config = get_resource(resource)

    if not config:
        return jsonify({
            "error": "Resource not found"
        }), 404

    model = config["model"]
    user_id = session["user_id"]

    record = (
        model.query
        .filter_by(
            id=record_id,
            user_id=user_id
        )
        .first()
    )

    if not record:
        return jsonify({
            "error": "Record not found"
        }), 404

    if request.method == "DELETE":
        try:
            before = (
                capture_budget_snapshots(user_id)
                if resource in ("transactions", "budgets")
                else {}
            )

            db.session.delete(record)
            db.session.commit()

            alerts = (
                get_budget_alerts(user_id, before)
                if resource in ("transactions", "budgets")
                else []
            )

            return jsonify({
                "message": "Record deleted successfully",
                "budget_alerts": alerts,
            }), 200

        except Exception:
            db.session.rollback()

            current_app.logger.exception(
                "Could not delete record"
            )

            return jsonify({
                "error": "Could not delete record."
            }), 500

    try:
        payload = get_json_object()

        before = (
            capture_budget_snapshots(user_id)
            if resource in ("transactions", "budgets")
            else {}
        )

        apply_payload(
            record,
            payload,
            resource
        )

        validate_record(record, resource)

        db.session.commit()

        alerts = (
            get_budget_alerts(user_id, before)
            if resource in ("transactions", "budgets")
            else []
        )

        return jsonify({
            "message": "Record updated successfully",
            "item": serialize_record(record, resource),
            "budget_alerts": alerts,
        }), 200

    except (
        ValueError,
        TypeError,
        InvalidOperation,
        OverflowError
    ) as error:
        db.session.rollback()

        return jsonify({
            "error": str(error)
        }), 400

    except IntegrityError:
        db.session.rollback()

        return jsonify({
            "error": (
                "This update conflicts with an existing record "
                "or database rule."
            )
        }), 409

    except Exception:
        db.session.rollback()

        current_app.logger.exception(
            "Could not update record"
        )

        return jsonify({
            "error": "Could not update record."
        }), 500


# ---------------------------------------------------------
# DASHBOARD SUMMARY
# ---------------------------------------------------------

@finance_bp.route("/dashboard/summary", methods=["GET"])
def dashboard_summary():
    user_id = session["user_id"]

    transactions = Transaction.query.filter_by(
        user_id=user_id
    ).all()

    income = sum(
        (
            Decimal(str(item.amount))
            for item in transactions
            if item.transaction_type == "income"
        ),
        ZERO
    )

    expenses = sum(
        (
            Decimal(str(item.amount))
            for item in transactions
            if item.transaction_type == "expense"
        ),
        ZERO
    )

    budgets = Budget.query.filter_by(
        user_id=user_id
    ).all()

    goals = SavingsGoal.query.filter_by(
        user_id=user_id
    ).all()

    year, month = get_active_budget_period(user_id)

    period_summary = get_budget_period_summary(
        user_id,
        year,
        month
    )

    # Spend the combined budget pool first.
    # Income reserve is reduced only by budget overflow.
    income_reserve = max(
        ZERO,
        income - period_summary["budget_overflow"]
    )

    total_saved = sum(
        (
            Decimal(str(item.current_amount))
            for item in goals
        ),
        ZERO
    )

    return jsonify({
        "income": float(income),
        "expenses": float(expenses),
        "balance": float(income_reserve),
        "income_reserve": float(income_reserve),

        "budget_period": {
            "year": year,
            "month": month,
        },

        "budget_spent": float(
            period_summary["budget_spent"]
        ),

        "budget_remaining": float(
            period_summary["budget_remaining"]
        ),

        "budget_overflow": float(
            period_summary["budget_overflow"]
        ),

        "transaction_count": len(transactions),
        "budget_count": len(budgets),
        "savings_goal_count": len(goals),

        "total_budget": float(
            period_summary["budget_limit"]
        ),

        "total_saved": float(total_saved),
    }), 200
