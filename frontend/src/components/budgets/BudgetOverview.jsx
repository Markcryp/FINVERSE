
import {
  Wallet,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react'

const currency = new Intl.NumberFormat('en-KE', {
  style: 'currency',
  currency: 'KES',
  maximumFractionDigits: 0,
})

function formatMoney(value) {
  return currency.format(Number(value) || 0)
}

export default function BudgetOverview({
  budgets = [],
  loading = false,
  onViewAll,
}) {
  const totalRemaining = budgets.reduce((total, budget) => {
    const limit = Number(
      budget.monthly_limit ?? budget.amount ?? 0
    )

    const spent = Number(budget.spent ?? 0)

    const remaining = Number(
      budget.remaining ?? Math.max(0, limit - spent)
    )

    return total + remaining
  }, 0)

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <span className="panel-kicker">
            FINANCIAL PLANNING
          </span>

          <h2>Budget Overview</h2>
        </div>

        <Wallet size={20} />
      </div>

      {loading ? (
        <div className="dashboard-empty">
          Loading budgets...
        </div>
      ) : budgets.length === 0 ? (
        <div className="dashboard-empty">
          <Wallet size={28} />

          <h3>No budgets created</h3>

          <p>
            Create a budget to start tracking your spending.
          </p>
        </div>
      ) : (
        <>
          <div className="budget-overview-total">
            <span>Total remaining budget</span>

            <strong>{formatMoney(totalRemaining)}</strong>
          </div>

          <div className="budget-overview-list">
            {budgets.slice(0, 5).map((budget) => {
              const limit = Number(
                budget.monthly_limit ?? budget.amount ?? 0
              )

              const spent = Number(budget.spent ?? 0)

              const remaining = Number(
                budget.remaining ?? Math.max(0, limit - spent)
              )

              const percentage = limit > 0
                ? Math.min((spent / limit) * 100, 100)
                : 0

              const depleted = remaining <= 0 && limit > 0
              const nearlyDepleted = percentage >= 80

              return (
                <div
                  key={budget.id}
                  className="budget-overview-item"
                >
                  <div className="budget-overview-heading">
                    <strong>
                      {budget.category || budget.name || 'Budget'}
                    </strong>

                    <strong>
                      {formatMoney(remaining)}
                    </strong>
                  </div>

                  <div className="budget-overview-heading">
                    <span>
                      Spent: {formatMoney(spent)}
                    </span>

                    <span>
                      Limit: {formatMoney(limit)}
                    </span>
                  </div>

                  <div
                    className="budget-progress-track"
                    role="progressbar"
                    aria-valuenow={Math.round(percentage)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${budget.category || budget.name || 'Budget'} spending`}
                  >
                    <div
                      className={`budget-progress-fill ${
                        depleted ? 'over-budget' : ''
                      }`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>

                  <div className="budget-overview-footer">
                    <span>
                      {percentage.toFixed(0)}% used
                    </span>

                    {depleted ? (
                      <span className="budget-warning">
                        <AlertTriangle size={13} />
                        Budget depleted
                      </span>
                    ) : nearlyDepleted ? (
                      <span className="budget-warning">
                        <AlertTriangle size={13} />
                        Near limit
                      </span>
                    ) : (
                      <span className="budget-safe">
                        <CheckCircle2 size={13} />
                        On track
                      </span>
                    )}
                  </div>

                  <div className="budget-overview-footer">
                    <span>Available to spend</span>

                    <strong>{formatMoney(remaining)}</strong>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}

      <button
        type="button"
        className="transactions-footer"
        onClick={onViewAll}
      >
        View all budgets
      </button>
    </section>
  )
}
