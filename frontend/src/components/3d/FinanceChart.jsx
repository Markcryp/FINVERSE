
import { useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Text } from '@react-three/drei'
import {
  RotateCcw,
  TrendingUp,
  TrendingDown,
  Wallet,
  Activity,
  PieChart,
  ArrowUpRight,
  ArrowDownRight,
  Lightbulb,
  Target,
} from 'lucide-react'

const currency = new Intl.NumberFormat('en-KE', {
  style: 'currency',
  currency: 'KES',
  maximumFractionDigits: 0,
})

function formatMoney(amount) {
  return currency.format(Number(amount) || 0)
}

function formatPercentage(value) {
  return `${(Number(value) || 0).toFixed(1)}%`
}

function getTransactionDate(transaction) {
  const value =
    transaction.date ||
    transaction.transaction_date ||
    transaction.created_at

  if (!value) return null

  const dateOnly = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/)

  const date = dateOnly
    ? new Date(
        Number(dateOnly[1]),
        Number(dateOnly[2]) - 1,
        Number(dateOnly[3])
      )
    : new Date(value)

  return Number.isNaN(date.getTime()) ? null : date
}

function getTransactionType(transaction) {
  return String(
    transaction.type ||
    transaction.transaction_type ||
    'expense'
  ).toLowerCase()
}

function buildMonthlyData(transactions) {
  const now = new Date()
  const months = []

  for (let i = 5; i >= 0; i--) {
    const date = new Date(
      now.getFullYear(),
      now.getMonth() - i,
      1
    )

    months.push({
      key: `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, '0')}`,
      month: date.toLocaleDateString('en-KE', {
        month: 'short',
      }).toUpperCase(),
      year: date.getFullYear(),
      income: 0,
      expenses: 0,
      categories: {},
      transactionCount: 0,
    })
  }

  const monthLookup = new Map(
    months.map((month) => [month.key, month])
  )

  transactions.forEach((transaction) => {
    const date = getTransactionDate(transaction)

    if (!date) return

    const key = `${date.getFullYear()}-${String(
      date.getMonth() + 1
    ).padStart(2, '0')}`

    const month = monthLookup.get(key)

    if (!month) return

    const amount = Math.abs(Number(transaction.amount) || 0)
    const type = getTransactionType(transaction)

    month.transactionCount += 1

    if (type === 'income') {
      month.income += amount
    } else {
      month.expenses += amount

      const category =
        String(transaction.category || '').trim() ||
        'Uncategorized'

      month.categories[category] =
        (month.categories[category] || 0) + amount
    }
  })

  return months
}

function Bar({
  position,
  height,
  color,
  delay,
  active,
  onHover,
  onClick,
}) {
  const barRef = useRef(null)

  useFrame(({ clock }) => {
    if (!barRef.current) return

    const progress = Math.min(
      1,
      Math.max(
        0,
        (clock.getElapsedTime() - delay) * 1.5
      )
    )

    const eased = 1 - Math.pow(1 - progress, 3)
    const hoverScale = active ? 1.07 : 1

    barRef.current.scale.y = Math.max(
      0.001,
      eased * hoverScale
    )

    barRef.current.position.y =
      position[1] +
      (height * eased * hoverScale) / 2
  })

  return (
    <mesh
      ref={barRef}
      position={position}
      onPointerOver={(event) => {
        event.stopPropagation()
        onHover(true)
      }}
      onPointerOut={() => onHover(false)}
      onClick={(event) => {
        event.stopPropagation()
        onClick()
      }}
    >
      <boxGeometry args={[0.14, height, 0.14]} />

      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={active ? 2.5 : 1.1}
        metalness={0.6}
        roughness={0.2}
      />
    </mesh>
  )
}

function ChartGroup({
  chartData,
  selectedMonth,
  selectedType,
  onSelect,
  hoveredBar,
  setHoveredBar,
}) {
  const maximumValue = Math.max(
    1,
    ...chartData.flatMap((item) => [
      item.income,
      item.expenses,
    ])
  )

  return (
    <group>
      {chartData.map((item, index) => {
        const x =
          (index - (chartData.length - 1) / 2) * 0.65

        const incomeHeight = Math.max(
          0.015,
          (item.income / maximumValue) * 2.2
        )

        const expenseHeight = Math.max(
          0.015,
          (item.expenses / maximumValue) * 2.2
        )

        return (
          <group key={item.key}>
            <Bar
              position={[x - 0.09, -0.65, 0]}
              height={incomeHeight}
              color="#20eaff"
              delay={index * 0.12}
              active={
                hoveredBar === `${item.key}-income` ||
                (
                  selectedMonth === item.key &&
                  selectedType === 'income'
                )
              }
              onHover={(value) =>
                setHoveredBar(
                  value ? `${item.key}-income` : null
                )
              }
              onClick={() =>
                onSelect(item.key, 'income')
              }
            />

            <Bar
              position={[x + 0.09, -0.65, 0]}
              height={expenseHeight}
              color="#9475ff"
              delay={index * 0.12 + 0.2}
              active={
                hoveredBar === `${item.key}-expenses` ||
                (
                  selectedMonth === item.key &&
                  selectedType === 'expenses'
                )
              }
              onHover={(value) =>
                setHoveredBar(
                  value ? `${item.key}-expenses` : null
                )
              }
              onClick={() =>
                onSelect(item.key, 'expenses')
              }
            />

            <Text
              position={[x, -0.83, 0]}
              fontSize={0.105}
              color={
                selectedMonth === item.key
                  ? '#ffffff'
                  : '#a6b6cb'
              }
              anchorX="center"
            >
              {item.month}
            </Text>
          </group>
        )
      })}

      <mesh
        position={[0, -0.67, -0.15]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[4.5, 1.3]} />

        <meshBasicMaterial
          color="#12314a"
          transparent
          opacity={0.3}
        />
      </mesh>
    </group>
  )
}

function ChartScene({
  chartData,
  selectedMonth,
  selectedType,
  onSelect,
  hoveredBar,
  setHoveredBar,
}) {
  return (
    <>
      <color attach="background" args={['#081020']} />

      <ambientLight intensity={1.2} />

      <pointLight
        position={[0, 3, 4]}
        intensity={30}
        color="#20eaff"
      />

      <pointLight
        position={[-3, 1, -2]}
        intensity={15}
        color="#9475ff"
      />

      <ChartGroup
        chartData={chartData}
        selectedMonth={selectedMonth}
        selectedType={selectedType}
        onSelect={onSelect}
        hoveredBar={hoveredBar}
        setHoveredBar={setHoveredBar}
      />

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        minPolarAngle={Math.PI / 3}
        maxPolarAngle={Math.PI / 1.7}
        rotateSpeed={0.4}
      />
    </>
  )
}

function AnalyticsCard({
  icon: Icon,
  label,
  value,
  description,
  color,
}) {
  return (
    <div
      style={{
        minWidth: 0,
        padding: '17px',
        border: '1px solid rgba(148,163,184,0.13)',
        borderRadius: '13px',
        background: 'linear-gradient(145deg, rgba(16,28,50,0.85), rgba(8,15,29,0.95))',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          marginBottom: '13px',
        }}
      >
        <span
          style={{
            color: '#91a4bd',
            fontSize: '10px',
          }}
        >
          {label}
        </span>

        <div
          style={{
            display: 'grid',
            width: '31px',
            height: '31px',
            placeItems: 'center',
            borderRadius: '9px',
            color,
            background: `${color}18`,
          }}
        >
          <Icon size={16} />
        </div>
      </div>

      <strong
        style={{
          display: 'block',
          color: '#f8fafc',
          fontSize: 'clamp(16px, 2vw, 21px)',
          overflowWrap: 'anywhere',
        }}
      >
        {value}
      </strong>

      <p
        style={{
          marginTop: '7px',
          color: '#718198',
          fontSize: '10px',
          lineHeight: 1.5,
        }}
      >
        {description}
      </p>
    </div>
  )
}

function CategoryBreakdown({ categories, totalExpenses }) {
  const entries = Object.entries(categories)
    .sort((a, b) => b[1] - a[1])

  const visibleEntries = entries.slice(0, 5)

  if (entries.length === 0) {
    return (
      <div
        style={{
          padding: '24px 10px',
          textAlign: 'center',
          color: '#8491a8',
          fontSize: '11px',
        }}
      >
        No expenses recorded for this month.
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '17px' }}>
      {visibleEntries.map(([category, amount], index) => {
        const percentage =
          totalExpenses > 0
            ? (amount / totalExpenses) * 100
            : 0

        return (
          <div key={category}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                marginBottom: '8px',
              }}
            >
              <span
                style={{
                  minWidth: 0,
                  overflow: 'hidden',
                  color: '#dbe5f2',
                  fontSize: '11px',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {category}
              </span>

              <strong
                style={{
                  flexShrink: 0,
                  color: '#f8fafc',
                  fontSize: '11px',
                }}
              >
                {formatMoney(amount)}
              </strong>
            </div>

            <div
              style={{
                height: '7px',
                overflow: 'hidden',
                borderRadius: '20px',
                background: 'rgba(148,163,184,0.12)',
              }}
            >
              <div
                style={{
                  width: `${Math.min(100, percentage)}%`,
                  height: '100%',
                  borderRadius: '20px',
                  background: index === 0
                    ? 'linear-gradient(90deg, #20eaff, #52aaff)'
                    : index === 1
                      ? 'linear-gradient(90deg, #9475ff, #b49aff)'
                      : 'linear-gradient(90deg, #537baf, #20b8d5)',
                  transition: 'width 0.4s ease',
                }}
              />
            </div>

            <div
              style={{
                marginTop: '5px',
                color: '#718198',
                fontSize: '9px',
                textAlign: 'right',
              }}
            >
              {formatPercentage(percentage)}
            </div>
          </div>
        )
      })}

      {entries.length > 5 && (
        <p
          style={{
            color: '#8491a8',
            fontSize: '10px',
          }}
        >
          Showing the top 5 of {entries.length} spending categories.
        </p>
      )}
    </div>
  )
}

function FinancialInsights({
  income,
  expenses,
  netCashFlow,
  surplusRate,
  categories,
  transactionCount,
}) {
  const categoryEntries = Object.entries(categories)
    .sort((a, b) => b[1] - a[1])

  let insight = ''
  let insightColor = '#20eaff'
  let insightIcon = Lightbulb

  if (transactionCount === 0) {
    insight = 'Start recording transactions to unlock personalized financial insights.'
  } else if (income === 0 && expenses > 0) {
    insight = 'You have recorded expenses but no income this month. Add your income to get a clearer picture of your cash flow.'
    insightColor = '#ffb86b'
    insightIcon = Activity
  } else if (expenses > income && income > 0) {
    insight = 'Your expenses are higher than your income this month. Review your spending categories and look for areas to reduce costs.'
    insightColor = '#ff8ba6'
    insightIcon = TrendingDown
  } else if (netCashFlow > 0) {
    insight = `Your income exceeds your expenses by ${formatMoney(netCashFlow)} this month. This is a positive cash-flow surplus, before considering other financial commitments.`
    insightColor = '#35e6a0'
    insightIcon = TrendingUp
  } else if (income > 0 && expenses === 0) {
    insight = 'You have recorded income without any expenses this month. Keep recording transactions for a more complete picture.'
    insightColor = '#20eaff'
    insightIcon = Target
  } else {
    insight = 'Your income and expenses are currently balanced. Monitor your spending to maintain positive cash flow.'
    insightColor = '#20eaff'
    insightIcon = Activity
  }

  const topCategory = categoryEntries[0]

  const InsightIcon = insightIcon

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: '12px',
          padding: '16px',
          border: `1px solid ${insightColor}30`,
          borderRadius: '12px',
          background: `${insightColor}09`,
        }}
      >
        <div
          style={{
            display: 'grid',
            width: '34px',
            height: '34px',
            flexShrink: 0,
            placeItems: 'center',
            borderRadius: '10px',
            color: insightColor,
            background: `${insightColor}18`,
          }}
        >
          <InsightIcon size={17} />
        </div>

        <div>
          <strong
            style={{
              display: 'block',
              marginBottom: '6px',
              color: '#f8fafc',
              fontSize: '11px',
            }}
          >
            Cash flow insight
          </strong>

          <p
            style={{
              color: '#a6b6cb',
              fontSize: '10px',
              lineHeight: 1.7,
            }}
          >
            {insight}
          </p>
        </div>
      </div>

      {topCategory && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '11px',
            padding: '13px',
            border: '1px solid rgba(148,163,184,0.1)',
            borderRadius: '10px',
            background: 'rgba(255,255,255,0.02)',
          }}
        >
          <PieChart size={17} color="#ad91ff" />

          <div style={{ flex: 1, minWidth: 0 }}>
            <span
              style={{
                display: 'block',
                marginBottom: '4px',
                color: '#8491a8',
                fontSize: '9px',
              }}
            >
              HIGHEST SPENDING CATEGORY
            </span>

            <strong
              style={{
                color: '#f8fafc',
                fontSize: '11px',
              }}
            >
              {topCategory[0]}
            </strong>
          </div>

          <strong
            style={{
              color: '#ad91ff',
              fontSize: '11px',
            }}
          >
            {formatMoney(topCategory[1])}
          </strong>
        </div>
      )}

      {income > 0 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            padding: '13px',
            border: '1px solid rgba(148,163,184,0.1)',
            borderRadius: '10px',
            background: 'rgba(255,255,255,0.02)',
          }}
        >
          <div>
            <span
              style={{
                display: 'block',
                marginBottom: '4px',
                color: '#8491a8',
                fontSize: '9px',
              }}
            >
              POTENTIAL SURPLUS RATE
            </span>

            <strong
              style={{
                color: '#35e6a0',
                fontSize: '16px',
              }}
            >
              {formatPercentage(surplusRate)}
            </strong>
          </div>

          <span
            style={{
              maxWidth: '145px',
              color: '#718198',
              fontSize: '9px',
              lineHeight: 1.5,
              textAlign: 'right',
            }}
          >
            Based on monthly income minus expenses. Not actual savings.
          </span>
        </div>
      )}
    </div>
  )
}

export default function FinanceChart({
  transactions = [],
}) {
  const [selectedMonth, setSelectedMonth] = useState('')
  const [selectedType, setSelectedType] = useState('income')
  const [hoveredBar, setHoveredBar] = useState(null)
  const [cameraKey, setCameraKey] = useState(0)

  const chartData = useMemo(
    () => buildMonthlyData(transactions),
    [transactions]
  )

  const selectedData =
    chartData.find((item) => item.key === selectedMonth) ||
    chartData[chartData.length - 1]

  const activeMonth = selectedData?.key || ''

  const selectedValue =
    selectedType === 'income'
      ? selectedData?.income || 0
      : selectedData?.expenses || 0

  const monthlyIncome = selectedData?.income || 0
  const monthlyExpenses = selectedData?.expenses || 0

  const netCashFlow = monthlyIncome - monthlyExpenses

  const surplusRate = monthlyIncome > 0
    ? (netCashFlow / monthlyIncome) * 100
    : 0

  const hasTransactions = transactions.length > 0

  const handleSelect = (month, type) => {
    setSelectedMonth(month)
    setSelectedType(type)
  }

  return (
    <div
      style={{
        width: '100%',
        padding: '0 16px 24px',
        boxSizing: 'border-box',
      }}
    >
      {/* Monthly performance heading */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          flexWrap: 'wrap',
          padding: '18px 8px 8px',
        }}
      >
        <div>
          <div
            style={{
              color: '#91a4bd',
              fontSize: '11px',
              letterSpacing: '1.5px',
              marginBottom: '8px',
            }}
          >
            {selectedData?.month} {selectedData?.year} FINANCIAL PERFORMANCE
          </div>

          <div
            style={{
              color: '#ffffff',
              fontSize: '24px',
              fontWeight: 700,
            }}
          >
            {formatMoney(selectedValue)}
          </div>

          <div
            style={{
              color: selectedType === 'income'
                ? '#20eaff'
                : '#ad94ff',
              fontSize: '12px',
              marginTop: '5px',
            }}
          >
            {selectedType === 'income'
              ? 'Monthly income'
              : 'Monthly expenses'}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            gap: '14px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ color: '#20eaff', fontSize: '12px' }}>
            <TrendingUp
              size={15}
              style={{ verticalAlign: 'middle' }}
            />{' '}
            {formatMoney(monthlyIncome)}
          </div>

          <div style={{ color: '#ad94ff', fontSize: '12px' }}>
            <TrendingDown
              size={15}
              style={{ verticalAlign: 'middle' }}
            />{' '}
            {formatMoney(monthlyExpenses)}
          </div>
        </div>
      </div>

      {!hasTransactions && (
        <div
          style={{
            padding: '10px',
            color: '#91a4bd',
            fontSize: '12px',
            textAlign: 'center',
          }}
        >
          No transactions recorded yet. Your analytics will update when you add transactions.
        </div>
      )}

      {/* 3D chart */}
      <div
        style={{
          width: '100%',
          height: '340px',
          position: 'relative',
          touchAction: 'pan-y',
        }}
      >
        <Canvas
          key={cameraKey}
          camera={{
            position: [0, 0.5, 6],
            fov: 45,
          }}
          dpr={[1, 1.5]}
          gl={{
            antialias: true,
            alpha: false,
            powerPreference: 'high-performance',
          }}
        >
          <ChartScene
            chartData={chartData}
            selectedMonth={activeMonth}
            selectedType={selectedType}
            onSelect={handleSelect}
            hoveredBar={hoveredBar}
            setHoveredBar={setHoveredBar}
          />
        </Canvas>
      </div>

      {/* Month selector */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          gap: '8px',
          flexWrap: 'wrap',
          marginTop: '4px',
        }}
      >
        {chartData.map((item) => (
          <button
            key={item.key}
            onClick={() => setSelectedMonth(item.key)}
            style={{
              border: activeMonth === item.key
                ? '1px solid #20eaff'
                : '1px solid rgba(255,255,255,0.1)',
              background: activeMonth === item.key
                ? 'rgba(32,234,255,0.12)'
                : 'rgba(255,255,255,0.03)',
              color: activeMonth === item.key
                ? '#20eaff'
                : '#91a4bd',
              padding: '8px 13px',
              borderRadius: '8px',
              fontSize: '11px',
              cursor: 'pointer',
            }}
          >
            {item.month}
          </button>
        ))}
      </div>

      {/* Chart controls */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
          flexWrap: 'wrap',
          marginTop: '18px',
        }}
      >
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => setSelectedType('income')}
            style={{
              padding: '9px 13px',
              borderRadius: '8px',
              border: '1px solid #20eaff',
              background: selectedType === 'income'
                ? 'rgba(32,234,255,0.14)'
                : 'transparent',
              color: '#20eaff',
              cursor: 'pointer',
              fontSize: '12px',
            }}
          >
            Income
          </button>

          <button
            onClick={() => setSelectedType('expenses')}
            style={{
              padding: '9px 13px',
              borderRadius: '8px',
              border: '1px solid #9475ff',
              background: selectedType === 'expenses'
                ? 'rgba(148,117,255,0.14)'
                : 'transparent',
              color: '#ad94ff',
              cursor: 'pointer',
              fontSize: '12px',
            }}
          >
            Expenses
          </button>
        </div>

        <button
          onClick={() => setCameraKey((current) => current + 1)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '7px',
            padding: '9px 13px',
            borderRadius: '8px',
            border: '1px solid rgba(255,255,255,0.12)',
            background: 'rgba(255,255,255,0.04)',
            color: '#a6b6cb',
            cursor: 'pointer',
            fontSize: '12px',
          }}
        >
          <RotateCcw size={14} />
          Reset view
        </button>
      </div>

      {/* Monthly financial overview */}
      <div
        style={{
          marginTop: '30px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
            marginBottom: '15px',
          }}
        >
          <div>
            <div
              style={{
                color: '#38e8f5',
                fontSize: '9px',
                fontWeight: 800,
                letterSpacing: '1.7px',
              }}
            >
              FINANCIAL OVERVIEW
            </div>

            <h3
              style={{
                marginTop: '7px',
                color: '#f8fafc',
                fontSize: '17px',
              }}
            >
              Monthly cash flow
            </h3>
          </div>

          <span
            style={{
              color: '#8491a8',
              fontSize: '10px',
            }}
          >
            {selectedData?.month} {selectedData?.year}
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))',
            gap: '12px',
          }}
        >
          <AnalyticsCard
            icon={TrendingUp}
            label="TOTAL INCOME"
            value={formatMoney(monthlyIncome)}
            description="Income recorded this month"
            color="#20eaff"
          />

          <AnalyticsCard
            icon={TrendingDown}
            label="TOTAL EXPENSES"
            value={formatMoney(monthlyExpenses)}
            description="Expenses recorded this month"
            color="#ad91ff"
          />

          <AnalyticsCard
            icon={Wallet}
            label="NET CASH FLOW"
            value={formatMoney(netCashFlow)}
            description={netCashFlow >= 0
              ? 'Income remaining after recorded expenses'
              : 'Expenses exceed recorded income'}
            color={netCashFlow >= 0 ? '#35e6a0' : '#ff8ba6'}
          />
        </div>
      </div>

      {/* Category breakdown and insights */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
          gap: '14px',
          marginTop: '16px',
        }}
      >
        <div
          style={{
            minWidth: 0,
            padding: '20px',
            border: '1px solid rgba(148,163,184,0.13)',
            borderRadius: '14px',
            background: 'linear-gradient(145deg, rgba(13,23,42,0.95), rgba(8,14,27,0.98))',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '9px',
              marginBottom: '20px',
            }}
          >
            <PieChart size={16} color="#ad91ff" />

            <div>
              <h3
                style={{
                  color: '#f8fafc',
                  fontSize: '13px',
                }}
              >
                Spending breakdown
              </h3>

              <p
                style={{
                  marginTop: '4px',
                  color: '#718198',
                  fontSize: '9px',
                }}
              >
                Expenses by category
              </p>
            </div>
          </div>

          <CategoryBreakdown
            categories={selectedData?.categories || {}}
            totalExpenses={monthlyExpenses}
          />

          {monthlyExpenses > 0 && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: '10px',
                marginTop: '18px',
                paddingTop: '14px',
                borderTop: '1px solid rgba(148,163,184,0.1)',
              }}
            >
              <span
                style={{
                  color: '#8491a8',
                  fontSize: '10px',
                }}
              >
                Total spending
              </span>

              <strong
                style={{
                  color: '#f8fafc',
                  fontSize: '12px',
                }}
              >
                {formatMoney(monthlyExpenses)}
              </strong>
            </div>
          )}
        </div>

        <div
          style={{
            minWidth: 0,
            padding: '20px',
            border: '1px solid rgba(148,163,184,0.13)',
            borderRadius: '14px',
            background: 'linear-gradient(145deg, rgba(13,23,42,0.95), rgba(8,14,27,0.98))',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '9px',
              marginBottom: '20px',
            }}
          >
            <Activity size={16} color="#20eaff" />

            <div>
              <h3
                style={{
                  color: '#f8fafc',
                  fontSize: '13px',
                }}
              >
                Financial insights
              </h3>

              <p
                style={{
                  marginTop: '4px',
                  color: '#718198',
                  fontSize: '9px',
                }}
              >
                Observations from your transactions
              </p>
            </div>
          </div>

          <FinancialInsights
            income={monthlyIncome}
            expenses={monthlyExpenses}
            netCashFlow={netCashFlow}
            surplusRate={surplusRate}
            categories={selectedData?.categories || {}}
            transactionCount={selectedData?.transactionCount || 0}
          />
        </div>
      </div>
    </div>
  )
}
