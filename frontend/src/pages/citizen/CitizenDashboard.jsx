
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import StatusBadge from '../../components/dashboard/StatusBadge'
import SummaryCard from '../../components/dashboard/SummaryCard'
import { complaintAPI } from '../../services/api'

function CitizenDashboard() {
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    const fetchComplaints = async () => {
      try {
        setLoading(true)
        setError('')

        const response = await complaintAPI.getMyComplaints()

        if (active) {
          setComplaints(response.complaints || [])
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Failed to load complaints.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    fetchComplaints()

    return () => {
      active = false
    }
  }, [])

  const total = complaints.length

  const pending = complaints.filter((complaint) =>
    ['Submitted', 'Pending', 'Under Review', 'Assigned', 'Reopened', 'Escalated']
      .includes(complaint.status)
  ).length

  const resolved = complaints.filter(
    (complaint) => complaint.status === 'Resolved'
  ).length

  const cards = [
    { label: 'Total Complaints', value: total, icon: '📋' },
    { label: 'Pending Complaints', value: pending, icon: '⏳' },
    { label: 'Resolved Complaints', value: resolved, icon: '✅' },
  ]

  const recentComplaints = [...complaints]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 3)

  const formatDate = (date) => {
    if (!date) return '—'

    return new Date(date).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

const getComplaintId = (complaint) =>
  complaint.complaintId || '—'

  const getArea = (complaint) => {
    const location = complaint.location || {}
    return [
      location.locality,
      location.ward,
      location.city,
    ].filter(Boolean).join(', ') || location.address || 'Not specified'
  }

  const getIssue = (complaint) =>
    complaint.title || complaint.description || complaint.category || 'Waste complaint'

  const getDisplayStatus = (status) => {
    if (status === 'Submitted') return 'Pending'
    return status || 'Unknown'
  }

  return (
    <div className="space-y-6 p-4 sm:space-y-8 sm:p-6 lg:p-8">
      <section className="rounded-2xl bg-primary-ink p-6 text-white sm:p-8">
        <h1 className="text-2xl font-bold sm:text-3xl">Welcome back, Citizen</h1>
        <p className="mt-2 text-sm text-primary-light sm:text-base">
          Here's a quick summary of your waste reports and community activity.
        </p>
      </section>

      <section className="grid gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <SummaryCard
            key={card.label}
            label={card.label}
            value={loading ? '...' : card.value}
            icon={card.icon}
          />
        ))}
      </section>

      <section className="rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 p-6">
          <div>
            <h2 className="text-lg font-bold text-primary-ink">Recent Complaints</h2>
            <p className="mt-1 text-sm text-gray-500">
              Your latest garbage reports and their status.
            </p>
          </div>

          <Link
            to="/citizen/complaints"
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-dark"
          >
            View All
          </Link>
        </div>

        <div className="overflow-x-auto px-6 pb-6">
          {loading ? (
            <p className="py-8 text-center text-gray-500">
              Loading your complaints...
            </p>
          ) : error ? (
            <div className="py-8 text-center">
              <p className="text-red-600">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="mt-3 rounded-lg bg-primary px-4 py-2 text-sm text-white"
              >
                Retry
              </button>
            </div>
          ) : recentComplaints.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-4xl">📋</p>
              <h3 className="mt-3 font-semibold text-primary-ink">
                No complaints yet
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Your submitted waste reports will appear here.
              </p>
              <Link
                to="/citizen/report"
                className="mt-4 inline-block rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark"
              >
                Report Garbage
              </Link>
            </div>
          ) : (
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-xs tracking-wider text-gray-500 uppercase">
                  <th className="py-3 pr-4 font-semibold">Complaint ID</th>
                  <th className="py-3 pr-4 font-semibold">Issue</th>
                  <th className="py-3 pr-4 font-semibold">Area</th>
                  <th className="py-3 pr-4 font-semibold">Reported On</th>
                  <th className="py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {recentComplaints.map((complaint) => (
                  <tr key={complaint._id} className="text-gray-700">
                    <td className="py-3.5 pr-4 font-semibold text-primary-ink">
                      {getComplaintId(complaint)}
                    </td>
                    <td className="py-3.5 pr-4">{getIssue(complaint)}</td>
                    <td className="py-3.5 pr-4">{getArea(complaint)}</td>
                    <td className="py-3.5 pr-4 whitespace-nowrap">
                      {formatDate(complaint.createdAt)}
                    </td>
                    <td className="py-3.5">
                      <StatusBadge status={getDisplayStatus(complaint.status)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  )
}

export default CitizenDashboard
