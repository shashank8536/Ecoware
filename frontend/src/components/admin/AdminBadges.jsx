const STATUS_STYLES = {
  Submitted: 'bg-amber-100 text-amber-800',
  'Under Review': 'bg-yellow-100 text-yellow-800',
  Assigned: 'bg-sky-100 text-sky-800',
  'In Progress': 'bg-blue-100 text-blue-800',
  Resolved: 'bg-primary-light text-primary-dark',
  Completed: 'bg-primary-light text-primary-dark',
  Scheduled: 'bg-emerald-100 text-emerald-800',
  Reopened: 'bg-orange-100 text-orange-800',
  Escalated: 'bg-red-100 text-red-700',
  Cancelled: 'bg-gray-200 text-gray-700',
}

const PRIORITY_STYLES = {
  Low: 'bg-gray-100 text-gray-700',
  Medium: 'bg-amber-100 text-amber-800',
  High: 'bg-red-100 text-red-700',
}

export function AdminStatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
        STATUS_STYLES[status] || 'bg-gray-100 text-gray-700'
      }`}
    >
      {status || 'Unknown'}
    </span>
  )
}

export function AdminPriorityBadge({ priority }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
        PRIORITY_STYLES[priority] || 'bg-gray-100 text-gray-700'
      }`}
    >
      {priority || 'Medium'}
    </span>
  )
}

export function ActiveStatusBadge({ isActive }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
        isActive
          ? 'bg-primary-light text-primary-dark'
          : 'bg-red-100 text-red-700'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          isActive ? 'bg-primary' : 'bg-red-500'
        }`}
      />
      {isActive ? 'Active' : 'Inactive'}
    </span>
  )
}
