import { Router } from 'express';
import {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct
} from '../controllers/productController';
import { authenticateToken, authorize } from '../middleware/authMiddleware';
import { validate, validateQuery } from '../middleware/validation';
import Joi from 'joi';

const router = Router();

// 상품 검색/필터링 쿼리 스키마
const productFiltersSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  search: Joi.string().trim().optional(),
  categoryId: Joi.string().uuid().optional(),
  minPrice: Joi.number().positive().optional(),
  maxPrice: Joi.number().positive().optional(),
  inStockOnly: Joi.string().valid('true', 'false').default('false'),
  sortBy: Joi.string().valid('name', 'price', 'created_at').default('name'),
  sortOrder: Joi.string().valid('asc', 'desc').default('asc'),
});

// 상품 생성 스키마
const createProductSchema = Joi.object({
  name: Joi.string().trim().min(1).max(255).required()
    .messages({
      'string.empty': '상품명을 입력해주세요',
      'string.max': '상품명은 255자를 초과할 수 없습니다',
    }),
  categoryId: Joi.string().uuid().optional()
    .messages({
      'string.uuid': '올바른 카테고리 ID 형식이어야 합니다',
    }),
  description: Joi.string().trim().max(1000).optional(),
  unit: Joi.string().trim().min(1).max(50).required()
    .messages({
      'string.empty': '단위를 입력해주세요',
      'string.max': '단위는 50자를 초과할 수 없습니다',
    }),
  specification: Joi.string().trim().max(255).optional(),
  price: Joi.number().positive().precision(2).required()
    .messages({
      'number.positive': '가격은 0보다 커야 합니다',
      'any.required': '가격을 입력해주세요',
    }),
  supplier: Joi.string().trim().max(255).optional(),
  inventoryType: Joi.string().valid('simple', 'detailed').default('simple'),
  stockQuantity: Joi.number().integer().min(0).default(0),
  isInStock: Joi.boolean().default(true),
  minOrderQuantity: Joi.number().integer().min(1).default(1),
});

// 상품 수정 스키마
const updateProductSchema = Joi.object({
  name: Joi.string().trim().min(1).max(255).required(),
  categoryId: Joi.string().uuid().optional(),
  description: Joi.string().trim().max(1000).optional(),
  unit: Joi.string().trim().min(1).max(50).required(),
  specification: Joi.string().trim().max(255).optional(),
  price: Joi.number().positive().precision(2).required(),
  supplier: Joi.string().trim().max(255).optional(),
  inventoryType: Joi.string().valid('simple', 'detailed').required(),
  stockQuantity: Joi.number().integer().min(0).required(),
  isInStock: Joi.boolean().required(),
  minOrderQuantity: Joi.number().integer().min(1).required(),
});

/**
 * @route   GET /api/products
 * @desc    상품 목록 조회 (페이지네이션, 검색, 필터링 지원)
 * @access  Private
 * @query   {number} page - 페이지 번호 (기본값: 1)
 * @query   {number} limit - 페이지당 항목 수 (기본값: 20, 최대: 100)
 * @query   {string} search - 검색어 (상품명, 설명 검색)
 * @query   {string} categoryId - 카테고리 ID 필터
 * @query   {number} minPrice - 최소 가격 필터
 * @query   {number} maxPrice - 최대 가격 필터
 * @query   {string} inStockOnly - 재고 있는 상품만 조회 (true/false)
 * @query   {string} sortBy - 정렬 기준 (name/price/created_at)
 * @query   {string} sortOrder - 정렬 순서 (asc/desc)
 */
router.get('/', 
  authenticateToken, 
  validateQuery(productFiltersSchema), 
  getProducts
);

/**
 * @route   GET /api/products/:id
 * @desc    상품 상세 조회
 * @access  Private
 */
router.get('/:id', 
  authenticateToken, 
  getProduct
);

/**
 * @route   POST /api/products
 * @desc    새 상품 생성
 * @access  Private (Admin only)
 */
router.post('/', 
  authenticateToken, 
  authorize('admin'), 
  validate(createProductSchema), 
  createProduct
);

/**
 * @route   PUT /api/products/:id
 * @desc    상품 정보 수정
 * @access  Private (Admin only)
 */
router.put('/:id', 
  authenticateToken, 
  authorize('admin'), 
  validate(updateProductSchema), 
  updateProduct
);

/**
 * @route   DELETE /api/products/:id
 * @desc    상품 삭제 (소프트 삭제)
 * @access  Private (Admin only)
 */
router.delete('/:id', 
  authenticateToken, 
  authorize('admin'), 
  deleteProduct
);

export default router;
