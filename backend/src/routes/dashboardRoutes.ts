import { Router } from 'express';
import {
  getDashboardStats,
  getDashboardNotifications,
  getMonthlyStats
} from '../controllers/dashboardController';
import { authenticateToken, authorize } from '../middleware/authMiddleware';
import { USER_ROLES } from '../constants/roles';
import { validateQuery } from '../middleware/validation';
import Joi from 'joi';

const router = Router();

// 월별 통계 조회 쿼리 스키마
const monthlyStatsSchema = Joi.object({
  year: Joi.number().integer().min(2020).max(2030).default(new Date().getFullYear()),
});

/**
 * @route   GET /api/dashboard/stats
 * @desc    대시보드 전체 통계 조회
 * @access  Private (Staff, Admin)
 */
router.get('/stats', 
  authenticateToken, 
  authorize(USER_ROLES.ROOT, USER_ROLES.SUPPLIER, USER_ROLES.STAFF), 
  getDashboardStats
);

/**
 * @route   GET /api/dashboard/notifications
 * @desc    실시간 알림 조회
 * @access  Private (Staff, Admin)
 */
router.get('/notifications', 
  authenticateToken, 
  authorize(USER_ROLES.ROOT, USER_ROLES.SUPPLIER, USER_ROLES.STAFF), 
  getDashboardNotifications
);

/**
 * @route   GET /api/dashboard/monthly
 * @desc    월별 통계 조회
 * @access  Private (Staff, Admin)
 * @query   {number} year - 조회할 연도 (기본값: 현재 연도)
 */
router.get('/monthly', 
  authenticateToken, 
  authorize(USER_ROLES.ROOT, USER_ROLES.SUPPLIER, USER_ROLES.STAFF), 
  validateQuery(monthlyStatsSchema),
  getMonthlyStats
);

export default router;
