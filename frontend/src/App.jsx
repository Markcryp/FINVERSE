
import { useEffect, useState } from 'react'

import {
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  Target,
  Settings,
  Bell,
  Search,
  Menu,
  X,
  LogOut,
  ArrowRight,
  CheckCheck,
  Trash2,
  Activity,
  Clock,
  AlertTriangle,
  AlertCircle,
  ShieldAlert,
} from 'lucide-react'

import Home from './pages/Home'
import Dashboard from './pages/Dashboard'
import FinanceWorkspace from './pages/FinanceWorkspace'
import Login from './pages/Login'
import Register from './pages/Register'

import { AuthProvider, useAuth } from './context/AuthContext'
import api from './services/api'

import './App.css'
import './pages/finance.css'
import './pages/auth.css'
import './premium.css'
import './layout.css'

const navigation = [
  { label: 'Overview', icon: LayoutDashboard },
  { label: 'Transactions', icon: ArrowLeftRight },
  { label: 'Budgets', icon: Wallet },
  { label: 'Savings Goals', icon: Target },
]

const resources = [
  { page: 'Transactions', endpoint: 'transactions' },
  { page: 'Budgets', endpoint: 'budgets' },
  { page: 'Savings Goals', endpoint: 'savings-goals' },
]

function getDisplayName(user) {
  const emailName = user?.email
    ? user.email.split('@')[0]
    : ''

  const rawName =
    emailName ||
    user?.full_name ||
    user?.fullName ||
    user?.name ||
    user?.username ||
    'User'

  return String(rawName)
    .replace(/[._-]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function LoadingScreen() {
  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="auth-brand-icon">F</div>
          <span>FINVERSE<span>.</span></span>
        </div>

        <div className="auth-heading">
          <h1>Entering your <span>universe.</span></h1>
          <p>Preparing your secure financial workspace...</p>
        </div>

        <div className="finance-spinner" />
      </div>
    </div>
  )
}

function PublicAuthScreen({ page, setPage }) {
  return (
    <div>
      <button
        type="button"
        onClick={() => setPage('home')}
        style={{
          position: 'fixed',
          top: 18,
          left: 18,
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '10px 15px',
          border: '1px solid rgba(67,217,255,.3)',
          borderRadius: 9,
          color: '#43d9ff',
          background: '#0b1729',
          cursor: 'pointer',
          fontSize: 12,
          fontWeight: 600,
        }}
      >
        <ArrowRight
          size={15}
          style={{ transform: 'rotate(180deg)' }}
        />
        Back to home
      </button>

      {page === 'register' ? (
        <Register onSwitch={() => setPage('login')} />
      ) : (
        <Login onSwitch={() => setPage('register')} />
      )}
    </div>
  )
}

function formatNotificationTime(timestamp) {
  const date = new Date(timestamp)

  if (Number.isNaN(date.getTime())) {
    return 'Just now'
  }

  return date.toLocaleString('en-KE', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function getNotificationAppearance(notification) {
  if (notification.kind !== 'budget_alert') {
    return {
      Icon: Activity,
      color: '#45d8ff',
      background: 'rgba(69,216,255,.12)',
      unreadBackground: 'rgba(69,216,255,.055)',
      label: 'ACTIVITY',
    }
  }

  switch (notification.severity) {
    case 'danger':
      return {
        Icon: ShieldAlert,
        color: '#ef4444',
        background: 'rgba(239,68,68,.14)',
        unreadBackground: 'rgba(239,68,68,.09)',
        label: 'BUDGET EXCEEDED',
      }

    case 'critical':
      return {
        Icon: AlertCircle,
        color: '#f97316',
        background: 'rgba(249,115,22,.14)',
        unreadBackground: 'rgba(249,115,22,.08)',
        label: 'BUDGET REACHED',
      }

    case 'warning':
    default:
      return {
        Icon: AlertTriangle,
        color: '#f59e0b',
        background: 'rgba(245,158,11,.14)',
        unreadBackground: 'rgba(245,158,11,.08)',
        label: 'BUDGET WARNING',
      }
  }
}

function AppContent() {
  const { user, loading, logout } = useAuth()

  const [activePage, setActivePage] = useState('Overview')
  const [publicPage, setPublicPage] = useState('home')

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const [globalSearch, setGlobalSearch] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [workspaceSearch, setWorkspaceSearch] = useState('')

  // Notification centre state
  const [notifications, setNotifications] = useState([])
  const [notificationsOpen, setNotificationsOpen] = useState(false)

  const unreadCount = notifications.filter(
    (notification) => !notification.read
  ).length

  const displayName = getDisplayName(user)
  const avatarInitial = displayName.charAt(0).toUpperCase() || 'F'

  // Listen for financial activity and smart budget alerts.
  useEffect(() => {
    if (!user) return

    function handleFinancialUpdate(event) {
      const detail = event.detail || {}

      const notification = {
        id: `${Date.now()}-${Math.random()}`,
        title: detail.title || 'Financial data updated',
        message:
          detail.message ||
          `${activePage === 'Overview' ? 'Your financial records' : activePage} have been updated successfully.`,
        page: detail.page || activePage,
        kind: detail.kind || 'activity',
        severity: detail.severity || 'info',
        timestamp: new Date().toISOString(),
        read: false,
      }

      setNotifications((current) => [
        notification,
        ...current,
      ].slice(0, 50))
    }

    window.addEventListener(
      'finverse:data-updated',
      handleFinancialUpdate
    )

    return () => {
      window.removeEventListener(
        'finverse:data-updated',
        handleFinancialUpdate
      )
    }
  }, [user, activePage])

  useEffect(() => {
    const query = globalSearch.trim()

    if (!user || query.length < 2) {
      setSearchResults([])
      setSearching(false)
      return
    }

    let cancelled = false

    const timeout = window.setTimeout(async () => {
      setSearching(true)

      try {
        const responses = await Promise.all(
          resources.map(async (resource) => {
            const response = await api.get(
              `/api/${resource.endpoint}`
            )

            return {
              page: resource.page,
              items: response.data.items || [],
            }
          })
        )

        const normalized = query.toLowerCase()
        const results = []

        responses.forEach(({ page, items }) => {
          items.forEach((item) => {
            const title =
              item.title ||
              item.name ||
              item.category ||
              item.description ||
              'Financial record'

            const searchable = [
              title,
              item.description,
              item.category,
              item.type,
              item.transaction_type,
              item.amount,
              item.month,
              item.year,
            ]
              .filter(Boolean)
              .join(' ')
              .toLowerCase()

            if (searchable.includes(normalized)) {
              results.push({
                id: `${page}-${item.id}`,
                page,
                title,
                subtitle: [
                  item.category,
                  item.type || item.transaction_type,
                  item.amount ? `KSh ${item.amount}` : '',
                ]
                  .filter(Boolean)
                  .join(' · '),
              })
            }
          })
        })

        if (!cancelled) {
          setSearchResults(results.slice(0, 10))
        }
      } catch {
        if (!cancelled) {
          setSearchResults([])
        }
      } finally {
        if (!cancelled) {
          setSearching(false)
        }
      }
    }, 300)

    return () => {
      cancelled = true
      window.clearTimeout(timeout)
    }
  }, [globalSearch, user])

  useEffect(() => {
    function handleKeyboard(event) {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === 'k'
      ) {
        event.preventDefault()
        document.getElementById('finverse-global-search')?.focus()
        setSearchOpen(true)
        setNotificationsOpen(false)
      }

      if (event.key === 'Escape') {
        setSearchOpen(false)
        setNotificationsOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyboard)

    return () => {
      window.removeEventListener('keydown', handleKeyboard)
    }
  }, [])

  if (loading) return <LoadingScreen />

  // PUBLIC PAGES
  if (!user) {
    if (publicPage === 'home') {
      return (
        <Home
          onGetStarted={() => setPublicPage('register')}
          onSignIn={() => setPublicPage('login')}
        />
      )
    }

    return (
      <PublicAuthScreen
        page={publicPage}
        setPage={setPublicPage}
      />
    )
  }

  // AUTHENTICATED NAVIGATION
  function navigateTo(page) {
    setActivePage(page)
    setMobileMenuOpen(false)
    setSearchOpen(false)
    setNotificationsOpen(false)
    setGlobalSearch('')
    setWorkspaceSearch('')
  }

  function openSearchResult(result) {
    setActivePage(result.page)
    setWorkspaceSearch(globalSearch.trim())
    setSearchOpen(false)
    setGlobalSearch('')
    setMobileMenuOpen(false)
  }

  function markNotificationRead(id) {
    setNotifications((current) =>
      current.map((notification) =>
        notification.id === id
          ? { ...notification, read: true }
          : notification
      )
    )
  }

  function markAllNotificationsRead() {
    setNotifications((current) =>
      current.map((notification) => ({
        ...notification,
        read: true,
      }))
    )
  }

  function clearNotifications() {
    setNotifications([])
  }

  function openNotification(notification) {
    markNotificationRead(notification.id)

    if (
      ['Transactions', 'Budgets', 'Savings Goals', 'Overview'].includes(
        notification.page
      )
    ) {
      navigateTo(notification.page)
    }

    setNotificationsOpen(false)
  }

  async function handleLogout() {
    setLoggingOut(true)

    try {
      await logout()
    } finally {
      setLoggingOut(false)
      setActivePage('Overview')
      setPublicPage('home')
      setNotifications([])
      setNotificationsOpen(false)
    }
  }

  function renderPage() {
    if (activePage === 'Overview') {
      return <Dashboard onNavigate={navigateTo} />
    }

    if (activePage === 'Settings') {
      return (
        <section className="finance-workspace">
          <div className="finance-page-heading">
            <div>
              <div className="finance-eyebrow">
                FINVERSE WORKSPACE
              </div>

              <h1>Settings</h1>
              <p>Manage your account and workspace.</p>
            </div>
          </div>

          <div className="finance-list-panel">
            <h3>Account information</h3>
            <p>Name: {displayName}</p>
            <p>Username: {displayName}</p>
            <p>Email: {user.email}</p>

            <button
              className="finance-primary-button"
              onClick={handleLogout}
              disabled={loggingOut}
            >
              <LogOut size={16} />
              {loggingOut ? 'Signing out...' : 'Sign out'}
            </button>
          </div>
        </section>
      )
    }

    return (
      <FinanceWorkspace
        key={activePage}
        resource={activePage}
        initialSearch={workspaceSearch}
      />
    )
  }

  return (
    <div className="app-shell">
      {mobileMenuOpen && (
        <button
          className="mobile-overlay"
          aria-label="Close navigation"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <aside
        className={`sidebar ${
          mobileMenuOpen ? 'sidebar-open' : ''
        }`}
      >
        <div className="brand">
          <div className="brand-icon">F</div>

          <span>
            FINVERSE<span className="brand-dot">.</span>
          </span>

          <button
            className="mobile-close"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="workspace-label">
          WORKSPACE
        </div>

        <nav className="navigation">
          {navigation.map(({ label, icon: Icon }) => (
            <button
              key={label}
              className={`nav-item ${
                activePage === label ? 'active' : ''
              }`}
              onClick={() => navigateTo(label)}
            >
              <Icon size={19} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <button
            className={`nav-item ${
              activePage === 'Settings' ? 'active' : ''
            }`}
            onClick={() => navigateTo('Settings')}
          >
            <Settings size={19} />
            <span>Settings</span>
          </button>

          <div className="profile">
            <div className="avatar">
              {avatarInitial}
            </div>

            <div className="profile-info">
              <strong>{displayName}</strong>
              <span>{user.email}</span>
            </div>

            <button
              className="profile-logout"
              onClick={handleLogout}
              disabled={loggingOut}
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="icon-button mobile-menu"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={21} />
            </button>

            <div className="breadcrumb">
              <span>Workspace</span>
              <span className="breadcrumb-separator">/</span>
              <strong>{activePage}</strong>
            </div>
          </div>

          <div className="topbar-actions">
            <div
              className="finverse-search-wrapper"
              style={{
                position: 'relative',
                width: 'min(340px, 42vw)',
              }}
            >
              <div
                className="search-button"
                style={{ width: '100%' }}
              >
                <Search size={17} />

                <input
                  id="finverse-global-search"
                  value={globalSearch}
                  onChange={(event) => {
                    setGlobalSearch(event.target.value)
                    setSearchOpen(true)
                    setNotificationsOpen(false)
                  }}
                  onFocus={() => setSearchOpen(true)}
                  placeholder="Search your finances..."
                  aria-label="Search all financial records"
                  style={{
                    flex: 1,
                    minWidth: 0,
                    background: 'transparent',
                    border: 0,
                    outline: 0,
                    color: 'inherit',
                    font: 'inherit',
                  }}
                />

                <kbd>Ctrl K</kbd>
              </div>

              {searchOpen && globalSearch.trim().length >= 2 && (
                <div
                  className="finverse-search-results"
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 10px)',
                    right: 0,
                    width: 'min(390px, 88vw)',
                    maxHeight: 380,
                    overflowY: 'auto',
                    zIndex: 1000,
                    padding: 10,
                    border: '1px solid rgba(69,216,255,.25)',
                    borderRadius: 14,
                    background: '#101a2b',
                    boxShadow: '0 18px 50px rgba(0,0,0,.45)',
                  }}
                >
                  <div
                    style={{
                      padding: '8px 10px',
                      color: '#45d8ff',
                      fontSize: 10,
                      letterSpacing: 1.5,
                    }}
                  >
                    SEARCH RESULTS
                  </div>

                  {searching ? (
                    <p style={{ padding: 12 }}>
                      Searching your records...
                    </p>
                  ) : searchResults.length === 0 ? (
                    <p style={{ padding: 12, opacity: 0.7 }}>
                      No matching records found.
                    </p>
                  ) : (
                    searchResults.map((result) => (
                      <button
                        key={result.id}
                        onClick={() => openSearchResult(result)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 12,
                          width: '100%',
                          padding: 12,
                          border: 0,
                          borderRadius: 9,
                          color: 'inherit',
                          background: 'transparent',
                          textAlign: 'left',
                          cursor: 'pointer',
                        }}
                      >
                        <span style={{ minWidth: 0 }}>
                          <strong style={{ display: 'block' }}>
                            {result.title}
                          </strong>

                          <small style={{ opacity: 0.65 }}>
                            {result.page} · {result.subtitle}
                          </small>
                        </span>

                        <ArrowRight size={16} />
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* NOTIFICATION CENTRE */}
            <div
              style={{
                position: 'relative',
              }}
            >
              <button
                className="icon-button notification-button"
                aria-label="Notifications"
                aria-expanded={notificationsOpen}
                title="Notifications"
                onClick={() => {
                  setNotificationsOpen((current) => !current)
                  setSearchOpen(false)
                }}
                style={{
                  position: 'relative',
                }}
              >
                <Bell size={19} />

                {unreadCount > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: -5,
                      right: -5,
                      minWidth: 18,
                      height: 18,
                      padding: '0 4px',
                      borderRadius: 20,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: '#ef4444',
                      color: '#fff',
                      fontSize: 10,
                      fontWeight: 800,
                      border: '2px solid #0b1220',
                    }}
                  >
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 14px)',
                    right: 0,
                    width: 'min(390px, 90vw)',
                    maxHeight: 480,
                    overflow: 'hidden',
                    zIndex: 2000,
                    border: '1px solid rgba(69,216,255,.25)',
                    borderRadius: 16,
                    background: '#101a2b',
                    boxShadow: '0 20px 60px rgba(0,0,0,.5)',
                    color: '#f8fafc',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: 18,
                      borderBottom: '1px solid rgba(255,255,255,.08)',
                    }}
                  >
                    <div>
                      <strong
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          fontSize: 15,
                        }}
                      >
                        <Bell size={17} color="#45d8ff" />
                        Notifications
                      </strong>

                      <small
                        style={{
                          display: 'block',
                          marginTop: 5,
                          opacity: 0.6,
                        }}
                      >
                        {unreadCount} unread · {notifications.length} total
                      </small>
                    </div>

                    <button
                      onClick={() => setNotificationsOpen(false)}
                      aria-label="Close notifications"
                      style={{
                        background: 'transparent',
                        border: 0,
                        color: 'inherit',
                        cursor: 'pointer',
                      }}
                    >
                      <X size={19} />
                    </button>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '10px 16px',
                      borderBottom: '1px solid rgba(255,255,255,.06)',
                    }}
                  >
                    <button
                      onClick={markAllNotificationsRead}
                      disabled={unreadCount === 0}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        border: 0,
                        background: 'transparent',
                        color: unreadCount ? '#45d8ff' : '#64748b',
                        cursor: unreadCount ? 'pointer' : 'default',
                        fontSize: 11,
                      }}
                    >
                      <CheckCheck size={14} />
                      Mark all as read
                    </button>

                    <button
                      onClick={clearNotifications}
                      disabled={notifications.length === 0}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        border: 0,
                        background: 'transparent',
                        color: notifications.length ? '#f87171' : '#64748b',
                        cursor: notifications.length ? 'pointer' : 'default',
                        fontSize: 11,
                      }}
                    >
                      <Trash2 size={14} />
                      Clear all
                    </button>
                  </div>

                  <div
                    style={{
                      maxHeight: 330,
                      overflowY: 'auto',
                    }}
                  >
                    {notifications.length === 0 ? (
                      <div
                        style={{
                          padding: '35px 20px',
                          textAlign: 'center',
                        }}
                      >
                        <div
                          style={{
                            width: 48,
                            height: 48,
                            margin: '0 auto 12px',
                            borderRadius: 14,
                            display: 'grid',
                            placeItems: 'center',
                            background: 'rgba(69,216,255,.1)',
                            color: '#45d8ff',
                          }}
                        >
                          <Bell size={23} />
                        </div>

                        <strong style={{ fontSize: 13 }}>
                          You're all caught up!
                        </strong>

                        <p
                          style={{
                            fontSize: 11,
                            opacity: 0.6,
                            marginTop: 7,
                          }}
                        >
                          Your financial activity will appear here.
                        </p>
                      </div>
                    ) : (
                      notifications.map((notification) => {
                        const appearance =
                          getNotificationAppearance(notification)

                        const NotificationIcon = appearance.Icon

                        return (
                          <button
                            key={notification.id}
                            onClick={() => openNotification(notification)}
                            style={{
                              display: 'flex',
                              alignItems: 'flex-start',
                              gap: 12,
                              width: '100%',
                              padding: 15,
                              border: 0,
                              borderBottom: '1px solid rgba(255,255,255,.06)',
                              background: notification.read
                                ? 'transparent'
                                : appearance.unreadBackground,
                              color: 'inherit',
                              textAlign: 'left',
                              cursor: 'pointer',
                            }}
                          >
                            <div
                              style={{
                                width: 36,
                                height: 36,
                                flexShrink: 0,
                                borderRadius: 10,
                                display: 'grid',
                                placeItems: 'center',
                                background: appearance.background,
                                color: appearance.color,
                              }}
                            >
                              <NotificationIcon size={18} />
                            </div>

                            <div style={{ minWidth: 0, flex: 1 }}>
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  gap: 8,
                                }}
                              >
                                <strong
                                  style={{
                                    fontSize: 12,
                                    color: notification.kind === 'budget_alert'
                                      ? appearance.color
                                      : 'inherit',
                                  }}
                                >
                                  {notification.title}
                                </strong>

                                {!notification.read && (
                                  <span
                                    style={{
                                      width: 7,
                                      height: 7,
                                      flexShrink: 0,
                                      borderRadius: '50%',
                                      background: appearance.color,
                                    }}
                                  />
                                )}
                              </div>

                              {notification.kind === 'budget_alert' && (
                                <span
                                  style={{
                                    display: 'inline-block',
                                    marginTop: 5,
                                    padding: '3px 7px',
                                    borderRadius: 5,
                                    background: appearance.background,
                                    color: appearance.color,
                                    fontSize: 9,
                                    fontWeight: 800,
                                    letterSpacing: 0.7,
                                  }}
                                >
                                  {appearance.label}
                                </span>
                              )}

                              <p
                                style={{
                                  margin: '6px 0',
                                  fontSize: 11,
                                  lineHeight: 1.5,
                                  opacity: 0.78,
                                }}
                              >
                                {notification.message}
                              </p>

                              <small
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 5,
                                  fontSize: 10,
                                  opacity: 0.5,
                                }}
                              >
                                <Clock size={11} />
                                {formatNotificationTime(notification.timestamp)}
                              </small>
                            </div>
                          </button>
                        )
                      })
                    )}
                  </div>

                  <div
                    style={{
                      padding: 12,
                      textAlign: 'center',
                      borderTop: '1px solid rgba(255,255,255,.07)',
                    }}
                  >
                    <span
                      style={{
                        fontSize: 10,
                        color: '#45d8ff',
                        letterSpacing: 1,
                      }}
                    >
                      FINVERSE ACTIVITY CENTRE
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {renderPage()}
      </main>
    </div>
  )
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}

export default App
