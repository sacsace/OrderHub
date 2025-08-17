import { Router } from 'express';
import {
  getOrders,
  getOrder,
  createOrder,
  updateOrderStatus,
  getOrderStats
} from '../controllers/orderController';
import { authenticateToken, authorize } from '../middleware/authMiddleware';
import { validate, validateQuery } from '../middleware/validation';
import Joi from 'joi';

const router = Router();

// 주문 목록 조회 쿼리 스키마
const orderFiltersSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  status: Joi.string().valid(
    'pending', 'confirmed', 'processing', 'picking', 
    'shipped', 'delivered', 'cancelled'
  ).optional(),
  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().optional(),
  customerId: Joi.string().uuid().optional(),
  sortBy: Joi.string().valid('created_at', 'order_number', 'total_amount', 'status').default('created_at'),
  sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
});

// 주문 생성 스키마
const createOrderSchema = Joi.object({
  shippingAddress: Joi.string().min(10).max(500).required()
    .messages({
      'string.min': '배송주소는 최소 10자 이상 입력해주세요',
      'string.max': '배송주소는 최대 500자까지 입력 가능합니다',
      'any.required': '배송주소를 입력해주세요',
    }),
  requestedDeliveryDate: Joi.date().greater('now').optional()
    .messages({
      'date.greater': '배송 희망일은 현재 시간 이후여야 합니다',
    }),
  notes: Joi.string().max(1000).optional()
    .messages({
      'string.max': '요청사항은 최대 1000자까지 입력 가능합니다',
    }),
  paymentMethod: Joi.string().valid('credit', 'prepaid', 'cash').default('credit')
    .messages({
      'any.only': '결제 방식은 credit, prepaid, cash 중 하나여야 합니다',
    }),
});

// 주문 상태 업데이트 스키마
const updateOrderStatusSchema = Joi.object({
  status: Joi.string().valid(
    'pending', 'confirmed', 'processing', 'picking', 
    'shipped', 'delivered', 'cancelled'
  ).required()
    .messages({
      'any.only': '올바른 주문 상태를 입력해주세요',
      'any.required': '주문 상태를 입력해주세요',
    }),
  notes: Joi.string().max(1000).optional()
    .messages({
      'string.max': '메모는 최대 1000자까지 입력 가능합니다',
    }),
  trackingNumber: Joi.string().max(100).optional()
    .messages({
      'string.max': '운송장 번호는 최대 100자까지 입력 가능합니다',
    }),
});

/**
 * @route   GET /api/orders
 * @desc    주문 목록 조회 (고객: 자신의 주문, 직원/관리자: 모든 주문)
 * @access  Private
 * @query   {number} page - 페이지 번호 (기본값: 1)
 * @query   {number} limit - 페이지당 항목 수 (기본값: 20, 최대: 100)
 * @query   {string} status - 주문 상태 필터
 * @query   {string} startDate - 시작 날짜 (ISO format)
 * @query   {string} endDate - 종료 날짜 (ISO format)
 * @query   {string} customerId - 고객사 ID 필터 (직원/관리자만)
 * @query   {string} sortBy - 정렬 기준 (created_at/order_number/total_amount/status)
 * @query   {string} sortOrder - 정렬 순서 (asc/desc)
 */
router.get('/', 
  authenticateToken, 
  validateQuery(orderFiltersSchema), 
  getOrders
);

/**
 * @route   GET /api/orders/stats
 * @desc    주문 통계 조회
 * @access  Private (Staff/Admin only)
 */
router.get('/stats', 
  authenticateToken, 
  authorize('staff', 'admin'), 
  getOrderStats
);

/**
 * @route   GET /api/orders/:id
 * @desc    주문 상세 조회
 * @access  Private
 */
router.get('/:id', 
  authenticateToken, 
  getOrder
);

/**
 * @route   POST /api/orders
 * @desc    새 주문 생성 (장바구니에서)
 * @access  Private (Customer only)
 */
router.post('/', 
  authenticateToken, 
  authorize('customer'), 
  validate(createOrderSchema), 
  createOrder
);

/**
 * @route   PUT /api/orders/:id/status
 * @desc    주문 상태 업데이트
 * @access  Private (Staff/Admin only)
 */
router.put('/:id/status', 
  authenticateToken, 
  authorize('staff', 'admin'), 
  validate(updateOrderStatusSchema), 
  updateOrderStatus
);

export default router;
