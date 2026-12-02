import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  Link2,
  LoaderCircle,
  Search,
  SlidersHorizontal,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import FilterSelect from '../../components/citizen/FilterSelect'
import SummaryCard from '../../components/dashboard/SummaryCard'
import {
  AdminPriorityBadge,
  AdminStatusBadge,
} from '../../components/admin/AdminBadges'
import Pagination from '../../components/admin/Pagination'
import {
  adminAPI,
  complaintAPI,
  scheduleAPI,
  taskAPI,
} from '../../services/api'

const PAGE_SIZE = 8
const TASK_STATUS_OPTIONS = ['All Statuses', 'Assigned', 'In Progress', 'Completed']

function formatDate(value) {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function TaskAssignment() {
  const [complaints, setComplaints] = useState([])
  const [staffList, setStaffList] = useState([])
  const [tasks, setTasks] = useState([])
  const [schedules, setSchedules] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState({ type: '', message: '' })

  const [taskSearch, setTaskSearch] = useState('')
  const [staffFilter, setStaffFilter] = useState('All Staff')
  const [statusFilter, setStatusFilter] = useState('All Statuses')
  const [wardFilter, setWardFilter] = useState('All Wards')
  const [taskPage, setTaskPage] = useState(1)

  const [assignModalComplaint, setAssignModalComplaint] = useState(null)
  const [selectedStaffId, setSelectedStaffId] = useState('')
  const [selectedScheduleId, setSelectedScheduleId] = useState('')
  const [assignError, setAssignError] = useState('')
  const [submittingAssign, setSubmittingAssign] = useState(false)

  const [linkModalTask, setLinkModalTask] = useState(null)
  const [linkScheduleId, setLinkScheduleId] = useState('')
  const [linkError, setLinkError] = useState('')
  const [submittingLink, setSubmittingLink] = useState(false)

  const showFeedback = (type, message) => {
    setFeedback({ type, message })
    setTimeout(() => {
      setFeedback((prev) => (prev.message === message ? { type: '', message: '' } : prev))
    }, 5000)
  }

  const fetchAllData = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const [complaintsRes, staffRes, tasksRes, schedulesRes] = await Promise.all([
        complaintAPI.getAllComplaints(),
        adminAPI.getAllStaff(),
        taskAPI.getAllTasks(),
        scheduleAPI.getAllSchedules(),
      ])

      setComplaints(complaintsRes.complaints || [])
      setStaffList(staffRes.staff || [])
      setTasks(tasksRes.tasks || [])
      setSchedules(schedulesRes.schedules || [])
    } catch (err) {
      setError(err.message || 'Failed to load task assignment data.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAllData()
  }, [fetchAllData])

  const activeStaff = useMemo(
    () => staffList.filter((member) => member.isActive),
    [staffList]
  )

  const assignedComplaintIds = useMemo(() => {
    return new Set(
      tasks
        .map((task) => task.complaint?._id || task.complaint)
        .filter(Boolean)
    )
  }, [tasks])

  const unassignedComplaints = useMemo(() => {
    return complaints.filter(
      (complaint) =>
        !assignedComplaintIds.has(complaint._id) &&
        complaint.status !== 'Resolved'
    )
  }, [complaints, assignedComplaintIds])

  const staffOptions = useMemo(() => {
    const names = [
      ...new Set(tasks.map((t) => t.assignedTo?.fullName).filter(Boolean)),
    ]
    return ['All Staff', ...names]
  }, [tasks])

  const wardOptions = useMemo(() => {
    const wards = [
      ...new Set(tasks.map((t) => t.complaint?.location?.ward).filter(Boolean)),
    ]
    return ['All Wards', ...wards]
  }, [tasks])

  const filteredTasks = useMemo(() => {
    const query = taskSearch.trim().toLowerCase()
    return tasks.filter((task) => {
      const matchesSearch =
        !query ||
        (task.complaint?.complaintId || '').toLowerCase().includes(query) ||
        (task.complaint?.category || '').toLowerCase().includes(query) ||
        (task.complaint?.location?.locality || '').toLowerCase().includes(query) ||
        (task.assignedTo?.fullName || '').toLowerCase().includes(query)

      const matchesStaff =
        staffFilter === 'All Staff' || task.assignedTo?.fullName === staffFilter
      const matchesStatus =
        statusFilter === 'All Statuses' || task.status === statusFilter
      const matchesWard =
        wardFilter === 'All Wards' || task.complaint?.location?.ward === wardFilter

      return matchesSearch && matchesStaff && matchesStatus && matchesWard
    })
  }, [tasks, taskSearch, staffFilter, statusFilter, wardFilter])

  useEffect(() => {
    setTaskPage(1)
  }, [taskSearch, staffFilter, statusFilter, wardFilter])

  const paginatedTasks = useMemo(() => {
    const start = (taskPage - 1) * PAGE_SIZE
    return filteredTasks.slice(start, start + PAGE_SIZE)
  }, [filteredTasks, taskPage])

  const matchingSchedulesForAssign = useMemo(() => {
    if (!assignModalComplaint || !selectedStaffId) return []
    const complaintLocality = (assignModalComplaint.location?.locality || '')
      .trim()
      .toLowerCase()
    if (!complaintLocality) return []

    return schedules.filter((schedule) => {
      const staffMatch =
        (schedule.assignedStaff?._id || schedule.assignedStaff) === selectedStaffId
      const localityMatch =
        (schedule.locality || '').trim().toLowerCase() === complaintLocality
      return schedule.status !== 'Cancelled' && staffMatch && localityMatch
    })
  }, [assignModalComplaint, selectedStaffId, schedules])

  const matchingSchedulesForLink = useMemo(() => {
    if (!linkModalTask) return []
    const taskStaffId = linkModalTask.assignedTo?._id || linkModalTask.assignedTo
    const complaintLocality = (linkModalTask.complaint?.location?.locality || '')
      .trim()
      .toLowerCase()
    if (!taskStaffId || !complaintLocality) return []

    return schedules.filter((schedule) => {
      const staffMatch =
        (schedule.assignedStaff?._id || schedule.assignedStaff) === taskStaffId
      const localityMatch =
        (schedule.locality || '').trim().toLowerCase() === complaintLocality
      return schedule.status !== 'Cancelled' && staffMatch && localityMatch
    })
  }, [linkModalTask, schedules])

  const openAssignModal = (complaint) => {
    setAssignModalComplaint(complaint)
    setSelectedStaffId('')
    setSelectedScheduleId('')
    setAssignError('')
  }

  const handleAssignSubmit = async (event) => {
    event.preventDefault()
    if (!assignModalComplaint) return
    if (!selectedStaffId) {
      setAssignError('Please select an active staff member.')
      return
    }

    try {
      setSubmittingAssign(true)
      setAssignError('')

      const payload = {
        complaintId: assignModalComplaint._id,
        staffId: selectedStaffId,
      }
      if (selectedScheduleId) {
        payload.scheduleId = selectedScheduleId
      }

      const response = await taskAPI.assignTask(payload)
      if (!response.success) {
        throw new Error(response.message || 'Failed to assign task.')
      }

      await fetchAllData()
      showFeedback(
        'success',
        `Complaint ${assignModalComplaint.complaintId} assigned successfully.`
      )
      setAssignModalComplaint(null)
    } catch (err) {
      setAssignError(err.message || 'Could not assign task.')
    } finally {
      setSubmittingAssign(false)
    }
  }

  const openLinkModal = (task) => {
    setLinkModalTask(task)
    setLinkScheduleId('')
    setLinkError('')
  }

  const handleLinkSubmit = async (event) => {
    event.preventDefault()
    if (!linkModalTask) return
    if (!linkScheduleId) {
      setLinkError('Please select a collection schedule to link.')
      return
    }

    try {
      setSubmittingLink(true)
      setLinkError('')

      const response = await taskAPI.linkSchedule(linkModalTask._id, linkScheduleId)
      if (!response.success) {
        throw new Error(response.message || 'Failed to link schedule.')
      }

      await fetchAllData()
      showFeedback(
        'success',
        `Task for ${linkModalTask.complaint?.complaintId || 'complaint'} linked to schedule.`
      )
      setLinkModalTask(null)
    } catch (err) {
      setLinkError(err.message || 'Could not link task to schedule.')
    } finally {
      setSubmittingLink(false)
    }
  }

  const clearTaskFilters = () => {
    setTaskSearch('')
    setStaffFilter('All Staff')
    setStatusFilter('All Statuses')
    setWardFilter('All Wards')
  }

  const isFilteringTasks =
    taskSearch !== '' ||
    staffFilter !== 'All Staff' ||
    statusFilter !== 'All Statuses' ||
    wardFilter !== 'All Wards'

  const completedTasksCount = tasks.filter((t) => t.status === 'Completed').length

  return (
    <div className="space-y-6 p-4 sm:space-y-8 sm:p-6 lg:p-8">
      <header>
        <h1 className="text-2xl font-bold text-primary-ink sm:text-3xl">
          Task Assignment
        </h1>
        <p className="mt-1 text-sm text-gray-600 sm:text-base">
          Assign pending complaints to available staff members and link tasks to collection schedules.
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
          label="Unassigned Complaints"
          value={loading ? '...' : unassignedComplaints.length}
          icon={<UserPlus className="h-6 w-6" />}
          accent="amber"
        />
        <SummaryCard
          label="Available Active Staff"
          value={loading ? '...' : activeStaff.length}
          icon={<Users className="h-6 w-6" />}
          accent="primary"
        />
        <SummaryCard
          label="Total Assigned Tasks"
          value={loading ? '...' : tasks.length}
          icon={<ClipboardCheck className="h-6 w-6" />}
          accent="blue"
        />
        <SummaryCard
          label="Completed Tasks"
          value={loading ? '...' : completedTasksCount}
          icon={<CheckCircle2 className="h-6 w-6" />}
          accent="primary"
        />
      </section>

      {loading ? (
        <section className="flex flex-col items-center justify-center rounded-2xl border border-gray-100 bg-white p-12 text-center shadow-sm">
          <LoaderCircle className="h-8 w-8 animate-spin text-primary" />
          <p className="mt-3 text-sm text-gray-500">
            Loading complaints, active staff, and tasks...
          </p>
        </section>
      ) : error ? (
        <section className="rounded-2xl border border-red-200 bg-white p-10 text-center shadow-sm">
          <p className="text-sm font-medium text-red-600">{error}</p>
          <button
            type="button"
            onClick={fetchAllData}
            className="mt-4 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
          >
            Try Again
          </button>
        </section>
      ) : (
        <>
          <section className="grid gap-6 xl:grid-cols-3">
            <article className="rounded-2xl border border-gray-100 bg-white shadow-sm xl:col-span-2">
              <div className="border-b border-gray-100 p-6">
                <h2 className="text-lg font-bold text-primary-ink">
                  Unassigned Complaints
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Complaints ready to be dispatched to an active field staff member.
                </p>
              </div>

              {unassignedComplaints.length === 0 ? (
                <div className="px-6 py-12 text-center">
                  <CheckCircle2 className="mx-auto h-8 w-8 text-primary" />
                  <p className="mt-3 text-sm font-semibold text-primary-ink">
                    All pending complaints are assigned
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    New citizen reports will appear here automatically.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto px-6 pb-4">
                  <table className="w-full min-w-[660px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-gray-100 text-xs tracking-wider text-gray-500 uppercase">
                        <th className="py-3 pr-4 font-semibold">Complaint</th>
                        <th className="py-3 pr-4 font-semibold">Locality / Ward</th>
                        <th className="py-3 pr-4 font-semibold">Priority</th>
                        <th className="py-3 pr-4 font-semibold">Status</th>
                        <th className="py-3 font-semibold">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {unassignedComplaints.map((complaint) => (
                        <tr key={complaint._id} className="text-gray-700">
                          <td className="py-3.5 pr-4">
                            <p className="font-mono text-xs font-semibold text-primary-ink">
                              {complaint.complaintId}
                            </p>
                            <p className="text-xs text-gray-600">{complaint.category}</p>
                          </td>
                          <td className="py-3.5 pr-4">
                            <p className="text-sm">{complaint.location?.locality || '—'}</p>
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
                          <td className="py-3.5">
                            <button
                              type="button"
                              disabled={activeStaff.length === 0}
                              onClick={() => openAssignModal(complaint)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <UserPlus className="h-3.5 w-3.5" />
                              Assign Staff
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </article>

            <article className="rounded-2xl border border-gray-100 bg-white shadow-sm">
              <div className="border-b border-gray-100 p-6">
                <h2 className="text-lg font-bold text-primary-ink">
                  Available Active Staff
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {activeStaff.length} staff members currently active for dispatch.
                </p>
              </div>

              {activeStaff.length === 0 ? (
                <div className="px-6 py-12 text-center text-sm text-gray-500">
                  No active staff members available.
                </div>
              ) : (
                <ul className="max-h-96 divide-y divide-gray-100 overflow-y-auto p-6">
                  {activeStaff.map((member) => (
                    <li key={member._id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-primary-ink">
                            {member.fullName}
                          </p>
                          <p className="text-xs text-gray-500">
                            {member.staffId || 'STAFF'} · {member.ward || 'No ward'}
                          </p>
                        </div>
                        <span className="rounded-full bg-primary-light px-2 py-0.5 text-[11px] font-semibold text-primary-dark">
                          Active
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          </section>

          <section className="rounded-2xl border border-gray-100 bg-white shadow-sm">
            <div className="border-b border-gray-100 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-primary-ink">
                    Assigned Tasks
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Track field progress and optionally connect tasks to collection schedules.
                  </p>
                </div>
                {isFilteringTasks && (
                  <button
                    type="button"
                    onClick={clearTaskFilters}
                    className="text-xs font-semibold text-primary hover:text-primary-dark"
                  >
                    Clear filters
                  </button>
                )}
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_1fr]">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="search"
                    value={taskSearch}
                    onChange={(e) => setTaskSearch(e.target.value)}
                    placeholder="Search by complaint ID, locality, or staff..."
                    aria-label="Search assigned tasks"
                    className="block w-full rounded-lg border border-gray-200 bg-white py-2.5 pr-3.5 pl-10 text-sm text-gray-800 shadow-sm outline-none placeholder:text-gray-400 focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <FilterSelect
                  label="Staff"
                  value={staffFilter}
                  onChange={setStaffFilter}
                  options={staffOptions}
                />

                <FilterSelect
                  label="Status"
                  value={statusFilter}
                  onChange={setStatusFilter}
                  options={TASK_STATUS_OPTIONS}
                />

                <FilterSelect
                  label="Ward"
                  value={wardFilter}
                  onChange={setWardFilter}
                  options={wardOptions}
                />
              </div>
            </div>

            {paginatedTasks.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-12 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-light text-primary-dark">
                  <SlidersHorizontal className="h-6 w-6" />
                </span>
                <h3 className="mt-4 text-lg font-bold text-primary-ink">
                  No assigned tasks found
                </h3>
                <p className="mt-1 max-w-sm text-sm text-gray-500">
                  {isFilteringTasks
                    ? 'No tasks match your selected filters.'
                    : 'Assign a complaint above to create your first field task.'}
                </p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto px-6">
                  <table className="w-full min-w-[920px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-gray-100 text-xs tracking-wider text-gray-500 uppercase">
                        <th className="py-3.5 pr-4 font-semibold">Complaint</th>
                        <th className="py-3.5 pr-4 font-semibold">Location</th>
                        <th className="py-3.5 pr-4 font-semibold">Assigned Staff</th>
                        <th className="py-3.5 pr-4 font-semibold">Linked Schedule</th>
                        <th className="py-3.5 pr-4 font-semibold">Task Status</th>
                        <th className="py-3.5 pr-4 font-semibold">Assigned On</th>
                        <th className="py-3.5 font-semibold">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {paginatedTasks.map((task) => (
                        <tr key={task._id} className="text-gray-700 hover:bg-gray-50/60">
                          <td className="py-3.5 pr-4">
                            <p className="font-mono text-xs font-semibold text-primary-ink">
                              {task.complaint?.complaintId || '—'}
                            </p>
                            <p className="text-xs text-gray-500">
                              {task.complaint?.category || '—'}
                            </p>
                          </td>
                          <td className="py-3.5 pr-4">
                            <p>{task.complaint?.location?.locality || '—'}</p>
                            <p className="text-xs text-gray-500">
                              {task.complaint?.location?.ward || '—'}
                            </p>
                          </td>
                          <td className="py-3.5 pr-4">
                            <p className="font-semibold text-primary-ink">
                              {task.assignedTo?.fullName || '—'}
                            </p>
                            <p className="text-xs text-gray-500">
                              {task.assignedTo?.staffId || '—'}
                            </p>
                          </td>
                          <td className="py-3.5 pr-4">
                            {task.schedule ? (
                              <div>
                                <p className="text-xs font-semibold text-primary-ink">
                                  {task.schedule.title}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {formatDate(task.schedule.collectionDate)} ·{' '}
                                  {task.schedule.startTime}
                                </p>
                              </div>
                            ) : (
                              <span className="text-xs text-gray-400">Not linked</span>
                            )}
                          </td>
                          <td className="py-3.5 pr-4">
                            <AdminStatusBadge status={task.status} />
                          </td>
                          <td className="py-3.5 pr-4 text-xs whitespace-nowrap text-gray-500">
                            {formatDate(task.assignedAt || task.createdAt)}
                          </td>
                          <td className="py-3.5">
                            {!task.schedule ? (
                              <button
                                type="button"
                                onClick={() => openLinkModal(task)}
                                className="inline-flex items-center gap-1 rounded-lg border border-primary/30 px-2.5 py-1.5 text-xs font-semibold text-primary-dark transition-colors hover:bg-primary-light"
                              >
                                <Link2 className="h-3.5 w-3.5" />
                                Link Schedule
                              </button>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-primary-dark">
                                <CalendarPlus className="h-3.5 w-3.5" />
                                Linked
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <Pagination
                  currentPage={taskPage}
                  totalItems={filteredTasks.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={setTaskPage}
                />
              </>
            )}
          </section>
        </>
      )}

      {assignModalComplaint && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="assign-task-title"
        >
          <div className="w-full max-w-lg rounded-2xl border border-gray-100 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-4">
              <div>
                <h2 id="assign-task-title" className="text-lg font-bold text-primary-ink">
                  Assign Complaint to Staff
                </h2>
                <p className="mt-0.5 text-xs text-gray-500">
                  {assignModalComplaint.complaintId} · {assignModalComplaint.category}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAssignModalComplaint(null)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAssignSubmit} className="mt-5 space-y-4">
              <div className="rounded-xl bg-primary-light/40 p-3.5 text-xs text-primary-ink">
                <p>
                  <span className="font-semibold">Location:</span>{' '}
                  {assignModalComplaint.location?.locality || 'Unspecified'} (
                  {assignModalComplaint.location?.ward || 'No ward'})
                </p>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Select Active Staff Member <span className="text-red-500">*</span>
                </label>
                <select
                  value={selectedStaffId}
                  onChange={(e) => {
                    setSelectedStaffId(e.target.value)
                    setSelectedScheduleId('')
                    setAssignError('')
                  }}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                >
                  <option value="">Choose a staff member...</option>
                  {activeStaff.map((member) => (
                    <option key={member._id} value={member._id}>
                      {member.fullName} ({member.staffId || 'STAFF'} · {member.ward})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Link Collection Schedule (Optional)
                </label>
                <select
                  value={selectedScheduleId}
                  onChange={(e) => setSelectedScheduleId(e.target.value)}
                  disabled={!selectedStaffId || matchingSchedulesForAssign.length === 0}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:bg-gray-50 disabled:text-gray-400"
                >
                  <option value="">No schedule linked (assign directly)</option>
                  {matchingSchedulesForAssign.map((schedule) => (
                    <option key={schedule._id} value={schedule._id}>
                      {schedule.title} — {formatDate(schedule.collectionDate)} ({schedule.startTime})
                    </option>
                  ))}
                </select>
                {selectedStaffId && matchingSchedulesForAssign.length === 0 && (
                  <p className="mt-1 text-xs text-gray-500">
                    No active schedules match both this staff member and locality ({assignModalComplaint.location?.locality || 'unspecified'}). You can still assign without linking a schedule.
                  </p>
                )}
              </div>

              {assignError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {assignError}
                </div>
              )}

              <div className="flex flex-col-reverse gap-2.5 border-t border-gray-100 pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={submittingAssign}
                  onClick={() => setAssignModalComplaint(null)}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingAssign}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-70"
                >
                  {submittingAssign && <LoaderCircle className="h-4 w-4 animate-spin" />}
                  {submittingAssign ? 'Assigning...' : 'Assign Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {linkModalTask && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="link-schedule-title"
        >
          <div className="w-full max-w-lg rounded-2xl border border-gray-100 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-4">
              <div>
                <h2 id="link-schedule-title" className="text-lg font-bold text-primary-ink">
                  Link Task to Collection Schedule
                </h2>
                <p className="mt-0.5 text-xs text-gray-500">
                  {linkModalTask.complaint?.complaintId} · Assigned to{' '}
                  {linkModalTask.assignedTo?.fullName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLinkModalTask(null)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleLinkSubmit} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Matching Collection Schedules
                </label>
                {matchingSchedulesForLink.length > 0 ? (
                  <select
                    value={linkScheduleId}
                    onChange={(e) => {
                      setLinkScheduleId(e.target.value)
                      setLinkError('')
                    }}
                    className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="">Select a schedule...</option>
                    {matchingSchedulesForLink.map((schedule) => (
                      <option key={schedule._id} value={schedule._id}>
                        {schedule.title} — {formatDate(schedule.collectionDate)} (
                        {schedule.startTime}–{schedule.endTime})
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-4 text-xs text-gray-600">
                    No active collection schedules match both staff member{' '}
                    <span className="font-semibold">
                      {linkModalTask.assignedTo?.fullName}
                    </span>{' '}
                    and locality{' '}
                    <span className="font-semibold">
                      {linkModalTask.complaint?.location?.locality || 'Unspecified'}
                    </span>
                    . Create or assign a matching schedule first in Collection Schedules.
                  </div>
                )}
              </div>

              {linkError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {linkError}
                </div>
              )}

              <div className="flex flex-col-reverse gap-2.5 border-t border-gray-100 pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={submittingLink}
                  onClick={() => setLinkModalTask(null)}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingLink || matchingSchedulesForLink.length === 0}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-50"
                >
                  {submittingLink && <LoaderCircle className="h-4 w-4 animate-spin" />}
                  {submittingLink ? 'Linking...' : 'Link Schedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default TaskAssignment
