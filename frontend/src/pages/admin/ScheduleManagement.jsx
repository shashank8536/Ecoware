import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Ban,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import FilterSelect from '../../components/citizen/FilterSelect'
import SummaryCard from '../../components/dashboard/SummaryCard'
import { AdminStatusBadge } from '../../components/admin/AdminBadges'
import ConfirmDialog from '../../components/admin/ConfirmDialog'
import Pagination from '../../components/admin/Pagination'
import { adminAPI, scheduleAPI } from '../../services/api'

const PAGE_SIZE = 8

const STATUS_OPTIONS = [
  'All Statuses',
  'Scheduled',
  'In Progress',
  'Completed',
  'Cancelled',
]

const WASTE_TYPE_OPTIONS = [
  'General Waste',
  'Organic / Wet Waste',
  'Recyclable / Dry Waste',
  'Hazardous Waste',
  'E-Waste',
]

const emptyScheduleForm = {
  title: '',
  locality: '',
  ward: '',
  city: 'Bengaluru',
  wasteType: 'General Waste',
  collectionDate: '',
  startTime: '07:00',
  endTime: '10:00',
  assignedStaff: '',
  instructions: '',
  status: 'Scheduled',
}

function toDateInputValue(value) {
  if (!value) return ''
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return ''
  return parsed.toISOString().slice(0, 10)
}

function formatDate(value) {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function ScheduleManagement() {
  const [schedules, setSchedules] = useState([])
  const [staffList, setStaffList] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState({ type: '', message: '' })

  const [search, setSearch] = useState('')
  const [localityFilter, setLocalityFilter] = useState('All Localities')
  const [wardFilter, setWardFilter] = useState('All Wards')
  const [dateFilter, setDateFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('All Statuses')
  const [currentPage, setCurrentPage] = useState(1)

  const [modalMode, setModalMode] = useState(null) // 'create' | 'edit' | null
  const [editingScheduleId, setEditingScheduleId] = useState(null)
  const [formValues, setFormValues] = useState(emptyScheduleForm)
  const [formErrors, setFormErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)

  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelling, setCancelling] = useState(false)

  const showFeedback = (type, message) => {
    setFeedback({ type, message })
    setTimeout(() => {
      setFeedback((prev) => (prev.message === message ? { type: '', message: '' } : prev))
    }, 5000)
  }

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const [schedulesRes, staffRes] = await Promise.all([
        scheduleAPI.getAllSchedules(),
        adminAPI.getAllStaff(),
      ])

      if (!schedulesRes.success) {
        throw new Error(schedulesRes.message || 'Unable to fetch schedules.')
      }

      setSchedules(schedulesRes.schedules || [])
      setStaffList(staffRes.staff || [])
    } catch (err) {
      setError(err.message || 'Failed to load collection schedules.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const activeStaff = useMemo(
    () => staffList.filter((member) => member.isActive),
    [staffList]
  )

  const localityOptions = useMemo(() => {
    const items = [...new Set(schedules.map((s) => s.locality).filter(Boolean))]
    return ['All Localities', ...items]
  }, [schedules])

  const wardOptions = useMemo(() => {
    const items = [...new Set(schedules.map((s) => s.ward).filter(Boolean))]
    return ['All Wards', ...items]
  }, [schedules])

  const filteredSchedules = useMemo(() => {
    const query = search.trim().toLowerCase()
    return schedules.filter((schedule) => {
      const matchesSearch =
        !query ||
        (schedule.title || '').toLowerCase().includes(query) ||
        (schedule.locality || '').toLowerCase().includes(query) ||
        (schedule.assignedStaff?.fullName || '').toLowerCase().includes(query)

      const matchesLocality =
        localityFilter === 'All Localities' || schedule.locality === localityFilter
      const matchesWard = wardFilter === 'All Wards' || schedule.ward === wardFilter
      const matchesDate =
        !dateFilter || toDateInputValue(schedule.collectionDate) === dateFilter
      const matchesStatus =
        statusFilter === 'All Statuses' || schedule.status === statusFilter

      return (
        matchesSearch &&
        matchesLocality &&
        matchesWard &&
        matchesDate &&
        matchesStatus
      )
    })
  }, [schedules, search, localityFilter, wardFilter, dateFilter, statusFilter])

  useEffect(() => {
    setCurrentPage(1)
  }, [search, localityFilter, wardFilter, dateFilter, statusFilter])

  const paginatedSchedules = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return filteredSchedules.slice(start, start + PAGE_SIZE)
  }, [filteredSchedules, currentPage])

  const stats = useMemo(() => {
    return {
      total: schedules.length,
      scheduled: schedules.filter((s) => s.status === 'Scheduled').length,
      completed: schedules.filter((s) => s.status === 'Completed').length,
      cancelled: schedules.filter((s) => s.status === 'Cancelled').length,
    }
  }, [schedules])

  const openCreateModal = () => {
    setModalMode('create')
    setEditingScheduleId(null)
    setFormValues(emptyScheduleForm)
    setFormErrors({})
    setSubmitError('')
  }

  const openEditModal = (schedule) => {
    setModalMode('edit')
    setEditingScheduleId(schedule._id)
    setFormValues({
      title: schedule.title || '',
      locality: schedule.locality || '',
      ward: schedule.ward || '',
      city: schedule.city || 'Bengaluru',
      wasteType: schedule.wasteType || 'General Waste',
      collectionDate: toDateInputValue(schedule.collectionDate),
      startTime: schedule.startTime || '',
      endTime: schedule.endTime || '',
      assignedStaff: schedule.assignedStaff?._id || '',
      instructions: schedule.instructions || '',
      status: schedule.status || 'Scheduled',
    })
    setFormErrors({})
    setSubmitError('')
  }

  const handleFormChange = (event) => {
    const { name, value } = event.target
    setFormValues((prev) => ({ ...prev, [name]: value }))
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: '' }))
    }
    setSubmitError('')
  }

  const validateScheduleForm = (values) => {
    const errors = {}
    if (!values.title.trim()) errors.title = 'Schedule title is required.'
    if (!values.locality.trim()) errors.locality = 'Locality is required.'
    if (!values.ward.trim()) errors.ward = 'Ward is required.'
    if (!values.city.trim()) errors.city = 'City is required.'
    if (!values.collectionDate) errors.collectionDate = 'Collection date is required.'
    if (!values.startTime) errors.startTime = 'Start time is required.'
    if (!values.endTime) errors.endTime = 'End time is required.'
    if (values.startTime && values.endTime && values.endTime <= values.startTime) {
      errors.endTime = 'End time must be after start time.'
    }
    return errors
  }

  const handleSaveSchedule = async (event) => {
    event.preventDefault()
    setSubmitError('')

    const errors = validateScheduleForm(formValues)
    setFormErrors(errors)
    if (Object.keys(errors).length > 0) return

    try {
      setSaving(true)

      const payload = {
        title: formValues.title.trim(),
        locality: formValues.locality.trim(),
        ward: formValues.ward.trim(),
        city: formValues.city.trim(),
        wasteType: formValues.wasteType,
        collectionDate: formValues.collectionDate,
        startTime: formValues.startTime,
        endTime: formValues.endTime,
        assignedStaff: formValues.assignedStaff || null,
        instructions: formValues.instructions.trim(),
      }

      if (modalMode === 'edit') {
        payload.status = formValues.status
        const response = await scheduleAPI.updateSchedule(editingScheduleId, payload)
        if (!response.success) {
          throw new Error(response.message || 'Failed to update schedule.')
        }
        showFeedback('success', response.message || 'Schedule updated successfully.')
      } else {
        const response = await scheduleAPI.createSchedule(payload)
        if (!response.success) {
          throw new Error(response.message || 'Failed to create schedule.')
        }
        showFeedback('success', response.message || 'Collection schedule created.')
      }

      setModalMode(null)
      await fetchData()
    } catch (err) {
      setSubmitError(err.message || 'Failed to save collection schedule.')
    } finally {
      setSaving(false)
    }
  }

  const handleCancelSchedule = async () => {
    if (!cancelTarget) return

    try {
      setCancelling(true)
      const response = await scheduleAPI.cancelSchedule(cancelTarget._id)
      if (!response.success) {
        throw new Error(response.message || 'Failed to cancel schedule.')
      }

      setCancelTarget(null)
      await fetchData()
      showFeedback('success', response.message || 'Schedule cancelled successfully.')
    } catch (err) {
      showFeedback('error', err.message || 'Could not cancel schedule.')
      setCancelTarget(null)
    } finally {
      setCancelling(false)
    }
  }

  const clearFilters = () => {
    setSearch('')
    setLocalityFilter('All Localities')
    setWardFilter('All Wards')
    setDateFilter('')
    setStatusFilter('All Statuses')
  }

  const isFiltering =
    search !== '' ||
    localityFilter !== 'All Localities' ||
    wardFilter !== 'All Wards' ||
    dateFilter !== '' ||
    statusFilter !== 'All Statuses'

  return (
    <div className="space-y-6 p-4 sm:space-y-8 sm:p-6 lg:p-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-primary-ink sm:text-3xl">
            Collection Schedule Management
          </h1>
          <p className="mt-1 text-sm text-gray-600 sm:text-base">
            Create, edit, assign staff, and manage ward-wise waste collection schedules.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-dark"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Schedule
        </button>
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
          label="Total Schedules"
          value={loading ? '...' : stats.total}
          icon={<CalendarDays className="h-6 w-6" />}
          accent="primary"
        />
        <SummaryCard
          label="Scheduled"
          value={loading ? '...' : stats.scheduled}
          icon={<CalendarClock className="h-6 w-6" />}
          accent="blue"
        />
        <SummaryCard
          label="Completed"
          value={loading ? '...' : stats.completed}
          icon={<CheckCircle2 className="h-6 w-6" />}
          accent="primary"
        />
        <SummaryCard
          label="Cancelled"
          value={loading ? '...' : stats.cancelled}
          icon={<Ban className="h-6 w-6" />}
          accent="amber"
        />
      </section>

      <section className="rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="border-b border-gray-100 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-primary-ink">
              <SlidersHorizontal className="h-4 w-4 text-primary" />
              Search &amp; Filter Schedules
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
                placeholder="Search by title, locality, or staff..."
                aria-label="Search schedules"
                className="block w-full rounded-lg border border-gray-200 bg-white py-2.5 pr-3.5 pl-10 text-sm text-gray-800 shadow-sm outline-none placeholder:text-gray-400 focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <FilterSelect
              label="Locality"
              value={localityFilter}
              onChange={setLocalityFilter}
              options={localityOptions}
            />

            <FilterSelect
              label="Ward"
              value={wardFilter}
              onChange={setWardFilter}
              options={wardOptions}
            />

            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter by collection date"
              className="block w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-medium text-gray-700 shadow-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />

            <FilterSelect
              label="Status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={STATUS_OPTIONS}
            />
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <LoaderCircle className="h-8 w-8 animate-spin text-primary" />
            <p className="mt-3 text-sm text-gray-500">Loading collection schedules...</p>
          </div>
        ) : error ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-red-600">{error}</p>
            <button
              type="button"
              onClick={fetchData}
              className="mt-4 rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
            >
              Try Again
            </button>
          </div>
        ) : paginatedSchedules.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-light text-primary-dark">
              <CalendarClock className="h-6 w-6" />
            </span>
            <h2 className="mt-4 text-lg font-bold text-primary-ink">
              No schedules found
            </h2>
            <p className="mt-1 max-w-sm text-sm text-gray-500">
              {isFiltering
                ? 'No collection schedules match your selected filters.'
                : 'Create your first waste collection schedule to coordinate pickups.'}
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
              <table className="w-full min-w-[920px] text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-100 text-xs tracking-wider text-gray-500 uppercase">
                    <th className="py-3.5 pr-4 font-semibold">Schedule</th>
                    <th className="py-3.5 pr-4 font-semibold">Area / Ward</th>
                    <th className="py-3.5 pr-4 font-semibold">Date &amp; Time</th>
                    <th className="py-3.5 pr-4 font-semibold">Assigned Staff</th>
                    <th className="py-3.5 pr-4 font-semibold">Status</th>
                    <th className="py-3.5 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {paginatedSchedules.map((schedule) => (
                    <tr key={schedule._id} className="text-gray-700 hover:bg-gray-50/60">
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-primary-ink">{schedule.title}</p>
                        <p className="text-xs text-gray-500">
                          {schedule.wasteType || 'General Waste'}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4">
                        <p>{schedule.locality}</p>
                        <p className="text-xs text-gray-500">
                          {schedule.ward} · {schedule.city}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4 whitespace-nowrap">
                        <p className="font-medium text-primary-ink">
                          {formatDate(schedule.collectionDate)}
                        </p>
                        <p className="flex items-center gap-1 text-xs text-gray-500">
                          <Clock className="h-3 w-3 text-primary" />
                          {schedule.startTime} – {schedule.endTime}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4">
                        {schedule.assignedStaff ? (
                          <div>
                            <p className="font-medium text-primary-ink">
                              {schedule.assignedStaff.fullName}
                            </p>
                            <p className="text-xs text-gray-500">
                              {schedule.assignedStaff.staffId || 'STAFF'}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">Unassigned</span>
                        )}
                      </td>
                      <td className="py-3.5 pr-4">
                        <AdminStatusBadge status={schedule.status} />
                      </td>
                      <td className="py-3.5">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(schedule)}
                            className="inline-flex items-center gap-1 rounded-lg border border-primary/30 px-2.5 py-1.5 text-xs font-semibold text-primary-dark transition-colors hover:bg-primary-light"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          {schedule.status !== 'Cancelled' &&
                            schedule.status !== 'Completed' && (
                              <button
                                type="button"
                                onClick={() => setCancelTarget(schedule)}
                                className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50"
                              >
                                Cancel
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
              totalItems={filteredSchedules.length}
              pageSize={PAGE_SIZE}
              onPageChange={setCurrentPage}
            />
          </>
        )}
      </section>

      {modalMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="schedule-modal-title"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-gray-100 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4">
              <div>
                <h2 id="schedule-modal-title" className="text-lg font-bold text-primary-ink">
                  {modalMode === 'edit'
                    ? 'Edit Collection Schedule'
                    : 'Create Collection Schedule'}
                </h2>
                <p className="text-xs text-gray-500">
                  Set ward coverage, timing window, waste type, and assigned staff.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSchedule} className="mt-5 space-y-4" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Schedule Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="title"
                    value={formValues.title}
                    onChange={handleFormChange}
                    placeholder="e.g. Morning Wet Waste Pickup"
                    className="w-full rounded-lg border border-gray-200 px-3.5 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                  {formErrors.title && (
                    <p className="mt-1 text-xs text-red-600">{formErrors.title}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Locality <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="locality"
                    value={formValues.locality}
                    onChange={handleFormChange}
                    placeholder="e.g. Lotus Avenue"
                    className="w-full rounded-lg border border-gray-200 px-3.5 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                  {formErrors.locality && (
                    <p className="mt-1 text-xs text-red-600">{formErrors.locality}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Ward <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="ward"
                    value={formValues.ward}
                    onChange={handleFormChange}
                    placeholder="e.g. Ward 8"
                    className="w-full rounded-lg border border-gray-200 px-3.5 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                  {formErrors.ward && (
                    <p className="mt-1 text-xs text-red-600">{formErrors.ward}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    City <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="city"
                    value={formValues.city}
                    onChange={handleFormChange}
                    className="w-full rounded-lg border border-gray-200 px-3.5 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                  {formErrors.city && (
                    <p className="mt-1 text-xs text-red-600">{formErrors.city}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Waste Type
                  </label>
                  <select
                    name="wasteType"
                    value={formValues.wasteType}
                    onChange={handleFormChange}
                    className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  >
                    {WASTE_TYPE_OPTIONS.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Collection Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    name="collectionDate"
                    value={formValues.collectionDate}
                    onChange={handleFormChange}
                    className="w-full rounded-lg border border-gray-200 px-3.5 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                  {formErrors.collectionDate && (
                    <p className="mt-1 text-xs text-red-600">
                      {formErrors.collectionDate}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Start Time <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="time"
                      name="startTime"
                      value={formValues.startTime}
                      onChange={handleFormChange}
                      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                    {formErrors.startTime && (
                      <p className="mt-1 text-xs text-red-600">{formErrors.startTime}</p>
                    )}
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      End Time <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="time"
                      name="endTime"
                      value={formValues.endTime}
                      onChange={handleFormChange}
                      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                    {formErrors.endTime && (
                      <p className="mt-1 text-xs text-red-600">{formErrors.endTime}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Assign Active Staff (Optional)
                  </label>
                  <select
                    name="assignedStaff"
                    value={formValues.assignedStaff}
                    onChange={handleFormChange}
                    className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="">Unassigned</option>
                    {activeStaff.map((member) => (
                      <option key={member._id} value={member._id}>
                        {member.fullName} ({member.staffId || 'STAFF'} · {member.ward})
                      </option>
                    ))}
                  </select>
                </div>

                {modalMode === 'edit' && (
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Schedule Status
                    </label>
                    <select
                      name="status"
                      value={formValues.status}
                      onChange={handleFormChange}
                      className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    >
                      {['Scheduled', 'In Progress', 'Completed', 'Cancelled'].map(
                        (status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                )}

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Collection Instructions (Optional)
                  </label>
                  <textarea
                    name="instructions"
                    rows={3}
                    value={formValues.instructions}
                    onChange={handleFormChange}
                    placeholder="e.g. Segregate wet and dry waste before 7:00 AM."
                    className="w-full rounded-lg border border-gray-200 px-3.5 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  {submitError}
                </div>
              )}

              <div className="flex flex-col-reverse gap-2.5 border-t border-gray-100 pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalMode(null)}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-70"
                >
                  {saving && <LoaderCircle className="h-4 w-4 animate-spin" />}
                  {saving
                    ? 'Saving...'
                    : modalMode === 'edit'
                      ? 'Save Changes'
                      : 'Create Schedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel Collection Schedule?"
        message={`Are you sure you want to cancel "${cancelTarget?.title}" for ${cancelTarget?.locality} on ${formatDate(cancelTarget?.collectionDate)}?`}
        confirmLabel="Cancel Schedule"
        tone="danger"
        isSubmitting={cancelling}
        onConfirm={handleCancelSchedule}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  )
}

export default ScheduleManagement
