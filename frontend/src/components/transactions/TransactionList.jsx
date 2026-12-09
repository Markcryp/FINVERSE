
import { ArrowDownRight, ArrowUpRight, Activity } from 'lucide-react'

const currency = new Intl.NumberFormat('en-KE', {
  style: 'currency',
  currency: 'KES',
  maximumFractionDigits: 0,
})

function formatDate(value) {
  if (!value) return 'Recently'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return 'Recently'

  return date.toLocaleDateString('en-KE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export default function TransactionList({
  transactions = [],
  loading = false,
  onViewAll,
}) {
  if (loading) {
    return <div className="dashboard-empty">Loading transactions...</div>
  }

  return (
    <section className="panel transactions-panel">
      <div className="panel-heading">
        <div>
          <span className="panel-kicker">YOUR ACTIVITY</span>
          <h2>Recent Transactions</h2>
        </div>

        <span className="transaction-count">
          {transactions.length} shown
        </span>
      </div>

      {transactions.length === 0 ? (
        <div className="dashboard-empty">
          <Activity size={30} />
          <h3>No transactions yet</h3>
          <p>Your financial activity will appear here.</p>
        </div>
      ) : (
        <div className="dashboard-transaction-list">
          {transactions.map((transaction, index) => {
            const type = String(
              transaction.type || transaction.transaction_type || 'expense'
            ).toLowerCase()

            const isIncome = type === 'income'

            return (
              <div
                className="dashboard-transaction"
                key={transaction.id || index}
              >
                <div
                  className={`transaction-symbol ${
                    isIncome ? 'symbol-income' : 'symbol-expense'
                  }`}
                >
                  {isIncome
                    ? <ArrowDownRight size={18} />
                    : <ArrowUpRight size={18} />}
                </div>

                <div className="transaction-description">
                  <strong>
                    {transaction.title ||
                      transaction.name ||
                      transaction.description ||
                      'Transaction'}
                  </strong>

                  <span>
                    {transaction.category || type} ·{' '}
                    {formatDate(
                      transaction.date ||
                      transaction.transaction_date ||
                      transaction.created_at
                    )}
                  </span>
                </div>

                <div
                  className={`transaction-amount ${
                    isIncome ? 'amount-income' : 'amount-expense'
                  }`}
                >
                  {isIncome ? '+' : '-'}
                  {currency.format(Number(transaction.amount) || 0)}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <button
        className="transactions-footer"
        type="button"
        onClick={onViewAll}
      >
        <span>View all transactions</span>
      </button>
    </section>
  )
}
