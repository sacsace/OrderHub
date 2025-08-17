import { Router } from 'express';
import {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
  validateCart
} from '../controllers/cartController';
import { authenticateToken, authorize } from '../middleware/authMiddleware';
import { validate } from '../middleware/validation';
import Joi from 'joi';

const router = Router();

// 장바구니에 추가 스키마
const addToCartSchema = Joi.object({
  productId: Joi.string().uuid().required()
    .messages({
      'string.uuid': '올바른 상품 ID 형식이어야 합니다',
      'any.required': '상품 ID를 입력해주세요',
    }),
  quantity: Joi.number().integer().min(1).required()
    .messages({
      'number.integer': '수량은 정수여야 합니다',
      'number.min': '수량은 1개 이상이어야 합니다',
      'any.required': '수량을 입력해주세요',
    }),
});

// 장바구니 아이템 수량 수정 스키마
const updateCartItemSchema = Joi.object({
  quantity: Joi.number().integer().min(1).required()
    .messages({
      'number.integer': '수량은 정수여야 합니다',
      'number.min': '수량은 1개 이상이어야 합니다',
      'any.required': '수량을 입력해주세요',
    }),
});

/**
 * @route   GET /api/cart
 * @desc    장바구니 조회
 * @access  Private (Customer only)
 */
router.get('/', 
  authenticateToken, 
  authorize('customer'), 
  getCart
);

/**
 * @route   POST /api/cart/items
 * @desc    장바구니에 상품 추가
 * @access  Private (Customer only)
 */
router.post('/items', 
  authenticateToken, 
  authorize('customer'),
  validate(addToCartSchema), 
  addToCart
);

/**
 * @route   PUT /api/cart/items/:itemId
 * @desc    장바구니 아이템 수량 수정
 * @access  Private (Customer only)
 */
router.put('/items/:itemId', 
  authenticateToken, 
  authorize('customer'),
  validate(updateCartItemSchema), 
  updateCartItem
);

/**
 * @route   DELETE /api/cart/items/:itemId
 * @desc    장바구니에서 아이템 삭제
 * @access  Private (Customer only)
 */
router.delete('/items/:itemId', 
  authenticateToken, 
  authorize('customer'), 
  removeFromCart
);

/**
 * @route   DELETE /api/cart
 * @desc    장바구니 비우기
 * @access  Private (Customer only)
 */
router.delete('/', 
  authenticateToken, 
  authorize('customer'), 
  clearCart
);

/**
 * @route   POST /api/cart/validate
 * @desc    장바구니 유효성 검사 (주문 전)
 * @access  Private (Customer only)
 */
router.post('/validate', 
  authenticateToken, 
  authorize('customer'), 
  validateCart
);

export default router;
