import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  LoaderCircle,
  Mail,
  MapPin,
  MessageSquareWarning,
  Phone,
  Search,
  SlidersHorizontal,
  User,
  X,
} from 'lucide-react'
import FilterSelect from '../../components/citizen/FilterSelect'
import SummaryCard from '../../components/dashboard/SummaryCard'
import {
  AdminPriorityBadge,
  AdminStatusBadge,
} from '../../components/admin/AdminBadges'
import ConfirmDialog from '../../components/admin/ConfirmDialog'
import Pagination from '../../components/admin/Pagination'
import { complaintAPI } from '../../services/api'

const PAGE_SIZE = 8

const STATUS_OPTIONS = [
  'All Statuses',
  'Submitted',
  'Under Review',
  'Assigned',
  'In Progress',
  'Resolved',
  'Reopened',
  'Escalated',
]

const UPDATE_STATUS_OPTIONS = [
  'Submitted',
  'Under Review',
  'Assigned',
  'In Progress',
  'Resolved',
  'Reopened',
  'Escalated',
]

const PRIORITY_OPTIONS = ['All Priorities', 'High', 'Medium', 'Low']
const UPDATE_PRIORITY_OPTIONS = ['Low', 'Medium', 'High']

function formatDateTime(value) {
  if (!value) return '—'
  return new Date(value).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function ComplaintManagement() {
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState({ type: '', message: '' })

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All Statuses')
  const [categoryFilter, setCategoryFilter] = useState('All Categories')
  const [wardFilter, setWardFilter] = useState('All Wards')
  const [priorityFilter, setPriorityFilter] = useState('All Priorities')
  const [currentPage, setCurrentPage] = useState(1)

  const [selectedComplaint, setSelectedComplaint] = useState(null)
  const [draftStatus, setDraftStatus] = useState('')
  const [draftPriority, setDraftPriority] = useState('')
  const [updating, setUpdating] = useState(false)
  const [confirmAction, setConfirmAction] = useState(null)

  const showFeedback = (type, message) => {
    setFeedback({ type, message })
    setTimeout(() => {
      setFeedback((prev) => (prev.message === message ? { type: '', message: '' } : prev))
    }, 5000)
  }

  const fetchComplaints = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const response = await complaintAPI.getAllComplaints()
      if (!response.success) {
        throw new Error(response.message || 'Unable to load complaints.')
      }

      setComplaints(response.complaints || [])
    } catch (err) {
      setError(err.message || 'Failed to load complaints.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchComplaints()
  }, [fetchComplaints])

  const categoryOptions = useMemo(() => {
    const items = [...new Set(complaints.map((c) => c.category).filter(Boolean))]
    return ['All Categories', ...items]
  }, [complaints])

  const wardOptions = useMemo(() => {
    const items = [...new Set(complaints.map((c) => c.location?.ward).filter(Boolean))]
    return ['All Wards', ...items]
  }, [complaints])

  const filteredComplaints = useMemo(() => {
    const query = search.trim().toLowerCase()
    return complaints.filter((complaint) => {
      const matchesSearch =
        !query ||
        (complaint.complaintId || '').toLowerCase().includes(query) ||
        (complaint.citizen?.fullName || '').toLowerCase().includes(query) ||
        (complaint.location?.locality || '').toLowerCase().includes(query)

      const matchesStatus =
        statusFilter === 'All Statuses' || complaint.status === statusFilter
      const matchesCategory =
        categoryFilter === 'All Categories' || complaint.category === categoryFilter
      const matchesWard =
        wardFilter === 'All Wards' || complaint.location?.ward === wardFilter
      const matchesPriority =
        priorityFilter === 'All Priorities' || complaint.priority === priorityFilter

      return (
        matchesSearch &&
        matchesStatus &&
        matchesCategory &&
        matchesWard &&
        matchesPriority
      )
    })
  }, [complaints, search, statusFilter, categoryFilter, wardFilter, priorityFilter])

  useEffect(() => {
    setCurrentPage(1)
  }, [search, statusFilter, categoryFilter, wardFilter, priorityFilter])

  const paginatedComplaints = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return filteredComplaints.slice(start, start + PAGE_SIZE)
  }, [filteredComplaints, currentPage])

  const stats = useMemo(() => {
    return {
      total: complaints.length,
      submitted: complaints.filter((c) => c.status === 'Submitted').length,
      inProgress: complaints.filter((c) =>
        ['Under Review', 'Assigned', 'In Progress', 'Reopened', 'Escalated'].includes(c.status)
      ).length,
      resolved: complaints.filter((c) => c.status === 'Resolved').length,
    }
  }, [complaints])

  const openComplaintDetails = (complaint) => {
    setSelectedComplaint(complaint)
    setDraftStatus(complaint.status)
    setDraftPriority(complaint.priority || 'Medium')
  }

  const syncUpdatedComplaint = (updated) => {
    setComplaints((prev) =>
      prev.map((item) =>
        item._id === updated._id
          ? { ...updated, citizen: item.citizen || updated.citizen }
          : item
      )
    )
    setSelectedComplaint((prev) =>
      prev && prev._id === updated._id
        ? { ...updated, citizen: prev.citizen || updated.citizen }
        : prev
    )
  }

  const executeReviewComplaint = async (complaint) => {
    try {
      setUpdating(true)
      const response = await complaintAPI.reviewComplaint(complaint._id)
      if (!response.success || !response.complaint) {
        throw new Error(response.message || 'Failed to review complaint.')
      }
      syncUpdatedComplaint(response.complaint)
      setDraftStatus(response.complaint.status)
      showFeedback('success', response.message || 'Complaint moved to Under Review.')
    } catch (err) {
      showFeedback('error', err.message || 'Failed to review complaint.')
    } finally {
      setUpdating(false)
      setConfirmAction(null)
    }
  }

  const executeStatusUpdate = async (complaint, status, priority) => {
    try {
      setUpdating(true)
      const response = await complaintAPI.updateComplaintStatus(complaint._id, {
        status,
        priority,
      })
      if (!response.success || !response.complaint) {
        throw new Error(response.message || 'Failed to update complaint.')
      }
      syncUpdatedComplaint(response.complaint)
      showFeedback('success', response.message || 'Complaint updated successfully.')
    } catch (err) {
      showFeedback('error', err.message || 'Failed to update complaint.')
    } finally {
      setUpdating(false)
      setConfirmAction(null)
    }
  }

  const handleSaveStatusUpdate = () => {
    if (!selectedComplaint) return
    const statusChanged = draftStatus !== selectedComplaint.status
    const priorityChanged = draftPriority !== selectedComplaint.priority

    if (!statusChanged && !priorityChanged) {
      showFeedback('error', 'No status or priority changes to save.')
      return
    }

    if (draftStatus === 'Resolved' || draftStatus === 'Escalated') {
      setConfirmAction({
        type: 'status',
        complaint: selectedComplaint,
        status: draftStatus,
        priority: draftPriority,
        title: `Mark Complaint as ${draftStatus}?`,
        message: `Are you sure you want to update ${selectedComplaint.complaintId} to "${draftStatus}"?`,
        tone: draftStatus === 'Escalated' ? 'danger' : 'primary',
      })
      return
    }

    executeStatusUpdate(selectedComplaint, draftStatus, draftPriority)
  }

  const clearFilters = () => {
    setSearch('')
    setStatusFilter('All Statuses')
    setCategoryFilter('All Categories')
    setWardFilter('All Wards')
    setPriorityFilter('All Priorities')
  }

  const isFiltering =
    search !== '' ||
    statusFilter !== 'All Statuses' ||
    categoryFilter !== 'All Categories' ||
    wardFilter !== 'All Wards' ||
    priorityFilter !== 'All Priorities'

  return (
    <div className="space-y-6 p-4 sm:space-y-8 sm:p-6 lg:p-8">
      <header>
        <h1 className="text-2xl font-bold text-primary-ink sm:text-3xl">
          Complaint Management
        </h1>
        <p className="mt-1 text-sm text-gray-600 sm:text-base">
          Inspect citizen waste reports, review incoming complaints, and update resolution statuses.
        </p>
      </header>

      {feedback.message && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-700'
              : 'border-primary/20 bg-primary-light/70 text-primary-ink'
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback({ type: '', message: '' })}
            aria-label="Dismiss message"
            className="rounded p-1 hover:bg-black/5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 sm:gap-6">
        <SummaryCard
          label="Total Complaints"
          value={loading ? '...' : stats.total}
          icon={<ClipboardList className="h-6 w-6" />}
          accent="primary"
        />
        <SummaryCard
          label="Newly Submitted"
          value={loading ? '...' : stats.submitted}
          icon={<MessageSquareWarning className="h-6 w-6" />}
          accent="amber"
        />
        <SummaryCard
          label="Active / In Progress"
          value={loading ? '...' : stats.inProgress}
          icon={<Clock className="h-6 w-6" />}
          accent="blue"
        />
        <SummaryCard
          label="Resolved"
          value={loading ? '...' : stats.resolved}
          icon={<CheckCircle2 className="h-6 w-6" />}
          accent="primary"
        />
      </section>

      <section className="rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="border-b border-gray-100 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-primary-ink">
              <SlidersHorizontal className="h-4 w-4 text-primary" />
              Search &amp; Filter Complaints
            </div>
            {isFiltering && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-semibold text-primary hover:text-primary-dark"
              >
                Clear filters
              </button>
            )}
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
            <div className="relative md:col-span-2 xl:col-span-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by ID, citizen name, or locality..."
                aria-label="Search complaints"
                className="block w-full rounded-lg border border-gray-200 bg-white py-2.5 pr-3.5 pl-10 text-sm text-gray-800 shadow-sm outline-none placeholder:text-gray-400 focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <FilterSelect
              label="Status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={STATUS_OPTIONS}
            />
            <FilterSelect
              label="Category"
              value={categoryFilter}
              onChange={setCategoryFilter}
              options={categoryOptions}
            />
            <FilterSelect
              label="Ward"
              value={wardFilter}
              onChange={setWardFilter}
              options={wardOptions}
            />
            <FilterSelect
              label="Priority"
              value={priorityFilter}
              onChange={setPriorityFilter}
              options={PRIORITY_OPTIONS}
            />
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <LoaderCircle className="h-8 w-8 animate-spin text-primary" />
            <p className="mt-3 text-sm text-gray-500">Loading complaints...</p>
          </div>
        ) : error ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-red-600">{error}</p>
            <button
              type="button"
              onClick={fetchComplaints}
              className="mt-4 rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
            >
              Try Again
            </button>
          </div>
        ) : paginatedComplaints.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-light text-primary-dark">
              <MessageSquareWarning className="h-6 w-6" />
            </span>
            <h2 className="mt-4 text-lg font-bold text-primary-ink">
              No complaints found
            </h2>
            <p className="mt-1 max-w-sm text-sm text-gray-500">
              {isFiltering
                ? 'No complaints match your selected filters.'
                : 'No citizen complaints have been reported yet.'}
            </p>
            {isFiltering && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 rounded-lg border border-primary/30 px-4 py-2 text-sm font-semibold text-primary-dark hover:bg-primary-light"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto px-6">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-100 text-xs tracking-wider text-gray-500 uppercase">
                    <th className="py-3.5 pr-4 font-semibold">Complaint ID</th>
                    <th className="py-3.5 pr-4 font-semibold">Citizen</th>
                    <th className="py-3.5 pr-4 font-semibold">Category</th>
                    <th className="py-3.5 pr-4 font-semibold">Locality / Ward</th>
                    <th className="py-3.5 pr-4 font-semibold">Priority</th>
                    <th className="py-3.5 pr-4 font-semibold">Status</th>
                    <th className="py-3.5 pr-4 font-semibold">Submitted</th>
                    <th className="py-3.5 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {paginatedComplaints.map((complaint) => (
                    <tr key={complaint._id} className="text-gray-700 hover:bg-gray-50/60">
                      <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-primary-ink">
                        {complaint.complaintId}
                      </td>
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-primary-ink">
                          {complaint.citizen?.fullName || 'Citizen'}
                        </p>
                        <p className="text-xs text-gray-500">
                          {complaint.citizen?.phone || complaint.citizen?.email || '—'}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4">{complaint.category}</td>
                      <td className="py-3.5 pr-4">
                        <p>{complaint.location?.locality || '—'}</p>
                        <p className="text-xs text-gray-500">
                          {complaint.location?.ward || '—'}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4">
                        <AdminPriorityBadge priority={complaint.priority} />
                      </td>
                      <td className="py-3.5 pr-4">
                        <AdminStatusBadge status={complaint.status} />
                      </td>
                      <td className="py-3.5 pr-4 text-xs whitespace-nowrap text-gray-500">
                        {formatDateTime(complaint.createdAt)}
                      </td>
                      <td className="py-3.5">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openComplaintDetails(complaint)}
                            className="inline-flex items-center gap-1 rounded-lg border border-primary/30 px-2.5 py-1.5 text-xs font-semibold text-primary-dark transition-colors hover:bg-primary-light"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View / Update
                          </button>
                          {complaint.status === 'Submitted' && (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmAction({
                                  type: 'review',
                                  complaint,
                                  title: 'Review Complaint?',
                                  message: `Move complaint ${complaint.complaintId} from Submitted to Under Review?`,
                                  tone: 'primary',
                                })
                              }
                              className="rounded-lg bg-primary px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-primary-dark"
                            >
                              Review
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              currentPage={currentPage}
              totalItems={filteredComplaints.length}
              pageSize={PAGE_SIZE}
              onPageChange={setCurrentPage}
            />
          </>
        )}
      </section>

      {selectedComplaint && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="complaint-modal-title"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-gray-100 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-primary-light px-2.5 py-1 font-mono text-xs font-semibold text-primary-dark">
                    {selectedComplaint.complaintId}
                  </span>
                  <AdminStatusBadge status={selectedComplaint.status} />
                  <AdminPriorityBadge priority={selectedComplaint.priority} />
                </div>
                <h2
                  id="complaint-modal-title"
                  className="mt-2 text-xl font-bold text-primary-ink"
                >
                  {selectedComplaint.category}
                </h2>
                <p className="mt-0.5 text-xs text-gray-500">
                  Submitted on {formatDateTime(selectedComplaint.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedComplaint(null)}
                aria-label="Close complaint details"
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                <h3 className="text-xs font-semibold tracking-wider text-gray-500 uppercase">
                  Description
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-line text-gray-700">
                  {selectedComplaint.description}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                  <h3 className="text-xs font-semibold tracking-wider text-gray-500 uppercase">
                    Citizen Information
                  </h3>
                  <div className="mt-2 space-y-1.5 text-sm text-gray-700">
                    <p className="flex items-center gap-2 font-semibold text-primary-ink">
                      <User className="h-4 w-4 text-primary" />
                      {selectedComplaint.citizen?.fullName || 'Not available'}
                    </p>
                    <p className="flex items-center gap-2 text-xs">
                      <Mail className="h-3.5 w-3.5 text-gray-400" />
                      {selectedComplaint.citizen?.email || '—'}
                    </p>
                    <p className="flex items-center gap-2 text-xs">
                      <Phone className="h-3.5 w-3.5 text-gray-400" />
                      {selectedComplaint.citizen?.phone || '—'}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                  <h3 className="text-xs font-semibold tracking-wider text-gray-500 uppercase">
                    Location Details
                  </h3>
                  <div className="mt-2 space-y-1 text-xs text-gray-700">
                    <p className="flex items-start gap-2 text-sm font-medium text-primary-ink">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span>
                        {selectedComplaint.location?.address || 'No street address'}
                      </span>
                    </p>
                    <p>
                      <span className="font-semibold">Locality:</span>{' '}
                      {selectedComplaint.location?.locality || '—'}
                    </p>
                    <p>
                      <span className="font-semibold">Ward / City:</span>{' '}
                      {[
                        selectedComplaint.location?.ward,
                        selectedComplaint.location?.city,
                      ]
                        .filter(Boolean)
                        .join(', ') || '—'}
                    </p>
                  </div>
                </div>
              </div>

              {selectedComplaint.photo && (
                <div>
                  <h3 className="mb-2 text-xs font-semibold tracking-wider text-gray-500 uppercase">
                    Attached Photo
                  </h3>
                  <img
                    src={selectedComplaint.photo}
                    alt={`Complaint ${selectedComplaint.complaintId}`}
                    className="max-h-64 w-full rounded-xl border border-gray-200 object-cover"
                  />
                </div>
              )}

              <div className="rounded-xl border border-primary/15 bg-primary-light/30 p-4">
                <h3 className="text-sm font-bold text-primary-ink">
                  Review &amp; Status Controls
                </h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-700">
                      Status
                    </label>
                    <select
                      value={draftStatus}
                      onChange={(e) => setDraftStatus(e.target.value)}
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    >
                      {UPDATE_STATUS_OPTIONS.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-700">
                      Priority
                    </label>
                    <select
                      value={draftPriority}
                      onChange={(e) => setDraftPriority(e.target.value)}
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    >
                      {UPDATE_PRIORITY_OPTIONS.map((priority) => (
                        <option key={priority} value={priority}>
                          {priority}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5">
                  {selectedComplaint.status === 'Submitted' && (
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => executeReviewComplaint(selectedComplaint)}
                      className="rounded-lg border border-primary bg-white px-4 py-2 text-xs font-semibold text-primary-dark hover:bg-primary-light disabled:opacity-60"
                    >
                      Mark Under Review
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={updating}
                    onClick={handleSaveStatusUpdate}
                    className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary-dark disabled:opacity-60"
                  >
                    {updating && <LoaderCircle className="h-3.5 w-3.5 animate-spin" />}
                    Save Changes
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction?.title || ''}
        message={confirmAction?.message || ''}
        confirmLabel="Confirm"
        tone={confirmAction?.tone || 'primary'}
        isSubmitting={updating}
        onConfirm={() => {
          if (!confirmAction) return
          if (confirmAction.type === 'review') {
            executeReviewComplaint(confirmAction.complaint)
          } else {
            executeStatusUpdate(
              confirmAction.complaint,
              confirmAction.status,
              confirmAction.priority
            )
          }
        }}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  )
}

export default ComplaintManagement
