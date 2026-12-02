
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  ClipboardList,
  FolderOpen,
  LoaderCircle,
  Plus,
  Search,
  SlidersHorizontal,
} from 'lucide-react'

import ComplaintCard from '../../components/citizen/ComplaintCard'
import FilterSelect from '../../components/citizen/FilterSelect'
import SummaryCard from '../../components/dashboard/SummaryCard'
import { complaintAPI } from '../../services/api'

const STATUS_OPTIONS = ['All', 'Pending', 'In Progress', 'Resolved']
const SORT_OPTIONS = ['Newest First', 'Oldest First']

function getDisplayStatus(status) {
  if (['Submitted', 'Under Review', 'Pending'].includes(status)) {
    return 'Pending'
  }

  if (
    ['Assigned', 'In Progress', 'Reopened', 'Escalated'].includes(status)
  ) {
    return 'In Progress'
  }

  if (status === 'Resolved') return 'Resolved'

  return status || 'Pending'
}

function mapComplaint(complaint) {
  const location = complaint.location || {}

  return {
    id: complaint.complaintId || complaint._id,
    title: complaint.description?.split('\n\n')[0]
      ?.replace(/^Title:\s*/i, '') || complaint.category,
    description: complaint.description || '',
    category: complaint.category || 'Other',
    area: location.locality || location.address || 'Not specified',
    ward: location.ward || '',
    reportedOn: complaint.createdAt || '',
    status: getDisplayStatus(complaint.status),
    photoCount: complaint.photo ? 1 : 0,
    originalId: complaint._id,
  }
}

function MyComplaintsPage() {
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [categoryFilter, setCategoryFilter] = useState('All Categories')
  const [sortOrder, setSortOrder] = useState('Newest First')

  const fetchComplaints = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const response = await complaintAPI.getMyComplaints()

      if (!response.success) {
        throw new Error(response.message || 'Unable to fetch complaints')
      }

      setComplaints((response.complaints || []).map(mapComplaint))
    } catch (err) {
      setError(err.message || 'Failed to load your complaints.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchComplaints()
  }, [fetchComplaints])

  const counts = useMemo(() => {
    return {
      total: complaints.length,
      Pending: complaints.filter(c => c.status === 'Pending').length,
      'In Progress': complaints.filter(c => c.status === 'In Progress').length,
      Resolved: complaints.filter(c => c.status === 'Resolved').length,
    }
  }, [complaints])

  const categoryOptions = useMemo(() => {
    const categories = [...new Set(complaints.map(c => c.category))]
    return ['All Categories', ...categories]
  }, [complaints])

  const filteredComplaints = useMemo(() => {
    const query = search.trim().toLowerCase()

    return [...complaints]
      .filter(complaint => {
        const matchesSearch =
          !query ||
          complaint.title.toLowerCase().includes(query) ||
          complaint.id.toLowerCase().includes(query) ||
          complaint.description.toLowerCase().includes(query)

        const matchesStatus =
          statusFilter === 'All' || complaint.status === statusFilter

        const matchesCategory =
          categoryFilter === 'All Categories' ||
          complaint.category === categoryFilter

        return matchesSearch && matchesStatus && matchesCategory
      })
      .sort((a, b) => {
        const difference =
          new Date(b.reportedOn).getTime() -
          new Date(a.reportedOn).getTime()

        return sortOrder === 'Newest First' ? difference : -difference
      })
  }, [complaints, search, statusFilter, categoryFilter, sortOrder])

  const isFiltering =
    search !== '' ||
    statusFilter !== 'All' ||
    categoryFilter !== 'All Categories'

  const summaryCards = [
    {
      label: 'Total Complaints',
      value: counts.total,
      icon: <ClipboardList className="h-6 w-6" />,
      accent: 'primary',
    },
    {
      label: 'Pending',
      value: counts.Pending,
      icon: <FolderOpen className="h-6 w-6" />,
      accent: 'amber',
    },
    {
      label: 'In Progress',
      value: counts['In Progress'],
      icon: <LoaderCircle className="h-6 w-6" />,
      accent: 'blue',
    },
    {
      label: 'Resolved',
      value: counts.Resolved,
      icon: <CheckCircle2 className="h-6 w-6" />,
      accent: 'primary',
    },
  ]

  const clearFilters = () => {
    setSearch('')
    setStatusFilter('All')
    setCategoryFilter('All Categories')
    setSortOrder('Newest First')
  }

  return (
    <div className="space-y-6 p-4 sm:space-y-8 sm:p-6 lg:p-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-primary-ink sm:text-3xl">
            My Complaints
          </h1>
          <p className="mt-1 text-sm text-gray-600 sm:text-base">
            Track your reported garbage complaints and monitor their progress.
          </p>
        </div>

        <Link
          to="/citizen/report"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-dark"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Report New Garbage
        </Link>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 sm:gap-6">
        {summaryCards.map(card => (
          <SummaryCard key={card.label} {...card} />
        ))}
      </section>

      <section
        aria-label="Search and filter complaints"
        className="rounded-2xl border border-primary/15 bg-white p-4 shadow-sm shadow-primary/5 sm:p-5"
      >
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-primary-ink">
          <SlidersHorizontal className="h-4 w-4 text-primary" />
          Search &amp; Filter
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_1fr]">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />

            <input
              type="search"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by title or complaint ID..."
              aria-label="Search complaints by title or ID"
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
            label="Sorting"
            value={sortOrder}
            onChange={setSortOrder}
            options={SORT_OPTIONS}
          />
        </div>
      </section>

      {loading ? (
        <section className="rounded-2xl border border-primary/15 bg-white p-12 text-center">
          <LoaderCircle className="mx-auto h-8 w-8 animate-spin text-primary" />
          <p className="mt-3 text-sm text-gray-500">
            Loading your complaints...
          </p>
        </section>
      ) : error ? (
        <section className="rounded-2xl border border-red-200 bg-white p-10 text-center">
          <p className="text-sm text-red-600">{error}</p>
          <button
            type="button"
            onClick={fetchComplaints}
            className="mt-4 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
          >
            Try Again
          </button>
        </section>
      ) : filteredComplaints.length > 0 ? (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 sm:gap-6">
          {filteredComplaints.map(complaint => (
            <ComplaintCard key={complaint.id} complaint={complaint} />
          ))}
        </section>
      ) : (
        <section className="flex flex-col items-center justify-center rounded-2xl border border-primary/15 bg-white p-10 text-center shadow-sm shadow-primary/5">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-light text-primary-dark">
            <Search className="h-6 w-6" />
          </span>

          <h2 className="mt-4 text-lg font-bold text-primary-ink">
            No complaints found
          </h2>

          <p className="mt-1 max-w-sm text-sm text-gray-500">
            {isFiltering
              ? 'No complaints match your current search or filters. Try adjusting them.'
              : 'You have not reported any garbage complaints yet.'}
          </p>

          {isFiltering ? (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 rounded-lg border border-primary/30 bg-white px-4 py-2 text-sm font-semibold text-primary-dark hover:bg-primary-light"
            >
              Clear Filters
            </button>
          ) : (
            <Link
              to="/citizen/report"
              className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
            >
              Report Garbage
            </Link>
          )}
        </section>
      )}
    </div>
  )
}

export default MyComplaintsPage
