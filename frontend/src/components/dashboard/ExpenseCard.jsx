
import { TrendingDown } from 'lucide-react'

const currency = new Intl.NumberFormat('en-KE', {
  style: 'currency',
  currency: 'KES',
  maximumFractionDigits: 0,
})

export default function ExpenseCard({ expenses = 0, loading = false }) {
  return (
    <article className="stat-card stat-expenses">
      <div className="stat-card-top">
        <span>Total Expenses</span>
        <div className="stat-icon">
          <TrendingDown size={19} />
        </div>
      </div>

      <div className="stat-value">
        {loading ? 'Loading...' : currency.format(Number(expenses) || 0)}
      </div>

      <div className="stat-description">
        Money spent
      </div>
    </article>
  )
}
