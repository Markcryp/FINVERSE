
import { Wallet, TrendingUp } from 'lucide-react'

const currency = new Intl.NumberFormat('en-KE', {
  style: 'currency',
  currency: 'KES',
  maximumFractionDigits: 0,
})

export default function BalanceCard({ balance = 0, loading = false }) {
  return (
    <article className="stat-card stat-balance">
      <div className="stat-card-top">
        <span>Total Balance</span>
        <div className="stat-icon">
          <Wallet size={19} />
        </div>
      </div>

      <div className="stat-value">
        {loading ? 'Loading...' : currency.format(Number(balance) || 0)}
      </div>

      <div className="stat-description">
        <TrendingUp size={14} />
        Income minus expenses
      </div>
    </article>
  )
}
