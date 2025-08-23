import { Router } from 'express';
import {
  getCustomers,
  getCustomer,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  getCustomerStats
} from '../controllers/customerController';
import { authenticateToken, authorize } from '../middleware/authMiddleware';
import { validate, validateQuery } from '../middleware/validation';
import { USER_ROLES } from '../constants/roles';
import Joi from 'joi';

const router = Router();

// 고객사 목록 조회 쿼리 스키마
const customerFiltersSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  search: Joi.string().max(100).optional(),
  isActive: Joi.string().valid('true', 'false').optional(),
  paymentTerm: Joi.string().valid('NET_30', 'NET_15', 'PREPAID').optional(),
  sortBy: Joi.string().valid('created_at', 'company_name', 'contact_person', 'email').default('created_at'),
  sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
});

// 고객사 생성 스키마
const createCustomerSchema = Joi.object({
  companyName: Joi.string().min(2).max(255).required()
    .messages({
      'string.empty': '회사명을 입력해주세요',
      'string.min': '회사명은 최소 2자 이상이어야 합니다',
      'string.max': '회사명은 최대 255자까지 가능합니다',
    }),
  businessNumber: Joi.string().max(20).optional()
    .messages({
      'string.max': '사업자번호는 최대 20자까지 가능합니다',
    }),
  contactPerson: Joi.string().min(2).max(100).required()
    .messages({
      'string.empty': '담당자명을 입력해주세요',
      'string.min': '담당자명은 최소 2자 이상이어야 합니다',
      'string.max': '담당자명은 최대 100자까지 가능합니다',
    }),
  email: Joi.string().email().required()
    .messages({
      'string.empty': '이메일을 입력해주세요',
      'string.email': '올바른 이메일 형식을 입력해주세요',
    }),
  phone: Joi.string().max(20).optional()
    .messages({
      'string.max': '전화번호는 최대 20자까지 가능합니다',
    }),
  address: Joi.string().max(500).optional()
    .messages({
      'string.max': '주소는 최대 500자까지 가능합니다',
    }),
  paymentTerm: Joi.string().valid('NET_30', 'NET_15', 'PREPAID').default('NET_30')
    .messages({
      'any.only': '결제 조건은 NET_30, NET_15, PREPAID 중 하나여야 합니다',
    }),
});

// 고객사 수정 스키마
const updateCustomerSchema = Joi.object({
  companyName: Joi.string().min(2).max(255).optional()
    .messages({
      'string.min': '회사명은 최소 2자 이상이어야 합니다',
      'string.max': '회사명은 최대 255자까지 가능합니다',
    }),
  businessNumber: Joi.string().max(20).optional()
    .messages({
      'string.max': '사업자번호는 최대 20자까지 가능합니다',
    }),
  contactPerson: Joi.string().min(2).max(100).optional()
    .messages({
      'string.min': '담당자명은 최소 2자 이상이어야 합니다',
      'string.max': '담당자명은 최대 100자까지 가능합니다',
    }),
  email: Joi.string().email().optional()
    .messages({
      'string.email': '올바른 이메일 형식을 입력해주세요',
    }),
  phone: Joi.string().max(20).optional()
    .messages({
      'string.max': '전화번호는 최대 20자까지 가능합니다',
    }),
  address: Joi.string().max(500).optional()
    .messages({
      'string.max': '주소는 최대 500자까지 가능합니다',
    }),
  paymentTerm: Joi.string().valid('NET_30', 'NET_15', 'PREPAID').optional()
    .messages({
      'any.only': '결제 조건은 NET_30, NET_15, PREPAID 중 하나여야 합니다',
    }),
  isActive: Joi.boolean().optional(),
});

/**
 * @route   GET /api/customers
 * @desc    고객사 목록 조회
 * @access  Private (Staff, Admin)
 */
router.get('/', 
  authenticateToken,
  authorize(USER_ROLES.ROOT, USER_ROLES.SUPPLIER, USER_ROLES.STAFF),
  validateQuery(customerFiltersSchema),
  getCustomers
);

/**
 * @route   GET /api/customers/:id
 * @desc    고객사 상세 조회
 * @access  Private (Staff, Admin)
 */
router.get('/:id', 
  authenticateToken,
  authorize(USER_ROLES.ROOT, USER_ROLES.SUPPLIER, USER_ROLES.STAFF),
  getCustomer
);

/**
 * @route   GET /api/customers/:id/stats
 * @desc    고객사 통계 조회
 * @access  Private (Staff, Admin)
 */
router.get('/:id/stats', 
  authenticateToken,
  authorize(USER_ROLES.ROOT, USER_ROLES.SUPPLIER, USER_ROLES.STAFF),
  getCustomerStats
);

/**
 * @route   POST /api/customers
 * @desc    고객사 생성
 * @access  Private (Admin)
 */
router.post('/', 
  authenticateToken,
  authorize(USER_ROLES.ROOT, USER_ROLES.SUPPLIER),
  validate(createCustomerSchema),
  createCustomer
);

/**
 * @route   PUT /api/customers/:id
 * @desc    고객사 정보 수정
 * @access  Private (Admin)
 */
router.put('/:id', 
  authenticateToken,
  authorize(USER_ROLES.ROOT, USER_ROLES.SUPPLIER),
  validate(updateCustomerSchema),
  updateCustomer
);

/**
 * @route   DELETE /api/customers/:id
 * @desc    고객사 삭제 (비활성화)
 * @access  Private (Admin)
 */
router.delete('/:id', 
  authenticateToken,
  authorize(USER_ROLES.ROOT, USER_ROLES.SUPPLIER),
  deleteCustomer
);

export default router;
