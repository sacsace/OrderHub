import { Router } from 'express';
import {
  getUsers,
  getUser,
  createUser,
  updateUser,
  resetUserPassword,
  deleteUser
} from '../controllers/userController';
import { authenticateToken, authorize } from '../middleware/authMiddleware';
import { validate, validateQuery } from '../middleware/validation';
import { USER_ROLES } from '../constants/roles';
import Joi from 'joi';

const router = Router();

// 사용자 목록 조회 쿼리 스키마
const userFiltersSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  search: Joi.string().max(100).optional(),
  role: Joi.string().valid('customer', 'staff', 'admin').optional(),
  isActive: Joi.string().valid('true', 'false').optional(),
  sortBy: Joi.string().valid('created_at', 'name', 'username', 'email', 'role', 'last_login_at').default('created_at'),
  sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
});

// 사용자 생성 스키마
const createUserSchema = Joi.object({
  username: Joi.string().alphanum().min(3).max(30).required()
    .messages({
      'string.empty': '사용자명을 입력해주세요',
      'string.alphanum': '사용자명은 영문과 숫자만 사용 가능합니다',
      'string.min': '사용자명은 최소 3자 이상이어야 합니다',
      'string.max': '사용자명은 최대 30자까지 가능합니다',
    }),
  email: Joi.string().email().required()
    .messages({
      'string.empty': '이메일을 입력해주세요',
      'string.email': '올바른 이메일 형식을 입력해주세요',
    }),
  password: Joi.string().min(8).max(100).required()
    .messages({
      'string.empty': '비밀번호를 입력해주세요',
      'string.min': '비밀번호는 최소 8자 이상이어야 합니다',
      'string.max': '비밀번호는 최대 100자까지 가능합니다',
    }),
  name: Joi.string().min(2).max(100).required()
    .messages({
      'string.empty': '이름을 입력해주세요',
      'string.min': '이름은 최소 2자 이상이어야 합니다',
      'string.max': '이름은 최대 100자까지 가능합니다',
    }),
  role: Joi.string().valid('customer', 'staff', 'admin').required()
    .messages({
      'any.only': '역할은 customer, staff, admin 중 하나여야 합니다',
    }),
  customerId: Joi.string().uuid().optional()
    .messages({
      'string.uuid': '올바른 고객사 ID 형식이어야 합니다',
    }),
});

// 사용자 수정 스키마
const updateUserSchema = Joi.object({
  email: Joi.string().email().optional()
    .messages({
      'string.email': '올바른 이메일 형식을 입력해주세요',
    }),
  name: Joi.string().min(2).max(100).optional()
    .messages({
      'string.min': '이름은 최소 2자 이상이어야 합니다',
      'string.max': '이름은 최대 100자까지 가능합니다',
    }),
  role: Joi.string().valid('customer', 'staff', 'admin').optional()
    .messages({
      'any.only': '역할은 customer, staff, admin 중 하나여야 합니다',
    }),
  customerId: Joi.string().uuid().optional()
    .messages({
      'string.uuid': '올바른 고객사 ID 형식이어야 합니다',
    }),
  isActive: Joi.boolean().optional(),
});

// 비밀번호 재설정 스키마
const resetPasswordSchema = Joi.object({
  newPassword: Joi.string().min(8).max(100).required()
    .messages({
      'string.empty': '새 비밀번호를 입력해주세요',
      'string.min': '비밀번호는 최소 8자 이상이어야 합니다',
      'string.max': '비밀번호는 최대 100자까지 가능합니다',
    }),
});

/**
 * @route   GET /api/users
 * @desc    사용자 목록 조회
 * @access  Private (Admin)
 */
router.get('/', 
  authenticateToken,
  authorize(USER_ROLES.ROOT, USER_ROLES.SUPPLIER),
  validateQuery(userFiltersSchema),
  getUsers
);

/**
 * @route   GET /api/users/:id
 * @desc    사용자 상세 조회
 * @access  Private (Admin)
 */
router.get('/:id', 
  authenticateToken,
  authorize(USER_ROLES.ROOT, USER_ROLES.SUPPLIER),
  getUser
);

/**
 * @route   POST /api/users
 * @desc    사용자 생성
 * @access  Private (Admin)
 */
router.post('/', 
  authenticateToken,
  authorize(USER_ROLES.ROOT, USER_ROLES.SUPPLIER),
  validate(createUserSchema),
  createUser
);

/**
 * @route   PUT /api/users/:id
 * @desc    사용자 정보 수정
 * @access  Private (Admin)
 */
router.put('/:id', 
  authenticateToken,
  authorize(USER_ROLES.ROOT, USER_ROLES.SUPPLIER),
  validate(updateUserSchema),
  updateUser
);

/**
 * @route   PUT /api/users/:id/reset-password
 * @desc    사용자 비밀번호 재설정
 * @access  Private (Admin)
 */
router.put('/:id/reset-password', 
  authenticateToken,
  authorize(USER_ROLES.ROOT, USER_ROLES.SUPPLIER),
  validate(resetPasswordSchema),
  resetUserPassword
);

/**
 * @route   DELETE /api/users/:id
 * @desc    사용자 삭제 (비활성화)
 * @access  Private (Admin)
 */
router.delete('/:id', 
  authenticateToken,
  authorize(USER_ROLES.ROOT, USER_ROLES.SUPPLIER),
  deleteUser
);

export default router;
