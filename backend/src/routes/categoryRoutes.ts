import { Router } from 'express';
import {
  getCategories,
  getFlatCategories,
  getCategoryWithProductCount,
  getCategory,
  createCategory,
  updateCategory,
  deleteCategory
} from '../controllers/categoryController';
import { authenticateToken, authorize } from '../middleware/authMiddleware';
import { validate } from '../middleware/validation';
import Joi from 'joi';

const router = Router();

// 카테고리 생성 스키마
const createCategorySchema = Joi.object({
  name: Joi.string().trim().min(1).max(100).required()
    .messages({
      'string.empty': '카테고리명을 입력해주세요',
      'string.max': '카테고리명은 100자를 초과할 수 없습니다',
    }),
  parentId: Joi.string().uuid().optional()
    .messages({
      'string.uuid': '올바른 부모 카테고리 ID 형식이어야 합니다',
    }),
  description: Joi.string().trim().max(500).optional(),
  sortOrder: Joi.number().integer().min(0).default(0),
});

// 카테고리 수정 스키마
const updateCategorySchema = Joi.object({
  name: Joi.string().trim().min(1).max(100).required(),
  parentId: Joi.string().uuid().optional(),
  description: Joi.string().trim().max(500).optional(),
  sortOrder: Joi.number().integer().min(0).required(),
});

/**
 * @route   GET /api/categories
 * @desc    카테고리 목록 조회 (계층 구조)
 * @access  Private
 */
router.get('/', 
  authenticateToken, 
  getCategories
);

/**
 * @route   GET /api/categories/flat
 * @desc    카테고리 플랫 목록 조회 (셀렉트박스용)
 * @access  Private
 */
router.get('/flat', 
  authenticateToken, 
  getFlatCategories
);

/**
 * @route   GET /api/categories/with-count
 * @desc    카테고리별 상품 개수와 함께 조회
 * @access  Private
 */
router.get('/with-count', 
  authenticateToken, 
  getCategoryWithProductCount
);

/**
 * @route   GET /api/categories/:id
 * @desc    카테고리 상세 조회
 * @access  Private
 */
router.get('/:id', 
  authenticateToken, 
  getCategory
);

/**
 * @route   POST /api/categories
 * @desc    새 카테고리 생성
 * @access  Private (Admin only)
 */
router.post('/', 
  authenticateToken, 
  authorize('admin'), 
  validate(createCategorySchema), 
  createCategory
);

/**
 * @route   PUT /api/categories/:id
 * @desc    카테고리 정보 수정
 * @access  Private (Admin only)
 */
router.put('/:id', 
  authenticateToken, 
  authorize('admin'), 
  validate(updateCategorySchema), 
  updateCategory
);

/**
 * @route   DELETE /api/categories/:id
 * @desc    카테고리 삭제 (소프트 삭제)
 * @access  Private (Admin only)
 */
router.delete('/:id', 
  authenticateToken, 
  authorize('admin'), 
  deleteCategory
);

export default router;
