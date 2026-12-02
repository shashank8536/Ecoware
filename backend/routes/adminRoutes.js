import express from 'express'
import { protect, authorize } from '../middleware/authMiddleware.js'
import {
  getAdminStats,
  getAllStaff,
  toggleStaffStatus,
} from '../controllers/adminController.js'

const router = express.Router()

router.get('/stats', protect, authorize('ADMIN', 'SUPERVISOR'), getAdminStats)
router.get('/staff', protect, authorize('ADMIN', 'SUPERVISOR'), getAllStaff)
router.patch('/staff/:id/status', protect, authorize('ADMIN'), toggleStaffStatus)

export default router
