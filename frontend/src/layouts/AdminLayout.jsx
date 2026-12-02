import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Bell,
  CalendarClock,
  ClipboardCheck,
  LayoutDashboard,
  Leaf,
  LogOut,
  Menu,
  MessageSquareWarning,
  ShieldCheck,
  UserRound,
  Users,
  X,
} from 'lucide-react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { adminAPI } from '../services/api'

const sidebarItems = [
  { label: 'Overview', to: '/admin', end: true, icon: LayoutDashboard },
  { label: 'Staff Management', to: '/admin/staff', icon: Users },
  { label: 'Complaints', to: '/admin/complaints', icon: MessageSquareWarning },
  { label: 'Task Assignment', to: '/admin/tasks', icon: ClipboardCheck },
  { label: 'Collection Schedules', to: '/admin/schedules', icon: CalendarClock },
  { label: 'Admin Profile', to: '/admin/profile', icon: UserRound },
]

const PAGE_TITLES = {
  '/admin': 'Admin Overview',
  '/admin/staff': 'Staff Management',
  '/admin/complaints': 'Complaint Management',
  '/admin/tasks': 'Task Assignment',
  '/admin/schedules': 'Collection Schedule Management',
  '/admin/profile': 'Admin Profile',
}

function AdminLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [alertStats, setAlertStats] = useState(null)
  const notifRef = useRef(null)

  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const loadNotificationSummary = useCallback(async () => {
    try {
      const response = await adminAPI.getStats()
      if (response.success && response.stats) {
        setAlertStats(response.stats)
      }
    } catch {
      // Top-bar summary is non-blocking; main pages handle full errors
    }
  }, [])

  useEffect(() => {
    loadNotificationSummary()
  }, [loadNotificationSummary, location.pathname])

  useEffect(() => {
    if (!isSidebarOpen) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setIsSidebarOpen(false)
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isSidebarOpen])

  useEffect(() => {
    if (!notifOpen) return undefined
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false)
      }
    }
    const handleEscape = (event) => {
      if (event.key === 'Escape') setNotifOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [notifOpen])

  const handleLogout = () => {
    setIsSidebarOpen(false)
    setNotifOpen(false)
    logout()
    navigate('/login', { replace: true })
  }

  const pageTitle = PAGE_TITLES[location.pathname] || 'Admin Portal'

  const initials = (user?.fullName || 'Admin')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const notificationItems = alertStats
    ? [
        {
          id: 'submitted',
          count: alertStats.submittedComplaints || 0,
          label: 'New complaints awaiting review',
          to: '/admin/complaints',
        },
        {
          id: 'pending',
          count: alertStats.pendingComplaints || 0,
          label: 'Active unresolved complaints',
          to: '/admin/tasks',
        },
        {
          id: 'schedules',
          count: alertStats.upcomingSchedules || 0,
          label: 'Upcoming collection schedules',
          to: '/admin/schedules',
        },
      ].filter((item) => item.count > 0)
    : []

  const totalAlertCount = alertStats?.submittedComplaints || 0

  const linkClasses = ({ isActive }) =>
    `flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-primary text-white shadow-sm'
        : 'text-gray-600 hover:bg-primary-light hover:text-primary-ink'
    }`

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 py-5">
        <Link
          to="/admin"
          className="flex items-center gap-2"
          onClick={() => setIsSidebarOpen(false)}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white">
            <Leaf className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-xl font-bold text-primary-ink">
            Eco<span className="text-primary">Ware</span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setIsSidebarOpen(false)}
          aria-label="Close navigation menu"
          className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 md:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <p className="px-4 pb-2 text-xs font-semibold tracking-wider text-gray-400 uppercase">
        Admin Portal
      </p>

      <nav className="flex-1 space-y-1 px-3" aria-label="Admin Navigation">
        {sidebarItems.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setIsSidebarOpen(false)}
              className={linkClasses}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="flex-1">{item.label}</span>
            </NavLink>
          )
        })}
      </nav>

      <div className="border-t border-gray-100 p-3">
        <div className="mb-2 flex items-center gap-3 rounded-xl bg-primary-light/50 px-3 py-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-primary-ink">
              {user?.fullName || 'Administrator'}
            </p>
            <p className="truncate text-[11px] font-medium text-primary-dark">
              {user?.role || 'ADMIN'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium text-gray-600 transition-colors hover:bg-red-50 hover:text-red-700"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          Logout
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-primary-light/40 to-white md:h-screen md:overflow-hidden">
      <div className="flex flex-1 md:overflow-hidden">
        <aside className="hidden w-64 shrink-0 border-r border-gray-100 bg-white md:block">
          {sidebar}
        </aside>

        {isSidebarOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <button
              type="button"
              aria-label="Close navigation menu"
              className="absolute inset-0 bg-gray-900/40"
              onClick={() => setIsSidebarOpen(false)}
            />
            <aside className="absolute top-0 left-0 h-full w-64 border-r border-gray-100 bg-white shadow-lg">
              {sidebar}
            </aside>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col md:overflow-hidden">
          <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-gray-100 bg-white/95 px-4 py-3 backdrop-blur sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setIsSidebarOpen(true)}
                className="rounded-lg p-2 text-primary-ink hover:bg-primary-light md:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>

              <div className="min-w-0">
                <h2 className="truncate text-base font-bold text-primary-ink sm:text-lg">
                  {pageTitle}
                </h2>
                <p className="hidden text-xs text-gray-500 sm:block">
                  EcoWare Municipal Operations &amp; Control Center
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  aria-label="Notifications"
                  aria-expanded={notifOpen}
                  className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 transition-colors hover:bg-primary-light hover:text-primary-ink"
                >
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  {totalAlertCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">
                      {totalAlertCount > 99 ? '99+' : totalAlertCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-gray-100 bg-white p-3 shadow-xl sm:w-80">
                    <div className="flex items-center justify-between border-b border-gray-100 px-2 pb-2">
                      <span className="text-xs font-bold tracking-wide text-primary-ink uppercase">
                        Live System Alerts
                      </span>
                      <span className="rounded-full bg-primary-light px-2 py-0.5 text-[11px] font-semibold text-primary-dark">
                        Real-time
                      </span>
                    </div>

                    {notificationItems.length > 0 ? (
                      <ul className="mt-2 space-y-1">
                        {notificationItems.map((item) => (
                          <li key={item.id}>
                            <Link
                              to={item.to}
                              onClick={() => setNotifOpen(false)}
                              className="flex items-center justify-between rounded-xl px-3 py-2 text-xs transition-colors hover:bg-primary-light/60"
                            >
                              <span className="font-medium text-gray-700">
                                {item.label}
                              </span>
                              <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-white">
                                {item.count}
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="px-2 py-4 text-center text-xs text-gray-500">
                        All caught up. No pending alerts right now.
                      </p>
                    )}
                  </div>
                )}
              </div>

              <Link
                to="/admin/profile"
                className="flex items-center gap-2.5 rounded-xl border border-gray-200 bg-white px-2.5 py-1.5 transition-colors hover:border-primary/40 hover:bg-primary-light/40"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-light text-xs font-bold text-primary-dark">
                  {initials}
                </span>
                <div className="hidden text-left sm:block">
                  <p className="max-w-32 truncate text-xs font-semibold text-primary-ink">
                    {user?.fullName || 'Admin'}
                  </p>
                  <p className="flex items-center gap-1 text-[10px] font-semibold text-primary-dark uppercase">
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                    {user?.role || 'ADMIN'}
                  </p>
                </div>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-white px-3 py-1.5 text-xs font-semibold text-primary-dark transition-colors hover:bg-primary-light"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  )
}

export default AdminLayout
