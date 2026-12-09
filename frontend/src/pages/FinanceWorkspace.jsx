
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'

import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  Target,
  CalendarDays,
  RefreshCw,
  CircleDollarSign,
  History,
  CheckCircle2,
} from 'lucide-react'

import api from '../services/api'
import './finance.css'

const RESOURCE_CONFIG = {
  Transactions: {
    endpoint: 'transactions',
    icon: ArrowLeftRightIcon,
    description: 'Track every shilling coming in and going out.',
    fields: [
      { name: 'title', label: 'Transaction description', type: 'text', required: true },
      { name: 'amount', label: 'Amount (KSh)', type: 'number', required: true },
      { name: 'type', label: 'Transaction type', type: 'select', options: ['income', 'expense'], required: true },
      { name: 'category', label: 'Category', type: 'text', required: true },
      { name: 'date', label: 'Date', type: 'date', required: true },
    ],
  },

  Budgets: {
    endpoint: 'budgets',
    icon: Wallet,
    description: 'Set monthly spending limits and monitor expenses.',
    fields: [
      { name: 'category', label: 'Budget category', type: 'text', required: true },
      { name: 'amount', label: 'Monthly limit (KSh)', type: 'number', required: true },
      { name: 'month', label: 'Month (1-12)', type: 'number', required: true },
      { name: 'year', label: 'Year', type: 'number', required: true },
    ],
  },

  'Savings Goals': {
    endpoint: 'savings-goals',
    icon: Target,
    description: 'Set savings targets, add contributions and monitor your progress.',
    fields: [
      { name: 'name', label: 'Goal name', type: 'text', required: true },
      { name: 'target_amount', label: 'Target amount (KSh)', type: 'number', required: true },
      { name: 'current_amount', label: 'Amount saved (KSh)', type: 'number', required: true },
      { name: 'deadline', label: 'Target date', type: 'date' },
    ],
  },
}

function ArrowLeftRightIcon({ size = 20 }) {
  return <span style={{ fontSize: size }}>↔</span>
}

function money(value) {
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    maximumFractionDigits: 2,
  }).format(Number(value || 0))
}

function today() {
  const now = new Date()
  const offset = now.getTimezoneOffset() * 60000

  return new Date(now.getTime() - offset)
    .toISOString()
    .slice(0, 10)
}

function emptyForm(resource) {
  const config = RESOURCE_CONFIG[resource]
  const values = {}
  const now = new Date()

  config.fields.forEach((field) => {
    if (field.name === 'date') {
      values.date = today()
    } else if (field.name === 'type') {
      values.type = 'expense'
    } else if (field.name === 'month') {
      values.month = String(now.getMonth() + 1)
    } else if (field.name === 'year') {
      values.year = String(now.getFullYear())
    } else if (field.name === 'current_amount') {
      values.current_amount = '0'
    } else {
      values[field.name] = ''
    }
  })

  return values
}

function getError(error) {
  return (
    error.response?.data?.error ||
    error.response?.data?.message ||
    error.message ||
    'Something went wrong. Please try again.'
  )
}

// Send financial activity to the notification centre.
function notifyDashboard({
  title,
  message,
  page,
  kind,
  severity,
}) {
  window.dispatchEvent(
    new CustomEvent('finverse:data-updated', {
      detail: {
        title,
        message,
        page,
        kind,
        severity,
      },
    })
  )
}

// Convert backend budget alert levels into frontend notification severities.
function notifyBudgetAlerts(alerts) {
  if (!Array.isArray(alerts)) return

  alerts.forEach((alert) => {
    const level = String(
      alert.level || alert.severity || 'warning'
    ).toLowerCase()

    const percentage = Number(alert.percentage || 0)

    let severity = 'warning'

    if (level === 'warning') {
      severity = 'warning'
    } else if (
      level === 'critical' &&
      percentage > 100
    ) {
      severity = 'danger'
    } else if (level === 'critical') {
      severity = 'critical'
    } else if (level === 'danger') {
      severity = 'danger'
    }

    notifyDashboard({
      title: alert.title || 'Budget alert',
      message:
        alert.message ||
        'Your monthly budget has reached a spending threshold.',
      page: alert.page || 'Budgets',
      kind: 'budget_alert',
      severity,
    })
  })
}

function getRecordName(resource, record) {
  if (resource === 'Transactions') {
    return record.title || record.description || record.category || 'Transaction'
  }

  if (resource === 'Budgets') {
    return record.category || record.name || 'Budget'
  }

  return record.name || record.title || 'Savings goal'
}

function getNotificationDetails(resource, record, action) {
  const name = getRecordName(resource, record)

  if (resource === 'Transactions') {
    const type = record.type || record.transaction_type
    const isIncome = type === 'income'
    const actionText = action === 'created'
      ? 'New'
      : action === 'updated'
        ? 'Updated'
        : 'Deleted'

    return {
      title: `${isIncome ? 'Income' : 'Expense'} ${actionText}`,
      message: action === 'deleted'
        ? `${name} was deleted.`
        : `${name} — ${money(record.amount)} ${isIncome ? 'income' : 'expense'} recorded.`,
      page: 'Transactions',
    }
  }

  if (resource === 'Budgets') {
    return {
      title: `Budget ${action}`,
      message: action === 'deleted'
        ? `${name} budget was deleted.`
        : `${name} budget ${action}. Limit: ${money(record.amount ?? record.monthly_limit)}.`,
      page: 'Budgets',
    }
  }

  return {
    title: `Savings goal ${action}`,
    message: action === 'deleted'
      ? `${name} savings goal was deleted.`
      : `${name} — target amount ${money(record.target_amount)}.`,
    page: 'Savings Goals',
  }
}

function FinanceWorkspace({
  resource,
  initialSearch = '',
}) {
  const config = RESOURCE_CONFIG[resource]

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState(initialSearch)
  const [filter, setFilter] = useState('all')

  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(() => emptyForm(resource))

  const [contributionModalOpen, setContributionModalOpen] = useState(false)
  const [contributionGoal, setContributionGoal] = useState(null)
  const [contributionAmount, setContributionAmount] = useState('')
  const [contributionNote, setContributionNote] = useState('')
  const [contributionSaving, setContributionSaving] = useState(false)
  const [contributionError, setContributionError] = useState('')
  const [expandedContributionId, setExpandedContributionId] = useState(null)

  useEffect(() => {
    setSearch(initialSearch)
  }, [initialSearch])

  const loadItems = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const response = await api.get(
        `/api/${config.endpoint}`
      )

      setItems(response.data.items || [])
    } catch (requestError) {
      setError(getError(requestError))
    } finally {
      setLoading(false)
    }
  }, [config.endpoint])

  useEffect(() => {
    loadItems()
  }, [loadItems])

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase()

    return items.filter((item) => {
      const searchable = [
        item.title,
        item.name,
        item.category,
        item.description,
        item.type,
        item.transaction_type,
        item.month,
        item.year,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      const matchesSearch =
        !query || searchable.includes(query)

      const matchesFilter =
        filter === 'all' ||
        (
          resource === 'Transactions' &&
          (item.type || item.transaction_type) === filter
        )

      return matchesSearch && matchesFilter
    })
  }, [items, search, filter, resource])

  const total = useMemo(() => {
    if (resource === 'Transactions') {
      return items.reduce((sum, item) => {
        const amount = Number(item.amount || 0)
        const type = item.type || item.transaction_type

        return sum + (
          type === 'income' ? amount : -amount
        )
      }, 0)
    }

    if (resource === 'Budgets') {
      return items.reduce((sum, item) => {
        const limit = Number(
          item.monthly_limit ?? item.amount ?? 0
        )
        const spent = Number(item.spent ?? 0)
        const remaining = Number(
          item.remaining ?? Math.max(0, limit - spent)
        )

        return sum + remaining
      }, 0)
    }

    return items.reduce(
      (sum, item) => sum + Number(item.current_amount || 0),
      0
    )
  }, [items, resource])

  function openCreate() {
    setEditingId(null)
    setForm(emptyForm(resource))
    setError('')
    setModalOpen(true)
  }

  function openEdit(item) {
    const nextForm = emptyForm(resource)

    config.fields.forEach((field) => {
      nextForm[field.name] = item[field.name] ?? ''
    })

    setEditingId(item.id)
    setForm(nextForm)
    setError('')
    setModalOpen(true)
  }

  function updateField(name, value) {
    setForm((current) => ({
      ...current,
      [name]: value,
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()

    setSaving(true)
    setError('')

    const payload = { ...form }

    for (const field of config.fields) {
      if (
        field.type === 'number' &&
        payload[field.name] !== ''
      ) {
        payload[field.name] = Number(payload[field.name])
      }
    }

    try {
      const action = editingId !== null ? 'updated' : 'created'

      let response

      if (editingId !== null) {
        response = await api.put(
          `/api/${config.endpoint}/${editingId}`,
          payload
        )
      } else {
        response = await api.post(
          `/api/${config.endpoint}`,
          payload
        )
      }

      notifyBudgetAlerts(response.data?.budget_alerts)

      setModalOpen(false)
      setEditingId(null)

      const notification = getNotificationDetails(
        resource,
        payload,
        action
      )

      notifyDashboard(notification)

      await loadItems()
    } catch (requestError) {
      setError(getError(requestError))
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(item) {
    const label = getRecordName(resource, item)

    if (
      !window.confirm(
        `Delete "${label}"? This cannot be undone.`
      )
    ) {
      return
    }

    setError('')

    try {
      const response = await api.delete(
        `/api/${config.endpoint}/${item.id}`
      )

      notifyBudgetAlerts(response.data?.budget_alerts)

      const notification = getNotificationDetails(
        resource,
        item,
        'deleted'
      )

      notifyDashboard(notification)

      await loadItems()
    } catch (requestError) {
      setError(getError(requestError))
    }
  }

  function openContributionModal(item) {
    setContributionGoal(item)
    setContributionAmount('')
    setContributionNote('')
    setContributionError('')
    setContributionModalOpen(true)
  }

  function closeContributionModal() {
    if (contributionSaving) return

    setContributionModalOpen(false)
    setContributionGoal(null)
    setContributionAmount('')
    setContributionNote('')
    setContributionError('')
  }

  async function handleContributionSubmit(event) {
    event.preventDefault()

    if (!contributionGoal) return

    const amount = Number(contributionAmount)

    if (!Number.isFinite(amount) || amount <= 0) {
      setContributionError(
        'Enter a contribution amount greater than zero.'
      )
      return
    }

    const remaining = Number(
      contributionGoal.remaining_amount ??
      Math.max(
        0,
        Number(contributionGoal.target_amount) -
        Number(contributionGoal.current_amount)
      )
    )

    if (amount > remaining) {
      setContributionError(
        `Your contribution cannot exceed the remaining target of ${money(remaining)}.`
      )
      return
    }

    setContributionSaving(true)
    setContributionError('')

    try {
      await api.post(
        `/api/savings-goals/${contributionGoal.id}/contributions`,
        {
          amount,
          note: contributionNote.trim() || null,
        }
      )

      const goalName =
        contributionGoal.name ||
        contributionGoal.title ||
        'Savings goal'

      setContributionModalOpen(false)
      setContributionGoal(null)
      setContributionAmount('')
      setContributionNote('')

      notifyDashboard({
        title: 'Savings contribution added',
        message: `${money(amount)} added to ${goalName}${contributionNote.trim() ? ` — ${contributionNote.trim()}` : ''}.`,
        page: 'Savings Goals',
      })

      await loadItems()
    } catch (requestError) {
      setContributionError(getError(requestError))
    } finally {
      setContributionSaving(false)
    }
  }

  function toggleContributionHistory(goalId) {
    setExpandedContributionId((current) => (
      current === goalId ? null : goalId
    ))
  }

  function renderField(field) {
    const common = {
      id: field.name,
      name: field.name,
      value: form[field.name] ?? '',
      required: Boolean(field.required),
      onChange: (event) => {
        updateField(field.name, event.target.value)
      },
    }

    return (
      <label
        className="finance-form-field"
        key={field.name}
      >
        <span>{field.label}</span>

        {field.type === 'select' ? (
          <select {...common}>
            {field.options.map((option) => (
              <option key={option} value={option}>
                {option.charAt(0).toUpperCase() + option.slice(1)}
              </option>
            ))}
          </select>
        ) : field.type === 'textarea' ? (
          <textarea {...common} rows="3" />
        ) : (
          <input
            {...common}
            type={field.type}
            min={
              field.name === 'month'
                ? '1'
                : field.type === 'number'
                  ? '0'
                  : undefined
            }
            max={
              field.name === 'month'
                ? '12'
                : undefined
            }
            step={
              field.type === 'number' &&
              !['month', 'year'].includes(field.name)
                ? '0.01'
                : '1'
            }
          />
        )}
      </label>
    )
  }

  function renderRecord(item) {
    if (resource === 'Transactions') {
      const type = item.type || item.transaction_type
      const isIncome = type === 'income'

      return (
        <div className="finance-record" key={item.id}>
          <div
            className={`finance-record-icon ${
              isIncome ? 'income' : 'expense'
            }`}
          >
            {isIncome
              ? <ArrowDownRight size={20} />
              : <ArrowUpRight size={20} />}
          </div>

          <div className="finance-record-main">
            <strong>
              {item.title ||
                item.description ||
                item.category ||
                'Transaction'}
            </strong>

            <span>
              {item.category || 'Uncategorized'} ·{' '}
              {item.date || item.transaction_date || 'Date unavailable'}
            </span>
          </div>

          <strong
            className={`finance-record-amount ${
              isIncome ? 'income' : 'expense'
            }`}
          >
            {isIncome ? '+' : '-'}{money(item.amount)}
          </strong>

          <RecordActions
            onEdit={() => openEdit(item)}
            onDelete={() => handleDelete(item)}
          />
        </div>
      )
    }

    if (resource === 'Budgets') {
      const limit = Number(
        item.monthly_limit ?? item.amount ?? 0
      )

      const spent = Number(item.spent ?? 0)

      const remaining = Number(
        item.remaining ?? Math.max(0, limit - spent)
      )

      const progress = limit > 0
        ? Math.min(100, (spent / limit) * 100)
        : 0

      const isOverBudget = spent > limit

      return (
        <div
          className="finance-record finance-record-card"
          key={item.id}
        >
          <div className="finance-record-icon budget">
            <Wallet size={20} />
          </div>

          <div className="finance-record-main">
            <strong>
              {item.category || item.name || 'Budget'}
            </strong>

            <span>
              {item.month}/{item.year} · Monthly budget
            </span>

            <div className="finance-progress">
              <span
                style={{
                  width: `${progress}%`,
                  background: isOverBudget ? '#ef4444' : undefined,
                }}
              />
            </div>

            <small>
              {money(spent)} spent of {money(limit)}
              {' · '}
              {progress.toFixed(1)}% used
            </small>

            <small>
              Original budget: {money(limit)}
            </small>
          </div>

          <div className="finance-record-amount">
            <strong>{money(remaining)}</strong>
            <small>Available</small>
          </div>

          <RecordActions
            onEdit={() => openEdit(item)}
            onDelete={() => handleDelete(item)}
          />
        </div>
      )
    }

    const target = Number(item.target_amount || 0)
    const saved = Number(item.current_amount || 0)

    const remaining = Number(
      item.remaining_amount ?? Math.max(0, target - saved)
    )

    const progress = Number(
      item.progress_percentage ??
      (target > 0 ? (saved / target) * 100 : 0)
    )

    const isCompleted = item.is_completed ?? saved >= target
    const contributions = item.contributions || []
    const historyOpen = expandedContributionId === item.id

    return (
      <div
        className="finance-record finance-record-card"
        key={item.id}
        style={{
          alignItems: 'flex-start',
          flexWrap: 'wrap',
        }}
      >
        <div className="finance-record-icon goal">
          <Target size={20} />
        </div>

        <div
          className="finance-record-main"
          style={{ minWidth: 0, flex: '1 1 220px' }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            <strong>{item.name || item.title || 'Savings goal'}</strong>

            {isCompleted && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  color: '#16a34a',
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                <CheckCircle2 size={14} />
                Completed
              </span>
            )}
          </div>

          <span>
            {item.deadline
              ? `Target date: ${item.deadline}`
              : 'No target date set'}
          </span>

          <div className="finance-progress">
            <span
              style={{
                width: `${Math.min(100, Math.max(0, progress))}%`,
                background: isCompleted ? '#16a34a' : undefined,
              }}
            />
          </div>

          <small>
            {progress.toFixed(2)}% completed ·{' '}
            {money(saved)} of {money(target)}
          </small>

          <small>
            {isCompleted
              ? 'You have reached your savings target!'
              : `${money(remaining)} left to reach your goal`}
          </small>

          <div
            style={{
              display: 'flex',
              gap: 8,
              flexWrap: 'wrap',
              marginTop: 12,
            }}
          >
            {!isCompleted && (
              <button
                type="button"
                className="finance-primary-button"
                style={{
                  padding: '8px 12px',
                  fontSize: 13,
                }}
                onClick={() => openContributionModal(item)}
              >
                <Plus size={15} />
                Add Contribution
              </button>
            )}

            <button
              type="button"
              className="finance-secondary-button"
              style={{
                padding: '8px 12px',
                fontSize: 13,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
              onClick={() => toggleContributionHistory(item.id)}
            >
              <History size={15} />
              {historyOpen ? 'Hide History' : `History (${contributions.length})`}
            </button>
          </div>

          {historyOpen && (
            <div
              style={{
                marginTop: 14,
                padding: 14,
                borderRadius: 12,
                background: 'rgba(128, 128, 128, 0.08)',
                width: '100%',
              }}
            >
              <strong
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                  marginBottom: 12,
                  fontSize: 13,
                }}
              >
                <History size={16} />
                Contribution history
              </strong>

              {contributions.length === 0 ? (
                <p style={{ fontSize: 13, opacity: 0.7, margin: 0 }}>
                  No contributions recorded yet. Add your first deposit!
                </p>
              ) : (
                <div style={{ display: 'grid', gap: 10 }}>
                  {contributions.map((contribution) => (
                    <div
                      key={contribution.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        flexWrap: 'wrap',
                        paddingBottom: 9,
                        borderBottom: '1px solid rgba(128,128,128,0.15)',
                      }}
                    >
                      <div>
                        <strong
                          style={{
                            display: 'block',
                            fontSize: 13,
                          }}
                        >
                          {contribution.note || 'Savings deposit'}
                        </strong>

                        <small style={{ opacity: 0.7 }}>
                          {contribution.contributed_at
                            ? new Date(
                                contribution.contributed_at
                              ).toLocaleString('en-KE')
                            : 'Date unavailable'}
                        </small>
                      </div>

                      <strong
                        style={{
                          color: '#16a34a',
                          fontSize: 13,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        +{money(contribution.amount)}
                      </strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div
          className="finance-record-amount"
          style={{ minWidth: 110 }}
        >
          <strong>{money(target)}</strong>
          <small>Target amount</small>
          <div style={{ marginTop: 8 }}>
            <small style={{ color: isCompleted ? '#16a34a' : undefined }}>
              {isCompleted ? 'Goal reached' : 'Remaining'}
            </small>
            <strong style={{ display: 'block', fontSize: 13 }}>
              {money(remaining)}
            </strong>
          </div>
        </div>

        <RecordActions
          onEdit={() => openEdit(item)}
          onDelete={() => handleDelete(item)}
        />
      </div>
    )
  }

  const Icon = config.icon

  return (
    <section className="finance-workspace">
      <div className="finance-page-heading">
        <div>
          <div className="finance-eyebrow">
            <span className="live-dot" />
            FINVERSE FINANCIAL SYSTEM
          </div>

          <h1>{resource}</h1>
          <p>{config.description}</p>
        </div>

        <button
          className="finance-primary-button"
          onClick={openCreate}
        >
          <Plus size={18} />
          Add {
            resource === 'Transactions'
              ? 'transaction'
              : resource === 'Budgets'
                ? 'budget'
                : 'goal'
          }
        </button>
      </div>

      <div className="finance-overview-grid">
        <div className="finance-overview-card">
          <div className="finance-overview-icon">
            <Icon size={20} />
          </div>

          <span>
            {resource === 'Transactions'
              ? 'Net transaction total'
              : resource === 'Budgets'
                ? 'Total remaining budget'
                : 'Total saved'}
          </span>

          <strong>{money(total)}</strong>
        </div>

        <div className="finance-overview-card">
          <div className="finance-overview-icon">
            <CircleDollarSign size={20} />
          </div>

          <span>Total records</span>
          <strong>{items.length}</strong>
        </div>

        <div className="finance-overview-card">
          <div className="finance-overview-icon">
            <CalendarDays size={20} />
          </div>

          <span>Last updated</span>

          <strong className="finance-date-value">
            {new Date().toLocaleDateString('en-KE')}
          </strong>
        </div>
      </div>

      <div className="finance-list-panel">
        <div className="finance-list-heading">
          <div>
            <span className="finance-section-label">
              YOUR FINANCIAL DATA
            </span>

            <h2>All {resource.toLowerCase()}</h2>
          </div>

          <button
            className="finance-refresh-button"
            onClick={loadItems}
            title="Refresh records"
            disabled={loading}
          >
            <RefreshCw
              size={17}
              className={loading ? 'finance-spinner' : ''}
            />
          </button>
        </div>

        <div className="finance-toolbar">
          <div className="finance-search">
            <Search size={17} />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={`Search ${resource.toLowerCase()}...`}
            />
          </div>

          {resource === 'Transactions' && (
            <select
              className="finance-filter"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            >
              <option value="all">All transactions</option>
              <option value="income">Income</option>
              <option value="expense">Expenses</option>
            </select>
          )}
        </div>

        {error && !modalOpen && !contributionModalOpen && (
          <div className="finance-error">
            {error}
            <button onClick={loadItems}>Try again</button>
          </div>
        )}

        {loading ? (
          <div className="finance-empty">
            <RefreshCw
              className="finance-spinner"
              size={24}
            />
            <p>Loading your financial records...</p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="finance-empty">
            <div className="finance-empty-icon">
              <Icon size={28} />
            </div>

            <h3>
              {search
                ? 'No matching records'
                : `No ${resource.toLowerCase()} yet`}
            </h3>

            <p>
              {search
                ? 'Try a different search term.'
                : 'Add your first record to start managing your finances.'}
            </p>

            {!search && (
              <button
                className="finance-primary-button"
                onClick={openCreate}
              >
                <Plus size={17} />
                Create your first record
              </button>
            )}
          </div>
        ) : (
          <div className="finance-record-list">
            {filteredItems.map(renderRecord)}
          </div>
        )}
      </div>

      {modalOpen && (
        <div
          className="finance-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setModalOpen(false)
            }
          }}
        >
          <div className="finance-modal">
            <div className="finance-modal-heading">
              <div>
                <span className="finance-section-label">
                  {editingId ? 'UPDATE RECORD' : 'NEW RECORD'}
                </span>

                <h2>
                  {editingId ? 'Edit' : 'Add'}{' '}
                  {resource === 'Transactions'
                    ? 'Transaction'
                    : resource === 'Budgets'
                      ? 'Budget'
                      : 'Savings Goal'}
                </h2>
              </div>

              <button
                className="finance-close-button"
                onClick={() => setModalOpen(false)}
                aria-label="Close"
                disabled={saving}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="finance-form-grid">
                {config.fields.map(renderField)}
              </div>

              {error && (
                <div className="finance-error">
                  {error}
                </div>
              )}

              <div className="finance-form-actions">
                <button
                  type="button"
                  className="finance-secondary-button"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="finance-primary-button"
                  disabled={saving}
                >
                  {saving
                    ? 'Saving...'
                    : editingId
                      ? 'Save changes'
                      : 'Create record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {contributionModalOpen && contributionGoal && (
        <div
          className="finance-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeContributionModal()
            }
          }}
        >
          <div className="finance-modal">
            <div className="finance-modal-heading">
              <div>
                <span className="finance-section-label">
                  GROW YOUR SAVINGS
                </span>

                <h2>Add Contribution</h2>
              </div>

              <button
                className="finance-close-button"
                onClick={closeContributionModal}
                aria-label="Close"
                disabled={contributionSaving}
              >
                <X size={20} />
              </button>
            </div>

            <div
              style={{
                padding: 16,
                borderRadius: 12,
                background: 'rgba(128,128,128,0.08)',
                marginBottom: 20,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 9,
                  marginBottom: 12,
                }}
              >
                <div className="finance-overview-icon">
                  <Target size={19} />
                </div>

                <strong>
                  {contributionGoal.name || contributionGoal.title}
                </strong>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 12,
                }}
              >
                <div>
                  <small style={{ display: 'block', opacity: 0.7 }}>
                    Already saved
                  </small>
                  <strong>
                    {money(contributionGoal.current_amount)}
                  </strong>
                </div>

                <div>
                  <small style={{ display: 'block', opacity: 0.7 }}>
                    Still needed
                  </small>
                  <strong>
                    {money(
                      contributionGoal.remaining_amount ??
                      (
                        Number(contributionGoal.target_amount) -
                        Number(contributionGoal.current_amount)
                      )
                    )}
                  </strong>
                </div>
              </div>
            </div>

            <form onSubmit={handleContributionSubmit}>
              <label className="finance-form-field">
                <span>Contribution amount (KSh)</span>

                <input
                  type="number"
                  min="0.01"
                  max={contributionGoal.remaining_amount}
                  step="0.01"
                  value={contributionAmount}
                  onChange={(event) => {
                    setContributionAmount(event.target.value)
                  }}
                  placeholder="Enter amount to deposit"
                  required
                  autoFocus
                />
              </label>

              <label
                className="finance-form-field"
                style={{ marginTop: 16 }}
              >
                <span>Note (optional)</span>

                <textarea
                  rows="3"
                  maxLength="255"
                  value={contributionNote}
                  onChange={(event) => {
                    setContributionNote(event.target.value)
                  }}
                  placeholder="e.g. Monthly savings deposit"
                />
              </label>

              {contributionError && (
                <div className="finance-error" style={{ marginTop: 14 }}>
                  {contributionError}
                </div>
              )}

              <div className="finance-form-actions">
                <button
                  type="button"
                  className="finance-secondary-button"
                  onClick={closeContributionModal}
                  disabled={contributionSaving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="finance-primary-button"
                  disabled={contributionSaving}
                >
                  <Plus size={17} />
                  {contributionSaving
                    ? 'Adding contribution...'
                    : 'Add Money'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  )
}

function RecordActions({ onEdit, onDelete }) {
  return (
    <div className="finance-record-actions">
      <button
        onClick={onEdit}
        title="Edit record"
        aria-label="Edit record"
      >
        <Pencil size={15} />
      </button>

      <button
        onClick={onDelete}
        title="Delete record"
        aria-label="Delete record"
      >
        <Trash2 size={15} />
      </button>
    </div>
  )
}

export default FinanceWorkspace
