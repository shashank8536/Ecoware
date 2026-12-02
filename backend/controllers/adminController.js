import mongoose from 'mongoose'
import User from '../models/User.js'
import Complaint from '../models/Complaint.js'
import Task from '../models/Task.js'
import Schedule from '../models/Schedule.js'

// @desc    Get live system statistics for the Admin Overview
// @route   GET /api/admin/stats
// @access  Private (Admin, Supervisor)
export const getAdminStats = async (req, res) => {
  try {
    const startOfToday = new Date()
    startOfToday.setHours(0, 0, 0, 0)

    const [
      totalCitizens,
      totalStaff,
      activeStaff,
      totalComplaints,
      pendingComplaints,
      submittedComplaints,
      underReviewComplaints,
      inProgressComplaints,
      resolvedComplaints,
      totalTasks,
      assignedTasks,
      inProgressTasks,
      completedTasks,
      upcomingSchedules,
      totalSchedules,
      recentComplaints,
      nextSchedules,
    ] = await Promise.all([
      User.countDocuments({ role: 'CITIZEN' }),
      User.countDocuments({ role: 'STAFF' }),
      User.countDocuments({ role: 'STAFF', isActive: true }),
      Complaint.countDocuments(),
      Complaint.countDocuments({
        status: {
          $in: [
            'Submitted',
            'Under Review',
            'Assigned',
            'In Progress',
            'Reopened',
            'Escalated',
          ],
        },
      }),
      Complaint.countDocuments({ status: 'Submitted' }),
      Complaint.countDocuments({ status: 'Under Review' }),
      Complaint.countDocuments({ status: { $in: ['Assigned', 'In Progress'] } }),
      Complaint.countDocuments({ status: 'Resolved' }),
      Task.countDocuments(),
      Task.countDocuments({ status: 'Assigned' }),
      Task.countDocuments({ status: 'In Progress' }),
      Task.countDocuments({ status: 'Completed' }),
      Schedule.countDocuments({
        status: { $in: ['Scheduled', 'In Progress'] },
        collectionDate: { $gte: startOfToday },
      }),
      Schedule.countDocuments(),
      Complaint.find()
        .populate('citizen', 'fullName email')
        .sort({ createdAt: -1 })
        .limit(5),
      Schedule.find({
        status: { $ne: 'Cancelled' },
        collectionDate: { $gte: startOfToday },
      })
        .populate('assignedStaff', 'fullName staffId')
        .sort({ collectionDate: 1 })
        .limit(5),
    ])

    return res.status(200).json({
      success: true,
      stats: {
        totalCitizens,
        totalStaff,
        activeStaff,
        totalComplaints,
        pendingComplaints,
        submittedComplaints,
        underReviewComplaints,
        inProgressComplaints,
        resolvedComplaints,
        totalTasks,
        assignedTasks,
        inProgressTasks,
        completedTasks,
        upcomingSchedules,
        totalSchedules,
      },
      recentComplaints,
      nextSchedules,
    })
  } catch (error) {
    console.error('[GetAdminStats Error]:', error)
    return res.status(500).json({
      success: false,
      message: 'Failed to load admin overview statistics.',
    })
  }
}

// @desc    Get all registered staff members
// @route   GET /api/admin/staff
// @access  Private (Admin, Supervisor)
export const getAllStaff = async (req, res) => {
  try {
    const staffMembers = await User.find({ role: 'STAFF' })
      .select('-password')
      .sort({ createdAt: -1 })

    return res.status(200).json({
      success: true,
      count: staffMembers.length,
      staff: staffMembers,
    })
  } catch (error) {
    console.error('[GetAllStaff Error]:', error)
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch staff members.',
    })
  }
}

// @desc    Activate or deactivate a staff member
// @route   PATCH /api/admin/staff/:id/status
// @access  Private (Admin)
export const toggleStaffStatus = async (req, res) => {
  try {
    const { id } = req.params

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid staff ID.',
      })
    }

    if (id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot change your own active status.',
      })
    }

    const staff = await User.findOne({ _id: id, role: 'STAFF' }).select('-password')

    if (!staff) {
      return res.status(404).json({
        success: false,
        message: 'Staff member not found.',
      })
    }

    const nextStatus =
      typeof req.body.isActive === 'boolean' ? req.body.isActive : !staff.isActive

    staff.isActive = nextStatus
    await staff.save({ validateBeforeSave: false })

    return res.status(200).json({
      success: true,
      message: `Staff member ${nextStatus ? 'activated' : 'deactivated'} successfully.`,
      staff,
    })
  } catch (error) {
    console.error('[ToggleStaffStatus Error]:', error)
    return res.status(500).json({
      success: false,
      message: 'Failed to update staff status.',
    })
  }
}
