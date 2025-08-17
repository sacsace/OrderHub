import { Router } from 'express';
import { 
  login, 
  getCurrentUser, 
  logout, 
  createUser, 
  changePassword 
} from '../controllers/authController';
import { authenticateToken, authorize } from '../middleware/authMiddleware';
import { validate } from '../middleware/validation';
import Joi from 'joi';

const router = Router();

// 로그인 스키마
const loginSchema = Joi.object({
  username: Joi.string().alphanum().min(3).max(50).required()
    .messages({
      'string.alphanum': '사용자명은 영문자와 숫자만 포함해야 합니다',
      'string.min': '사용자명은 최소 3자 이상이어야 합니다',
      'string.max': '사용자명은 최대 50자까지 가능합니다',
      'any.required': '사용자명을 입력해주세요',
    }),
  password: Joi.string().min(6).required()
    .messages({
      'string.min': '비밀번호는 최소 6자 이상이어야 합니다',
      'any.required': '비밀번호를 입력해주세요',
    }),
});

// 사용자 생성 스키마
const createUserSchema = Joi.object({
  username: Joi.string().alphanum().min(3).max(50).required(),
  email: Joi.string().email().required()
    .messages({
      'string.email': '올바른 이메일 형식을 입력해주세요',
      'any.required': '이메일을 입력해주세요',
    }),
  password: Joi.string().min(6).required(),
  name: Joi.string().min(2).max(100).required()
    .messages({
      'string.min': '이름은 최소 2자 이상이어야 합니다',
      'any.required': '이름을 입력해주세요',
    }),
  role: Joi.string().valid('customer', 'staff', 'admin').required()
    .messages({
      'any.only': '역할은 customer, staff, admin 중 하나여야 합니다',
      'any.required': '역할을 선택해주세요',
    }),
  customerId: Joi.string().uuid().optional()
    .messages({
      'string.uuid': '올바른 고객사 ID 형식이어야 합니다',
    }),
});

// 비밀번호 변경 스키마
const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required()
    .messages({
      'any.required': '현재 비밀번호를 입력해주세요',
    }),
  newPassword: Joi.string().min(6).required()
    .messages({
      'string.min': '새 비밀번호는 최소 6자 이상이어야 합니다',
      'any.required': '새 비밀번호를 입력해주세요',
    }),
});

/**
 * @route   POST /api/auth/login
 * @desc    사용자 로그인
 * @access  Public
 */
router.post('/login', validate(loginSchema), login);

/**
 * @route   GET /api/auth/me
 * @desc    현재 로그인한 사용자 정보 조회
 * @access  Private
 */
router.get('/me', authenticateToken, getCurrentUser);

/**
 * @route   POST /api/auth/logout
 * @desc    로그아웃 (클라이언트에서 토큰 삭제)
 * @access  Private
 */
router.post('/logout', authenticateToken, logout);

/**
 * @route   POST /api/auth/users
 * @desc    새 사용자 생성 (관리자 전용)
 * @access  Private (Admin only)
 */
router.post('/users', 
  authenticateToken, 
  authorize('admin'), 
  validate(createUserSchema), 
  createUser
);

/**
 * @route   PUT /api/auth/change-password
 * @desc    비밀번호 변경
 * @access  Private
 */
router.put('/change-password', 
  authenticateToken, 
  validate(changePasswordSchema), 
  changePassword
);

export default router;
