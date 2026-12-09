
import { TrendingUp } from 'lucide-react'

const currency = new Intl.NumberFormat('en-KE', {
  style: 'currency',
  currency: 'KES',
  maximumFractionDigits: 0,
})

export default function IncomeCard({ income = 0, loading = false }) {
  return (
    <article className="stat-card stat-income">
      <div className="stat-card-top">
        <span>Total Income</span>
        <div className="stat-icon">
          <TrendingUp size={19} />
        </div>
      </div>

      <div className="stat-value">
        {loading ? 'Loading...' : currency.format(Number(income) || 0)}
      </div>

      <div className="stat-description">
        Money received
      </div>
    </article>
  )
}
