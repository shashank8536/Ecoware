
import { useCallback, useEffect, useMemo, useState } from 'react'
import { StaffTaskContext } from './StaffTaskContextInstance'
import { taskAPI } from '../services/api'

// Convert backend statuses into the statuses already used by the Staff UI.
const mapStatus = (status) => {
  if (status === 'Assigned') return 'Pending'
  return status || 'Pending'
}

// Convert a backend task into the format expected by existing UI components.
const mapTask = (task) => {
  const complaint = task.complaint || {}
  const schedule = task.schedule || {}
  const location = complaint.location || {}

  const address = [
    location.address,
    location.locality,
    location.ward,
    location.city,
  ].filter(Boolean).join(', ')

  const scheduledTime = schedule.startTime && schedule.endTime
    ? `${schedule.startTime} - ${schedule.endTime}`
    : schedule.startTime || 'Not scheduled'

  return {
    // Keep the MongoDB task ID separately for API updates.
    backendId: task._id,
    id: complaint.complaintId || task._id,
    name: complaint.category || 'Waste Collection',
    description: complaint.description || '',
    location: address || 'Location not available',
    priority: complaint.priority || 'Medium',
    status: mapStatus(task.status),
    wasteType: complaint.category || 'General Waste',
    scheduledTime,
    duration: schedule.startTime && schedule.endTime
      ? `${schedule.startTime} - ${schedule.endTime}`
      : 'Not specified',
    scheduledDate: schedule.collectionDate || null,
    remarks: task.staffNotes || '',
    proofPhoto: task.completionPhoto || null,
    proofPhotoName: null,
    completedAt: task.completedAt
      ? new Date(task.completedAt).toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
        })
      : null,
    updatedAt: task.updatedAt || null,
    scheduleId: schedule._id || null,
    complaintId: complaint._id || null,
  }
}

export function StaffTaskProvider({ children }) {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refreshTasks = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const response = await taskAPI.getMyTasks()
      const backendTasks = Array.isArray(response.tasks)
        ? response.tasks
        : []

      setTasks(backendTasks.map(mapTask))
    } catch (err) {
      console.error('Failed to fetch staff tasks:', err)
      setError(err.message || 'Unable to load assigned tasks.')
      setTasks([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshTasks()
  }, [refreshTasks])

  const updateTaskStatus = async (taskId, targetStatus, payload = {}) => {
    const task = tasks.find((item) => item.id === taskId)

    if (!task) {
      return { success: false, error: 'Task not found.' }
    }

    if (!task.backendId) {
      return { success: false, error: 'Task ID is missing.' }
    }

    if (task.status === 'Pending' && targetStatus !== 'In Progress') {
      return {
        success: false,
        error: 'Start the task before completing it.',
      }
    }

    if (task.status === 'In Progress' && targetStatus !== 'Completed') {
      return {
        success: false,
        error: 'This task can only be marked Completed.',
      }
    }

    if (task.status === 'Completed') {
      return {
        success: false,
        error: 'This task is already completed.',
      }
    }

    try {
      await taskAPI.updateProgress(task.backendId, {
        status: targetStatus,
        staffNotes: payload.remarks || '',
        completionPhoto: payload.proofPhoto || undefined,
      })

      await refreshTasks()

      return { success: true, error: '' }
    } catch (err) {
      console.error('Failed to update task:', err)

      return {
        success: false,
        error: err.message || 'Unable to update task status.',
      }
    }
  }

  const stats = useMemo(() => {
    return tasks.reduce(
      (summary, task) => {
        summary.assigned += 1

        if (task.status === 'Pending') summary.pending += 1
        if (task.status === 'In Progress') summary.inProgress += 1
        if (task.status === 'Completed') summary.completed += 1

        return summary
      },
      { assigned: 0, pending: 0, inProgress: 0, completed: 0 },
    )
  }, [tasks])

  const completionPercent = stats.assigned === 0
    ? 0
    : Math.round((stats.completed / stats.assigned) * 100)

  return (
    <StaffTaskContext.Provider
      value={{
        tasks,
        stats,
        completionPercent,
        loading,
        error,
        updateTaskStatus,
        refreshTasks,
      }}
    >
      {children}
    </StaffTaskContext.Provider>
  )
}
