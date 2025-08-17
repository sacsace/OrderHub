import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { AppError } from './errorHandler';

export const validate = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error } = schema.validate(req.body, { 
      abortEarly: false, // 모든 에러를 반환
      stripUnknown: true, // 알려지지 않은 필드 제거
    });

    if (error) {
      const errorMessage = error.details
        .map((detail) => detail.message)
        .join(', ');
      
      next(new AppError(`입력 데이터 검증 실패: ${errorMessage}`, 400));
      return;
    }

    next();
  };
};

// 쿼리 파라미터 검증
export const validateQuery = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error } = schema.validate(req.query, { 
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const errorMessage = error.details
        .map((detail) => detail.message)
        .join(', ');
      
      next(new AppError(`쿼리 파라미터 검증 실패: ${errorMessage}`, 400));
      return;
    }

    next();
  };
};

// 공통 검증 스키마들
export const schemas = {
  // UUID 검증
  uuid: Joi.string().uuid({ version: 'uuidv4' }).required(),
  
  // 페이지네이션
  pagination: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    sortBy: Joi.string().optional(),
    sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
  }),

  // 로그인
  login: Joi.object({
    username: Joi.string().alphanum().min(3).max(50).required()
      .messages({
        'string.alphanum': '사용자명은 영문자와 숫자만 포함해야 합니다',
        'string.min': '사용자명은 최소 3자 이상이어야 합니다',
        'string.max': '사용자명은 최대 50자까지 가능합니다',
      }),
    password: Joi.string().min(6).required()
      .messages({
        'string.min': '비밀번호는 최소 6자 이상이어야 합니다',
      }),
  }),

  // 사용자 생성
  createUser: Joi.object({
    username: Joi.string().alphanum().min(3).max(50).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required(),
    name: Joi.string().min(2).max(100).required(),
    role: Joi.string().valid('customer', 'staff', 'admin').required(),
    customerId: Joi.string().uuid().optional(),
  }),

  // 상품 생성
  createProduct: Joi.object({
    name: Joi.string().min(1).max(255).required(),
    categoryId: Joi.string().uuid().required(),
    description: Joi.string().optional(),
    unit: Joi.string().min(1).max(50).required(),
    specification: Joi.string().max(255).optional(),
    price: Joi.number().positive().precision(2).required(),
    supplier: Joi.string().max(255).optional(),
    inventoryType: Joi.string().valid('simple', 'detailed').default('simple'),
    stockQuantity: Joi.number().integer().min(0).optional(),
    isInStock: Joi.boolean().default(true),
    minOrderQuantity: Joi.number().integer().min(1).default(1),
  }),

  // 장바구니 아이템 추가
  addToCart: Joi.object({
    productId: Joi.string().uuid().required(),
    quantity: Joi.number().integer().min(1).required(),
  }),

  // 주문 생성
  createOrder: Joi.object({
    shippingAddress: Joi.string().min(10).required(),
    requestedDeliveryDate: Joi.date().greater('now').optional(),
    notes: Joi.string().max(1000).optional(),
    paymentMethod: Joi.string().valid('credit', 'prepaid', 'cash').default('credit'),
  }),

  // 주문 상태 업데이트
  updateOrderStatus: Joi.object({
    status: Joi.string().valid(
      'pending', 'confirmed', 'processing', 
      'picking', 'shipped', 'delivered', 'cancelled'
    ).required(),
    notes: Joi.string().max(1000).optional(),
    trackingNumber: Joi.string().max(100).optional(),
  }),
};
