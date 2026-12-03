import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Eye,
  LoaderCircle,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Truck,
  UserCheck,
  UserPlus,
  UserX,
  Users,
  X,
} from 'lucide-react'
import FilterSelect from '../../components/citizen/FilterSelect'
import SummaryCard from '../../components/dashboard/SummaryCard'
import { ActiveStatusBadge } from '../../components/admin/AdminBadges'
import ConfirmDialog from '../../components/admin/ConfirmDialog'
import Pagination from '../../components/admin/Pagination'
import { adminAPI, authAPI } from '../../services/api'

const PAGE_SIZE = 8

const initialStaffForm = {
  fullName: '',
  email: '',
  phone: '',
  password: '',
  designation: 'Waste Collection Staff',
  department: 'Sanitation & Solid Waste Management',
  ward: 'Ward 02',
  assignedVehicle: '',
  shiftTimings: '07:00 AM – 03:30 PM (Mon – Sat)',
  depotBase: 'Central Depot',
  supervisor: 'Field Operations Officer',
}

function formatDate(value) {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function StaffManagement() {
  const [staffList, setStaffList] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState({ type: '', message: '' })

  const [search, setSearch] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('All Departments')
  const [wardFilter, setWardFilter] = useState('All Wards')
  const [statusFilter, setStatusFilter] = useState('All Status')
  const [currentPage, setCurrentPage] = useState(1)

  const [showCreateModal, setShowCreateModal] = useState(false)
  const [formValues, setFormValues] = useState(initialStaffForm)
  const [formErrors, setFormErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [creating, setCreating] = useState(false)

  const [selectedStaff, setSelectedStaff] = useState(null)
  const [confirmTarget, setConfirmTarget] = useState(null)
  const [toggling, setToggling] = useState(false)

  const showFeedback = (type, message) => {
    setFeedback({ type, message })
    setTimeout(() => {
      setFeedback((prev) => (prev.message === message ? { type: '', message: '' } : prev))
    }, 5000)
  }

  const fetchStaff = useCallback(async ({ silent = false } = {}) => {
    try {
      if (!silent) {
        setLoading(true)
      }
      setError('')

      const response = await adminAPI.getAllStaff()
      if (!response.success) {
        throw new Error(response.message || 'Unable to load staff members.')
      }

      setStaffList(response.staff || [])
    } catch (err) {
      if (!silent) {
        setError(err.message || 'Failed to load staff members.')
      } else {
        showFeedback('error', err.message || 'Failed to refresh staff list.')
      }
    } finally {
      if (!silent) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    fetchStaff()
  }, [fetchStaff])

  const departmentOptions = useMemo(() => {
    const items = [...new Set(staffList.map((s) => s.department).filter(Boolean))]
    return ['All Departments', ...items]
  }, [staffList])

  const wardOptions = useMemo(() => {
    const items = [...new Set(staffList.map((s) => s.ward).filter(Boolean))]
    return ['All Wards', ...items]
  }, [staffList])

  const filteredStaff = useMemo(() => {
    const query = search.trim().toLowerCase()
    return staffList.filter((member) => {
      const matchesSearch =
        !query ||
        (member.fullName || '').toLowerCase().includes(query) ||
        (member.email || '').toLowerCase().includes(query) ||
        (member.staffId || '').toLowerCase().includes(query)

      const matchesDepartment =
        departmentFilter === 'All Departments' || member.department === departmentFilter
      const matchesWard = wardFilter === 'All Wards' || member.ward === wardFilter
      const matchesStatus =
        statusFilter === 'All Status' ||
        (statusFilter === 'Active' ? member.isActive : !member.isActive)

      return matchesSearch && matchesDepartment && matchesWard && matchesStatus
    })
  }, [staffList, search, departmentFilter, wardFilter, statusFilter])

  useEffect(() => {
    setCurrentPage(1)
  }, [search, departmentFilter, wardFilter, statusFilter])

  const paginatedStaff = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return filteredStaff.slice(start, start + PAGE_SIZE)
  }, [filteredStaff, currentPage])

  const activeCount = staffList.filter((s) => s.isActive).length
  const inactiveCount = staffList.length - activeCount

  const validateStaffForm = (values) => {
    const errors = {}
    if (!values.fullName.trim() || values.fullName.trim().length < 2) {
      errors.fullName = 'Full name must be at least 2 characters.'
    }
    if (!/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(values.email.trim())) {
      errors.email = 'Enter a valid email address.'
    }
    const digits = values.phone.replace(/[^\d]/g, '')
    if (digits.length < 10) {
      errors.phone = 'Phone number must contain at least 10 digits.'
    }
    if (
      values.password &&
      (values.password.length < 8 ||
        !/[a-zA-Z]/.test(values.password) ||
        !/\d/.test(values.password))
    ) {
      errors.password =
        'Password must be at least 8 characters and include letters and numbers.'
    }
    if (!values.ward.trim()) {
      errors.ward = 'Assigned ward is required.'
    }
    return errors
  }

  const handleFormChange = (event) => {
    const { name, value } = event.target
    setFormValues((prev) => ({ ...prev, [name]: value }))
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: '' }))
    }
    setSubmitError('')
  }

  const handleCreateStaff = async (event) => {
    event.preventDefault()
    setSubmitError('')

    const errors = validateStaffForm(formValues)
    setFormErrors(errors)
    if (Object.keys(errors).length > 0) return

    try {
      setCreating(true)
      const payload = {
        fullName: formValues.fullName.trim(),
        email: formValues.email.trim(),
        phone: formValues.phone.trim(),
        designation: formValues.designation.trim(),
        department: formValues.department.trim(),
        ward: formValues.ward.trim(),
        assignedVehicle: formValues.assignedVehicle.trim(),
        shiftTimings: formValues.shiftTimings.trim(),
        depotBase: formValues.depotBase.trim(),
        supervisor: formValues.supervisor.trim(),
      }
      if (formValues.password) {
        payload.password = formValues.password
      }

      const response = await authAPI.createStaff(payload)
      if (!response.success || !response.staff) {
        throw new Error(response.message || 'Unable to create staff account.')
      }

      setShowCreateModal(false)
      setFormValues(initialStaffForm)
      setFormErrors({})
      await fetchStaff({ silent: true })
      showFeedback(
        'success',
        `Staff account created for ${response.staff.fullName} (${response.staff.staffId}).`
      )
    } catch (err) {
      setSubmitError(err.message || 'Failed to create staff account.')
    } finally {
      setCreating(false)
    }
  }

  const handleToggleStatus = async () => {
    if (!confirmTarget) return

    try {
      setToggling(true)
      const response = await adminAPI.toggleStaffStatus(
        confirmTarget._id,
        !confirmTarget.isActive
      )
      if (!response.success || !response.staff) {
        throw new Error(response.message || 'Failed to update staff status.')
      }

      if (selectedStaff?._id === response.staff._id) {
        setSelectedStaff(response.staff)
      }
      await fetchStaff({ silent: true })
      showFeedback('success', response.message)
      setConfirmTarget(null)
    } catch (err) {
      showFeedback('error', err.message || 'Could not update staff status.')
      setConfirmTarget(null)
    } finally {
      setToggling(false)
    }
  }

  const clearFilters = () => {
    setSearch('')
    setDepartmentFilter('All Departments')
    setWardFilter('All Wards')
    setStatusFilter('All Status')
  }

  const isFiltering =
    search !== '' ||
    departmentFilter !== 'All Departments' ||
    wardFilter !== 'All Wards' ||
    statusFilter !== 'All Status'

  return (
    <div className="space-y-6 p-4 sm:space-y-8 sm:p-6 lg:p-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-primary-ink sm:text-3xl">
            Staff Management
          </h1>
          <p className="mt-1 text-sm text-gray-600 sm:text-base">
            Register sanitation staff, inspect ward assignments, and manage active status.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormValues(initialStaffForm)
            setFormErrors({})
            setSubmitError('')
            setShowCreateModal(true)
          }}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-dark"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add New Staff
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

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-6">
        <SummaryCard
          label="Total Staff"
          value={loading ? '...' : staffList.length}
          icon={<Users className="h-6 w-6" />}
          accent="primary"
        />
        <SummaryCard
          label="Active Staff"
          value={loading ? '...' : activeCount}
          icon={<UserCheck className="h-6 w-6" />}
          accent="blue"
        />
        <SummaryCard
          label="Inactive Staff"
          value={loading ? '...' : inactiveCount}
          icon={<UserX className="h-6 w-6" />}
          accent="amber"
        />
      </section>

      <section className="rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="border-b border-gray-100 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-primary-ink">
              <SlidersHorizontal className="h-4 w-4 text-primary" />
              Search &amp; Filter Staff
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

          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_1fr]">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, email, or staff ID..."
                aria-label="Search staff"
                className="block w-full rounded-lg border border-gray-200 bg-white py-2.5 pr-3.5 pl-10 text-sm text-gray-800 shadow-sm outline-none placeholder:text-gray-400 focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <FilterSelect
              label="Department"
              value={departmentFilter}
              onChange={setDepartmentFilter}
              options={departmentOptions}
            />

            <FilterSelect
              label="Ward"
              value={wardFilter}
              onChange={setWardFilter}
              options={wardOptions}
            />

            <FilterSelect
              label="Status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={['All Status', 'Active', 'Inactive']}
            />
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <LoaderCircle className="h-8 w-8 animate-spin text-primary" />
            <p className="mt-3 text-sm text-gray-500">Loading staff records...</p>
          </div>
        ) : error ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-red-600">{error}</p>
            <button
              type="button"
              onClick={() => fetchStaff()}
              className="mt-4 rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
            >
              Try Again
            </button>
          </div>
        ) : paginatedStaff.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-light text-primary-dark">
              <Users className="h-6 w-6" />
            </span>
            <h2 className="mt-4 text-lg font-bold text-primary-ink">
              No staff members found
            </h2>
            <p className="mt-1 max-w-sm text-sm text-gray-500">
              {isFiltering
                ? 'No staff records match your current search or filter criteria.'
                : 'Add your first sanitation staff member to begin assigning field tasks.'}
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
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-100 text-xs tracking-wider text-gray-500 uppercase">
                    <th className="py-3.5 pr-4 font-semibold">Staff ID</th>
                    <th className="py-3.5 pr-4 font-semibold">Name &amp; Contact</th>
                    <th className="py-3.5 pr-4 font-semibold">Designation</th>
                    <th className="py-3.5 pr-4 font-semibold">Department</th>
                    <th className="py-3.5 pr-4 font-semibold">Ward</th>
                    <th className="py-3.5 pr-4 font-semibold">Status</th>
                    <th className="py-3.5 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {paginatedStaff.map((member) => (
                    <tr key={member._id} className="text-gray-700 hover:bg-gray-50/60">
                      <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-primary-ink">
                        {member.staffId || '—'}
                      </td>
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-primary-ink">{member.fullName}</p>
                        <p className="text-xs text-gray-500">{member.email}</p>
                        <p className="text-xs text-gray-500">{member.phone}</p>
                      </td>
                      <td className="py-3.5 pr-4">{member.designation || 'Staff'}</td>
                      <td className="py-3.5 pr-4 text-xs text-gray-600">
                        {member.department || '—'}
                      </td>
                      <td className="py-3.5 pr-4 whitespace-nowrap">{member.ward || '—'}</td>
                      <td className="py-3.5 pr-4">
                        <ActiveStatusBadge isActive={member.isActive} />
                      </td>
                      <td className="py-3.5">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedStaff(member)}
                            className="inline-flex items-center gap-1 rounded-lg border border-primary/30 px-2.5 py-1.5 text-xs font-semibold text-primary-dark transition-colors hover:bg-primary-light"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Details
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmTarget(member)}
                            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                              member.isActive
                                ? 'border-red-200 text-red-700 hover:bg-red-50'
                                : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            {member.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              currentPage={currentPage}
              totalItems={filteredStaff.length}
              pageSize={PAGE_SIZE}
              onPageChange={setCurrentPage}
            />
          </>
        )}
      </section>

      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-staff-title"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-gray-100 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-light text-primary-dark">
                  <UserPlus className="h-5 w-5" />
                </span>
                <div>
                  <h2 id="create-staff-title" className="text-lg font-bold text-primary-ink">
                    Create Staff Account
                  </h2>
                  <p className="text-xs text-gray-500">
                    Register a new EcoWare waste collection staff member.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateStaff} className="mt-5 space-y-4" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="fullName"
                    value={formValues.fullName}
                    onChange={handleFormChange}
                    placeholder="e.g. Suresh Nair"
                    className="w-full rounded-lg border border-gray-200 px-3.5 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                  {formErrors.fullName && (
                    <p className="mt-1 text-xs text-red-600">{formErrors.fullName}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formValues.email}
                    onChange={handleFormChange}
                    placeholder="staff@ecoware.gov.in"
                    className="w-full rounded-lg border border-gray-200 px-3.5 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                  {formErrors.email && (
                    <p className="mt-1 text-xs text-red-600">{formErrors.email}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Phone Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={formValues.phone}
                    onChange={handleFormChange}
                    placeholder="+91 98765 43210"
                    className="w-full rounded-lg border border-gray-200 px-3.5 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                  {formErrors.phone && (
                    <p className="mt-1 text-xs text-red-600">{formErrors.phone}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Password (optional)
                  </label>
                  <input
                    type="password"
                    name="password"
                    value={formValues.password}
                    onChange={handleFormChange}
                    placeholder="Defaults to Staff@123 if blank"
                    className="w-full rounded-lg border border-gray-200 px-3.5 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                  {formErrors.password && (
                    <p className="mt-1 text-xs text-red-600">{formErrors.password}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Designation
                  </label>
                  <input
                    type="text"
                    name="designation"
                    value={formValues.designation}
                    onChange={handleFormChange}
                    className="w-full rounded-lg border border-gray-200 px-3.5 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Department
                  </label>
                  <input
                    type="text"
                    name="department"
                    value={formValues.department}
                    onChange={handleFormChange}
                    className="w-full rounded-lg border border-gray-200 px-3.5 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Assigned Ward <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="ward"
                    value={formValues.ward}
                    onChange={handleFormChange}
                    placeholder="e.g. Ward 02"
                    className="w-full rounded-lg border border-gray-200 px-3.5 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                  {formErrors.ward && (
                    <p className="mt-1 text-xs text-red-600">{formErrors.ward}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Assigned Vehicle
                  </label>
                  <input
                    type="text"
                    name="assignedVehicle"
                    value={formValues.assignedVehicle}
                    onChange={handleFormChange}
                    placeholder="e.g. WT-01 (Compactor)"
                    className="w-full rounded-lg border border-gray-200 px-3.5 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Shift Timings
                  </label>
                  <input
                    type="text"
                    name="shiftTimings"
                    value={formValues.shiftTimings}
                    onChange={handleFormChange}
                    className="w-full rounded-lg border border-gray-200 px-3.5 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Depot Base
                  </label>
                  <input
                    type="text"
                    name="depotBase"
                    value={formValues.depotBase}
                    onChange={handleFormChange}
                    className="w-full rounded-lg border border-gray-200 px-3.5 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Reporting Supervisor
                  </label>
                  <input
                    type="text"
                    name="supervisor"
                    value={formValues.supervisor}
                    onChange={handleFormChange}
                    className="w-full rounded-lg border border-gray-200 px-3.5 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  {submitError}
                </div>
              )}

              <div className="flex flex-col-reverse gap-2.5 border-t border-gray-100 pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={creating}
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-70"
                >
                  {creating && <LoaderCircle className="h-4 w-4 animate-spin" />}
                  {creating ? 'Creating...' : 'Create Staff Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedStaff && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="staff-detail-title"
        >
          <div className="w-full max-w-xl rounded-2xl border border-gray-100 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-primary-light px-2.5 py-1 font-mono text-xs font-semibold text-primary-dark">
                    {selectedStaff.staffId || 'STAFF'}
                  </span>
                  <ActiveStatusBadge isActive={selectedStaff.isActive} />
                </div>
                <h2 id="staff-detail-title" className="mt-2 text-xl font-bold text-primary-ink">
                  {selectedStaff.fullName}
                </h2>
                <p className="text-sm text-gray-500">
                  {selectedStaff.designation || 'Waste Collection Staff'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStaff(null)}
                aria-label="Close staff details"
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-gray-50 p-3.5">
                <dt className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 uppercase">
                  <Mail className="h-3.5 w-3.5 text-primary" /> Email
                </dt>
                <dd className="mt-1 text-sm font-medium text-primary-ink break-all">
                  {selectedStaff.email}
                </dd>
              </div>

              <div className="rounded-xl bg-gray-50 p-3.5">
                <dt className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 uppercase">
                  <Phone className="h-3.5 w-3.5 text-primary" /> Contact
                </dt>
                <dd className="mt-1 text-sm font-medium text-primary-ink">
                  {selectedStaff.phone}
                </dd>
              </div>

              <div className="rounded-xl bg-gray-50 p-3.5">
                <dt className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 uppercase">
                  <MapPin className="h-3.5 w-3.5 text-primary" /> Assigned Ward
                </dt>
                <dd className="mt-1 text-sm font-medium text-primary-ink">
                  {selectedStaff.ward || '—'}
                </dd>
              </div>

              <div className="rounded-xl bg-gray-50 p-3.5">
                <dt className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 uppercase">
                  <Truck className="h-3.5 w-3.5 text-primary" /> Vehicle
                </dt>
                <dd className="mt-1 text-sm font-medium text-primary-ink">
                  {selectedStaff.assignedVehicle || 'Not assigned'}
                </dd>
              </div>

              <div className="rounded-xl bg-gray-50 p-3.5">
                <dt className="text-xs font-semibold text-gray-500 uppercase">Department</dt>
                <dd className="mt-1 text-sm font-medium text-primary-ink">
                  {selectedStaff.department || '—'}
                </dd>
              </div>

              <div className="rounded-xl bg-gray-50 p-3.5">
                <dt className="text-xs font-semibold text-gray-500 uppercase">Shift Timings</dt>
                <dd className="mt-1 text-sm font-medium text-primary-ink">
                  {selectedStaff.shiftTimings || '—'}
                </dd>
              </div>

              <div className="rounded-xl bg-gray-50 p-3.5">
                <dt className="text-xs font-semibold text-gray-500 uppercase">Depot Base</dt>
                <dd className="mt-1 text-sm font-medium text-primary-ink">
                  {selectedStaff.depotBase || '—'}
                </dd>
              </div>

              <div className="rounded-xl bg-gray-50 p-3.5">
                <dt className="text-xs font-semibold text-gray-500 uppercase">Joined</dt>
                <dd className="mt-1 text-sm font-medium text-primary-ink">
                  {formatDate(selectedStaff.createdAt)}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex justify-end gap-2.5 border-t border-gray-100 pt-4">
              <button
                type="button"
                onClick={() => setConfirmTarget(selectedStaff)}
                className={`rounded-lg border px-4 py-2 text-sm font-semibold ${
                  selectedStaff.isActive
                    ? 'border-red-200 text-red-700 hover:bg-red-50'
                    : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                }`}
              >
                {selectedStaff.isActive ? 'Deactivate Staff' : 'Activate Staff'}
              </button>
              <button
                type="button"
                onClick={() => setSelectedStaff(null)}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title={
          confirmTarget?.isActive
            ? 'Deactivate Staff Account?'
            : 'Activate Staff Account?'
        }
        message={
          confirmTarget?.isActive
            ? `${confirmTarget?.fullName} will no longer be able to log in or receive new task/schedule assignments.`
            : `${confirmTarget?.fullName} will regain access to the Staff Portal and become eligible for assignments.`
        }
        confirmLabel={confirmTarget?.isActive ? 'Deactivate' : 'Activate'}
        tone={confirmTarget?.isActive ? 'danger' : 'primary'}
        isSubmitting={toggling}
        onConfirm={handleToggleStatus}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  )
}

export default StaffManagement
