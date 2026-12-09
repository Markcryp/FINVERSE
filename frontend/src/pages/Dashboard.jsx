
import { useCallback, useEffect, useState } from 'react'

import {
  ArrowDownRight,
  ArrowUpRight,
  RefreshCw,
  Wallet,
  TrendingUp,
  TrendingDown,
  Activity,
  ArrowRight,
  Plus,
  Target,
  ArrowLeftRight,
  Sparkles,
  Move3D,
} from 'lucide-react'

import api from '../services/api'
import { useAuth } from '../context/AuthContext'

import FinanceWorld from '../components/3d/FinanceWorld'
import FinanceChart from '../components/3d/FinanceChart'

const currency = new Intl.NumberFormat('en-KE', {
  style: 'currency',
  currency: 'KES',
  maximumFractionDigits: 0,
})

function formatMoney(value) {
  return currency.format(Number(value) || 0)
}

function formatDate(value) {
  if (!value) return 'Recently'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Recently'
  }

  return date.toLocaleDateString('en-KE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function getTransactionType(transaction) {
  return String(
    transaction.type ||
    transaction.transaction_type ||
    'expense'
  ).toLowerCase()
}

function getWelcomeName(user) {
  const emailName = user?.email
    ? user.email.split('@')[0]
    : ''

  const rawName =
    emailName ||
    user?.full_name ||
    user?.fullName ||
    user?.name ||
    user?.username ||
    'Investor'

  return String(rawName)
    .replace(/[._-]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function Dashboard({ onNavigate }) {
  const { user } = useAuth()

  const [summary, setSummary] = useState({
    income: 0,
    expenses: 0,
    balance: 0,
    income_reserve: 0,
    transaction_count: 0,
    budget_count: 0,
    savings_goal_count: 0,
    total_budget: 0,
    total_saved: 0,
  })

  const [totalRemainingBudget, setTotalRemainingBudget] = useState(0)
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const [
        summaryResponse,
        transactionsResponse,
        budgetsResponse,
      ] = await Promise.all([
        api.get('/api/dashboard/summary'),
        api.get('/api/transactions'),
        api.get('/api/budgets'),
      ])

      const summaryData = summaryResponse.data || {}
      const transactionData = transactionsResponse.data || {}
      const budgetData = budgetsResponse.data || {}

      setSummary({
        income: Number(summaryData.income || 0),
        expenses: Number(summaryData.expenses || 0),

        balance: Number(
          summaryData.income_reserve ??
          summaryData.balance ??
          0
        ),

        income_reserve: Number(
          summaryData.income_reserve ??
          summaryData.balance ??
          0
        ),

        transaction_count: Number(
          summaryData.transaction_count || 0
        ),

        budget_count: Number(
          summaryData.budget_count || 0
        ),

        savings_goal_count: Number(
          summaryData.savings_goal_count || 0
        ),

        total_budget: Number(
          summaryData.total_budget || 0
        ),

        total_saved: Number(
          summaryData.total_saved || 0
        ),
      })

      const budgetRecords = Array.isArray(budgetData)
        ? budgetData
        : budgetData.items || budgetData.budgets || []

      const remainingTotal = budgetRecords.reduce(
        (total, budget) => {
          const limit = Number(
            budget.monthly_limit ?? budget.amount ?? 0
          )

          const spent = Number(budget.spent || 0)

          const remaining = Number(
            budget.remaining ?? Math.max(0, limit - spent)
          )

          return total + remaining
        },
        0
      )

      setTotalRemainingBudget(remainingTotal)

      const records = Array.isArray(transactionData)
        ? transactionData
        : transactionData.items ||
          transactionData.transactions ||
          []

      setTransactions(
        Array.isArray(records) ? records : []
      )

    } catch (err) {
      console.error('Dashboard loading error:', err)

      if (err.response?.status === 401) {
        setError(
          'Your session has expired. Please sign in again.'
        )
      } else {
        setError(
          err.response?.data?.error ||
          'We could not load your financial information.'
        )
      }
    } finally {
      setLoading(false)
    }
  }, [])

  // Initial dashboard load and automatic synchronization.
  useEffect(() => {
    loadDashboard()

    // Refresh when another part of FINVERSE reports a data change.
    const handleDataUpdate = () => {
      loadDashboard()
    }

    // Refresh when the user returns to the browser tab.
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        loadDashboard()
      }
    }

    // Refresh when the browser window regains focus.
    const handleWindowFocus = () => {
      loadDashboard()
    }

    window.addEventListener(
      'finverse:data-updated',
      handleDataUpdate
    )

    window.addEventListener(
      'focus',
      handleWindowFocus
    )

    document.addEventListener(
      'visibilitychange',
      handleVisibilityChange
    )

    return () => {
      window.removeEventListener(
        'finverse:data-updated',
        handleDataUpdate
      )

      window.removeEventListener(
        'focus',
        handleWindowFocus
      )

      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange
      )
    }
  }, [loadDashboard])

  const welcomeName = getWelcomeName(user)

  const stats = [
    {
      label: 'Income Reserve',
      value: summary.income_reserve,
      icon: Wallet,
      className: 'balance',
      description: 'Available after budget allocations',
    },
    {
      label: 'Total Income',
      value: summary.income,
      icon: TrendingUp,
      className: 'income',
      description: 'Money received',
    },
    {
      label: 'Total Expenses',
      value: summary.expenses,
      icon: TrendingDown,
      className: 'expenses',
      description: 'All recorded spending',
    },
    {
      label: 'Transactions',
      value: summary.transaction_count,
      icon: Activity,
      className: 'count',
      description: 'Recorded transactions',
      isCount: true,
    },
  ]

  const totalFinancialRecords =
    summary.transaction_count +
    summary.budget_count +
    summary.savings_goal_count

  const recentTransactions = transactions.slice(0, 6)

  return (
    <section className="dashboard">

      {/* Welcome header */}
      <div className="welcome-section">
        <div>
          <div className="dashboard-eyebrow">
            FINANCIAL OVERVIEW
          </div>

          <h1>
            Welcome back,{' '}
            <span>{welcomeName}</span>
          </h1>

          <p>
            Your money, your world. Explore your financial universe.
          </p>
        </div>

        <button
          className="dashboard-refresh"
          onClick={loadDashboard}
          disabled={loading}
          type="button"
        >
          <RefreshCw
            size={16}
            className={loading ? 'spin-icon' : ''}
          />

          Refresh
        </button>
      </div>

      {error && (
        <div className="dashboard-error">
          <span>{error}</span>

          <button
            onClick={loadDashboard}
            type="button"
          >
            Try again
          </button>
        </div>
      )}

      {/* MAIN MONEY UNIVERSE */}
      <section
        className="panel globe-panel universe-hero"
        style={{
          width: '100%',
          margin: '24px 0 30px',
          overflow: 'hidden',
          position: 'relative',
          background: 'linear-gradient(145deg, #050b19, #0a1023 65%, #10102a)',
          border: '1px solid rgba(56, 210, 255, 0.22)',
          boxShadow: '0 18px 65px rgba(0, 170, 255, 0.09)',
        }}
      >
        <div
          className="panel-heading"
          style={{
            padding: '22px 24px 12px',
            position: 'relative',
            zIndex: 2,
          }}
        >
          <div>
            <div
              className="panel-kicker"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <Sparkles size={15} />
              THE FINVERSE EXPERIENCE
            </div>

            <h2
              style={{
                fontSize: 'clamp(24px, 3vw, 36px)',
                marginTop: 8,
              }}
            >
              Your Money Universe
            </h2>

            <p className="panel-subtitle">
              Explore your financial world in three dimensions.
            </p>
          </div>

          <span className="live-indicator">
            <span
              style={{
                display: 'inline-block',
                width: 7,
                height: 7,
                borderRadius: '50%',
                background: '#35e6a0',
                marginRight: 7,
              }}
            />
            LIVE 3D
          </span>
        </div>

        <div
          className="dashboard-globe"
          style={{
            width: '100%',
            height: 'clamp(540px, 72vh, 760px)',
            minHeight: 540,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <FinanceWorld
            summary={summary}
            loading={loading}
          />

          <div
            style={{
              position: 'absolute',
              left: 22,
              bottom: 18,
              zIndex: 3,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '9px 13px',
              borderRadius: 30,
              background: 'rgba(5, 15, 33, 0.78)',
              border: '1px solid rgba(56, 210, 255, 0.2)',
              color: '#a9d8ef',
              fontSize: 11,
              pointerEvents: 'none',
            }}
          >
            <Move3D size={14} />
            DRAG TO EXPLORE · SCROLL TO ZOOM
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            padding: '13px 24px 20px',
            borderTop: '1px solid rgba(100, 180, 255, 0.12)',
            color: '#91a8c4',
            fontSize: 12,
          }}
        >
          <span>FINVERSE · FINANCIAL COMMAND CENTRE</span>

          <span>
            {loading
              ? 'Synchronizing financial data...'
              : 'Connected to your financial records'}
          </span>
        </div>
      </section>

      {/* FINANCIAL SUMMARY */}
      <div className="stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon

          return (
            <article
              className={`stat-card stat-${stat.className}`}
              key={stat.label}
            >
              <div className="stat-card-top">
                <span>{stat.label}</span>

                <div className="stat-icon">
                  <Icon size={19} />
                </div>
              </div>

              <div className="stat-value">
                {loading
                  ? 'Loading...'
                  : stat.isCount
                    ? stat.value.toLocaleString('en-KE')
                    : formatMoney(stat.value)}
              </div>

              <div className="stat-description">
                {stat.description}
              </div>
            </article>
          )
        })}
      </div>

      {/* FINANCIAL SHORTCUTS */}
      <div
        className="dashboard-shortcuts"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 12,
          margin: '24px 0',
        }}
      >
        <button
          className="finance-primary-button"
          onClick={() => onNavigate?.('Transactions')}
          type="button"
        >
          <Plus size={17} />
          Manage transactions
        </button>

        <button
          className="finance-secondary-button"
          onClick={() => onNavigate?.('Budgets')}
          type="button"
        >
          <Wallet size={17} />
          Manage budgets
        </button>

        <button
          className="finance-secondary-button"
          onClick={() => onNavigate?.('Savings Goals')}
          type="button"
        >
          <Target size={17} />
          Manage savings
        </button>
      </div>

      {/* ADDITIONAL FINANCIAL INFORMATION */}
      <div
        className="finance-overview-grid"
        style={{ marginBottom: 22 }}
      >
        <div className="finance-overview-card">
          <div className="finance-overview-icon">
            <Wallet size={20} />
          </div>

          <span>Budget remaining</span>

          <strong>
            {loading
              ? 'Loading...'
              : formatMoney(totalRemainingBudget)}
          </strong>
        </div>

        <div className="finance-overview-card">
          <div className="finance-overview-icon">
            <Target size={20} />
          </div>

          <span>Total saved towards goals</span>

          <strong>
            {loading
              ? 'Loading...'
              : formatMoney(summary.total_saved)}
          </strong>
        </div>

        <div className="finance-overview-card">
          <div className="finance-overview-icon">
            <ArrowLeftRight size={20} />
          </div>

          <span>Active financial records</span>

          <strong>
            {loading
              ? 'Loading...'
              : totalFinancialRecords}
          </strong>
        </div>
      </div>

      {/* FINANCIAL ANALYTICS */}
      <section className="panel performance-panel">
        <div className="panel-heading">
          <div>
            <span className="panel-kicker">
              FINANCIAL ANALYTICS
            </span>

            <h2>Income vs Expenses</h2>

            <p className="panel-subtitle">
              Your financial performance based on recorded transactions.
            </p>
          </div>

          <span className="live-indicator">
            LIVE DATA
          </span>
        </div>

        <div className="performance-chart">
          <FinanceChart transactions={transactions} />
        </div>

        <div className="chart-note">
          Analytics are calculated from your recorded transactions.
        </div>
      </section>

      {/* RECENT TRANSACTIONS */}
      <section
        className="panel transactions-panel"
        style={{ marginTop: 24 }}
      >
        <div className="panel-heading">
          <div>
            <span className="panel-kicker">
              YOUR ACTIVITY
            </span>

            <h2>Recent Transactions</h2>
          </div>

          <span className="transaction-count">
            {recentTransactions.length} shown
          </span>
        </div>

        {loading ? (
          <div className="dashboard-empty">
            Loading your transactions...
          </div>
        ) : recentTransactions.length === 0 ? (
          <div className="dashboard-empty">
            <Activity size={30} />

            <h3>No transactions yet</h3>

            <p>
              Your financial activity will appear here.
            </p>

            <button
              className="finance-primary-button"
              onClick={() => onNavigate?.('Transactions')}
              type="button"
            >
              <Plus size={16} />
              Add your first transaction
            </button>
          </div>
        ) : (
          <div className="dashboard-transaction-list">
            {recentTransactions.map((transaction, index) => {
              const type = getTransactionType(transaction)
              const isIncome = type === 'income'

              return (
                <div
                  className="dashboard-transaction"
                  key={transaction.id || index}
                >
                  <div
                    className={`transaction-symbol ${
                      isIncome
                        ? 'symbol-income'
                        : 'symbol-expense'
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
                      isIncome
                        ? 'amount-income'
                        : 'amount-expense'
                    }`}
                  >
                    {isIncome ? '+' : '-'}
                    {formatMoney(transaction.amount)}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <button
          className="transactions-footer"
          onClick={() => onNavigate?.('Transactions')}
          type="button"
        >
          <span>View all transactions</span>

          <ArrowRight size={16} />
        </button>
      </section>
    </section>
  )
}

export default Dashboard
