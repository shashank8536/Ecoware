import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ListTodo,
  LoaderCircle,
  MessageSquareWarning,
  RefreshCw,
  UserCheck,
  Users,
} from 'lucide-react'
import SummaryCard from '../../components/dashboard/SummaryCard'
import { AdminPriorityBadge, AdminStatusBadge } from '../../components/admin/AdminBadges'
import { useAuth } from '../../context/AuthContext'
import { adminAPI } from '../../services/api'

function formatDate(value) {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function AdminDashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [recentComplaints, setRecentComplaints] = useState([])
  const [nextSchedules, setNextSchedules] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchOverview = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const response = await adminAPI.getStats()
      if (!response.success || !response.stats) {
        throw new Error(response.message || 'Unable to load dashboard statistics.')
      }

      setStats(response.stats)
      setRecentComplaints(response.recentComplaints || [])
      setNextSchedules(response.nextSchedules || [])
    } catch (err) {
      setError(err.message || 'Failed to load admin overview.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchOverview()
  }, [fetchOverview])

  const summaryCards = stats
    ? [
        {
          label: 'Registered Citizens',
          value: stats.totalCitizens,
          icon: <Users className="h-6 w-6" />,
          accent: 'primary',
        },
        {
          label: 'Staff Members',
          value: `${stats.totalStaff}`,
          icon: <UserCheck className="h-6 w-6" />,
          accent: 'blue',
        },
        {
          label: 'Total Complaints',
          value: stats.totalComplaints,
          icon: <MessageSquareWarning className="h-6 w-6" />,
          accent: 'amber',
        },
        {
          label: 'Pending Complaints',
          value: stats.pendingComplaints,
          icon: <Clock className="h-6 w-6" />,
          accent: 'amber',
        },
        {
          label: 'Resolved Complaints',
          value: stats.resolvedComplaints,
          icon: <CheckCircle2 className="h-6 w-6" />,
          accent: 'primary',
        },
        {
          label: 'Total Assigned Tasks',
          value: stats.totalTasks,
          icon: <ListTodo className="h-6 w-6" />,
          accent: 'blue',
        },
        {
          label: 'Completed Tasks',
          value: stats.completedTasks,
          icon: <ClipboardCheck className="h-6 w-6" />,
          accent: 'primary',
        },
        {
          label: 'Upcoming Schedules',
          value: stats.upcomingSchedules,
          icon: <CalendarClock className="h-6 w-6" />,
          accent: 'primary',
        },
      ]
    : []

  const complaintResolutionRate =
    stats && stats.totalComplaints > 0
      ? Math.round((stats.resolvedComplaints / stats.totalComplaints) * 100)
      : 0

  const taskCompletionRate =
    stats && stats.totalTasks > 0
      ? Math.round((stats.completedTasks / stats.totalTasks) * 100)
      : 0

  return (
    <div className="space-y-6 p-4 sm:space-y-8 sm:p-6 lg:p-8">
      <section className="rounded-2xl bg-primary-ink p-6 text-white shadow-sm sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-wider text-primary-light uppercase">
              {user?.role || 'ADMIN'} Dashboard
            </p>
            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
              Welcome back, {user?.fullName || 'Administrator'}
            </h1>
            <p className="mt-2 text-sm text-primary-light sm:text-base">
              Live municipal waste management metrics across citizens, staff, complaints, tasks, and collection schedules.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchOverview}
            disabled={loading}
            className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-white/15 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/25 transition-colors hover:bg-white/25 disabled:opacity-60 sm:self-center"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            Refresh Data
          </button>
        </div>
      </section>

      {loading ? (
        <section className="flex flex-col items-center justify-center rounded-2xl border border-gray-100 bg-white p-12 text-center shadow-sm">
          <LoaderCircle className="h-8 w-8 animate-spin text-primary" />
          <p className="mt-3 text-sm text-gray-500">
            Loading live system statistics...
          </p>
        </section>
      ) : error ? (
        <section className="rounded-2xl border border-red-200 bg-white p-10 text-center shadow-sm">
          <p className="text-sm font-medium text-red-600">{error}</p>
          <button
            type="button"
            onClick={fetchOverview}
            className="mt-4 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-dark"
          >
            Try Again
          </button>
        </section>
      ) : (
        <>
          <section
            aria-label="Key system metrics"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 sm:gap-6"
          >
            {summaryCards.map((card) => (
              <SummaryCard
                key={card.label}
                label={card.label}
                value={card.value}
                icon={card.icon}
                accent={card.accent}
              />
            ))}
          </section>

          <section className="grid gap-6 lg:grid-cols-2">
            <article className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-primary-ink">
                    Complaint Resolution Progress
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    {stats.resolvedComplaints} of {stats.totalComplaints} total complaints resolved.
                  </p>
                </div>
                <span className="rounded-full bg-primary-light px-3 py-1 text-sm font-bold text-primary-dark">
                  {complaintResolutionRate}%
                </span>
              </div>

              <div
                className="mt-4 h-3 overflow-hidden rounded-full bg-gray-100"
                role="progressbar"
                aria-valuenow={complaintResolutionRate}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Complaint resolution percentage"
              >
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${complaintResolutionRate}%` }}
                />
              </div>

              <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-amber-50 p-3">
                  <dt className="text-xs font-medium text-amber-800">Submitted</dt>
                  <dd className="mt-1 text-lg font-bold text-amber-900">
                    {stats.submittedComplaints}
                  </dd>
                </div>
                <div className="rounded-xl bg-yellow-50 p-3">
                  <dt className="text-xs font-medium text-yellow-800">Under Review</dt>
                  <dd className="mt-1 text-lg font-bold text-yellow-900">
                    {stats.underReviewComplaints}
                  </dd>
                </div>
                <div className="rounded-xl bg-blue-50 p-3">
                  <dt className="text-xs font-medium text-blue-800">In Progress</dt>
                  <dd className="mt-1 text-lg font-bold text-blue-900">
                    {stats.inProgressComplaints}
                  </dd>
                </div>
                <div className="rounded-xl bg-primary-light p-3">
                  <dt className="text-xs font-medium text-primary-dark">Resolved</dt>
                  <dd className="mt-1 text-lg font-bold text-primary-ink">
                    {stats.resolvedComplaints}
                  </dd>
                </div>
              </dl>
            </article>

            <article className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-primary-ink">
                    Field Task Execution
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    {stats.completedTasks} of {stats.totalTasks} assigned tasks completed.
                  </p>
                </div>
                <span className="rounded-full bg-primary-light px-3 py-1 text-sm font-bold text-primary-dark">
                  {taskCompletionRate}%
                </span>
              </div>

              <div
                className="mt-4 h-3 overflow-hidden rounded-full bg-gray-100"
                role="progressbar"
                aria-valuenow={taskCompletionRate}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Task completion percentage"
              >
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${taskCompletionRate}%` }}
                />
              </div>

              <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-sky-50 p-3">
                  <dt className="text-xs font-medium text-sky-800">Assigned</dt>
                  <dd className="mt-1 text-lg font-bold text-sky-900">
                    {stats.assignedTasks}
                  </dd>
                </div>
                <div className="rounded-xl bg-blue-50 p-3">
                  <dt className="text-xs font-medium text-blue-800">In Progress</dt>
                  <dd className="mt-1 text-lg font-bold text-blue-900">
                    {stats.inProgressTasks}
                  </dd>
                </div>
                <div className="rounded-xl bg-primary-light p-3">
                  <dt className="text-xs font-medium text-primary-dark">Completed</dt>
                  <dd className="mt-1 text-lg font-bold text-primary-ink">
                    {stats.completedTasks}
                  </dd>
                </div>
                <div className="rounded-xl bg-gray-50 p-3">
                  <dt className="text-xs font-medium text-gray-600">Active Staff</dt>
                  <dd className="mt-1 text-lg font-bold text-primary-ink">
                    {stats.activeStaff}/{stats.totalStaff}
                  </dd>
                </div>
              </dl>
            </article>
          </section>

          <section className="grid gap-6 xl:grid-cols-3">
            <article className="rounded-2xl border border-gray-100 bg-white shadow-sm xl:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 p-6">
                <div>
                  <h2 className="text-lg font-bold text-primary-ink">
                    Recent Citizen Complaints
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Latest waste reports submitted across wards.
                  </p>
                </div>
                <Link
                  to="/admin/complaints"
                  className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary-dark"
                >
                  Manage Complaints
                </Link>
              </div>

              {recentComplaints.length === 0 ? (
                <div className="px-6 py-12 text-center text-sm text-gray-500">
                  No complaints have been submitted yet.
                </div>
              ) : (
                <div className="overflow-x-auto px-6 pb-4">
                  <table className="w-full min-w-[600px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-gray-100 text-xs tracking-wider text-gray-500 uppercase">
                        <th className="py-3 pr-4 font-semibold">ID</th>
                        <th className="py-3 pr-4 font-semibold">Citizen</th>
                        <th className="py-3 pr-4 font-semibold">Category</th>
                        <th className="py-3 pr-4 font-semibold">Priority</th>
                        <th className="py-3 pr-4 font-semibold">Status</th>
                        <th className="py-3 font-semibold">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {recentComplaints.map((complaint) => (
                        <tr key={complaint._id} className="text-gray-700">
                          <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-primary-ink">
                            {complaint.complaintId}
                          </td>
                          <td className="py-3.5 pr-4">
                            {complaint.citizen?.fullName || 'Unknown'}
                          </td>
                          <td className="py-3.5 pr-4">{complaint.category}</td>
                          <td className="py-3.5 pr-4">
                            <AdminPriorityBadge priority={complaint.priority} />
                          </td>
                          <td className="py-3.5 pr-4">
                            <AdminStatusBadge status={complaint.status} />
                          </td>
                          <td className="py-3.5 text-xs whitespace-nowrap text-gray-500">
                            {formatDate(complaint.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </article>

            <article className="rounded-2xl border border-gray-100 bg-white shadow-sm">
              <div className="flex items-center justify-between gap-3 border-b border-gray-100 p-6">
                <div>
                  <h2 className="text-lg font-bold text-primary-ink">
                    Upcoming Schedules
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Next scheduled waste pickups.
                  </p>
                </div>
                <Link
                  to="/admin/schedules"
                  className="text-xs font-semibold text-primary hover:text-primary-dark"
                >
                  View All →
                </Link>
              </div>

              {nextSchedules.length === 0 ? (
                <div className="px-6 py-12 text-center text-sm text-gray-500">
                  No upcoming collection schedules found.
                </div>
              ) : (
                <ul className="divide-y divide-gray-100 p-6">
                  {nextSchedules.map((schedule) => (
                    <li key={schedule._id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-primary-ink">
                            {schedule.title}
                          </p>
                          <p className="mt-0.5 text-xs text-gray-500">
                            {schedule.ward} · {schedule.locality}
                          </p>
                          <p className="mt-1 text-xs font-medium text-primary-dark">
                            {formatDate(schedule.collectionDate)} · {schedule.startTime} – {schedule.endTime}
                          </p>
                        </div>
                        <AdminStatusBadge status={schedule.status} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          </section>
        </>
      )}
    </div>
  )
}

export default AdminDashboard
