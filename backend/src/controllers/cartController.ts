import { Request, Response, NextFunction } from 'express';
import { getPool } from '../database/connection';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/authMiddleware';
import { sendSuccess, sendCreated, sendUpdated, sendDeleted } from '../utils/response';
import { getUserCart, checkStockAvailability, withTransaction } from '../utils/database';

// 장바구니 조회
export const getCart = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AppError('인증이 필요합니다.', 401);
    }

    const cart = await getUserCart(req.user!.id);
    
    sendSuccess(res, cart, '장바구니를 조회했습니다.');
  }
);

// 장바구니에 상품 추가
export const addToCart = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    const { productId, quantity } = req.body;
    
    if (!req.user) {
      throw new AppError('인증이 필요합니다.', 401);
    }

    const pool = getPool();

    // 상품 정보 조회
    const productQuery = `
      SELECT id, name, price, min_order_quantity, inventory_type, stock_quantity, is_in_stock, is_active
      FROM products 
      WHERE id = $1 AND is_active = true
    `;
    
    const productResult = await pool.query(productQuery, [productId]);
    
    if (productResult.rows.length === 0) {
      throw new AppError('상품을 찾을 수 없습니다.', 404);
    }

    const product = productResult.rows[0];

    // 재고 확인
    const stockCheck = await checkStockAvailability(productId, quantity);
    if (!stockCheck.available) {
      throw new AppError('재고가 부족합니다.', 400);
    }

    // 최소 주문 수량 확인
    if (quantity < product.min_order_quantity) {
      throw new AppError(`최소 주문 수량은 ${product.min_order_quantity}개입니다.`, 400);
    }

    await withTransaction(async (client) => {
      // 사용자의 장바구니 조회 또는 생성
      let cartResult = await client.query(
        'SELECT id FROM carts WHERE user_id = $1',
        [req.user!.id]
      );

      let cartId;
      if (cartResult.rows.length === 0) {
        // 장바구니가 없으면 생성
        const newCartResult = await client.query(
          'INSERT INTO carts (user_id) VALUES ($1) RETURNING id',
          [req.user!.id]
        );
        cartId = newCartResult.rows[0].id;
      } else {
        cartId = cartResult.rows[0].id;
      }

      // 이미 장바구니에 있는 상품인지 확인
      const existingItemResult = await client.query(
        'SELECT id, quantity FROM cart_items WHERE cart_id = $1 AND product_id = $2',
        [cartId, productId]
      );

      if (existingItemResult.rows.length > 0) {
        // 기존 아이템 수량 업데이트
        const existingItem = existingItemResult.rows[0];
        const newQuantity = existingItem.quantity + quantity;

        // 재고 재확인
        const stockRecheck = await checkStockAvailability(productId, newQuantity);
        if (!stockRecheck.available) {
          throw new AppError('재고가 부족합니다.', 400);
        }

        await client.query(
          `UPDATE cart_items 
           SET quantity = $1, unit_price = $2, updated_at = CURRENT_TIMESTAMP 
           WHERE id = $3`,
          [newQuantity, product.price, existingItem.id]
        );
      } else {
        // 새 아이템 추가
        await client.query(
          `INSERT INTO cart_items (cart_id, product_id, quantity, unit_price)
           VALUES ($1, $2, $3, $4)`,
          [cartId, productId, quantity, product.price]
        );
      }
    });

    // 업데이트된 장바구니 조회
    const updatedCart = await getUserCart(req.user!.id);
    
    sendSuccess(res, updatedCart, '장바구니에 상품이 추가되었습니다.');
  }
);

// 장바구니 아이템 수량 수정
export const updateCartItem = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    const { itemId } = req.params;
    const { quantity } = req.body;
    
    if (!req.user) {
      throw new AppError('인증이 필요합니다.', 401);
    }

    if (quantity <= 0) {
      throw new AppError('수량은 1개 이상이어야 합니다.', 400);
    }

    const pool = getPool();

    // 장바구니 아이템 조회 (권한 확인 포함)
    const itemQuery = `
      SELECT 
        ci.id, ci.cart_id, ci.product_id, ci.quantity as current_quantity,
        c.user_id,
        p.name, p.price, p.min_order_quantity, p.inventory_type, 
        p.stock_quantity, p.is_in_stock, p.is_active
      FROM cart_items ci
      JOIN carts c ON ci.cart_id = c.id
      JOIN products p ON ci.product_id = p.id
      WHERE ci.id = $1 AND c.user_id = $2 AND p.is_active = true
    `;

    const itemResult = await pool.query(itemQuery, [itemId, req.user!.id]);
    
    if (itemResult.rows.length === 0) {
      throw new AppError('장바구니 아이템을 찾을 수 없습니다.', 404);
    }

    const item = itemResult.rows[0];

    // 최소 주문 수량 확인
    if (quantity < item.min_order_quantity) {
      throw new AppError(`최소 주문 수량은 ${item.min_order_quantity}개입니다.`, 400);
    }

    // 재고 확인
    const stockCheck = await checkStockAvailability(item.product_id, quantity);
    if (!stockCheck.available) {
      throw new AppError('재고가 부족합니다.', 400);
    }

    // 수량 업데이트
    await pool.query(
      `UPDATE cart_items 
       SET quantity = $1, unit_price = $2, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $3`,
      [quantity, item.price, itemId]
    );

    // 업데이트된 장바구니 조회
    const updatedCart = await getUserCart(req.user!.id);
    
    sendSuccess(res, updatedCart, '장바구니 수량이 수정되었습니다.');
  }
);

// 장바구니 아이템 삭제
export const removeFromCart = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    const { itemId } = req.params;
    
    if (!req.user) {
      throw new AppError('인증이 필요합니다.', 401);
    }

    const pool = getPool();

    // 장바구니 아이템 조회 (권한 확인 포함)
    const itemQuery = `
      SELECT ci.id, c.user_id
      FROM cart_items ci
      JOIN carts c ON ci.cart_id = c.id
      WHERE ci.id = $1 AND c.user_id = $2
    `;

    const itemResult = await pool.query(itemQuery, [itemId, req.user!.id]);
    
    if (itemResult.rows.length === 0) {
      throw new AppError('장바구니 아이템을 찾을 수 없습니다.', 404);
    }

    // 아이템 삭제
    await pool.query('DELETE FROM cart_items WHERE id = $1', [itemId]);

    sendDeleted(res, '장바구니에서 상품이 삭제되었습니다.');
  }
);

// 장바구니 비우기
export const clearCart = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AppError('인증이 필요합니다.', 401);
    }

    const pool = getPool();

    // 사용자의 장바구니 조회
    const cartResult = await pool.query(
      'SELECT id FROM carts WHERE user_id = $1',
      [req.user!.id]
    );

    if (cartResult.rows.length === 0) {
      throw new AppError('장바구니를 찾을 수 없습니다.', 404);
    }

    const cartId = cartResult.rows[0].id;

    // 모든 아이템 삭제
    await pool.query('DELETE FROM cart_items WHERE cart_id = $1', [cartId]);

    sendSuccess(res, null, '장바구니가 비워졌습니다.');
  }
);

// 장바구니 유효성 검사 (주문 전)
export const validateCart = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AppError('인증이 필요합니다.', 401);
    }

    const cart = await getUserCart(req.user!.id);
    
    if (!cart || cart.items.length === 0) {
      throw new AppError('장바구니가 비어있습니다.', 400);
    }

    const validationResults = [];
    let hasErrors = false;

    // 각 아이템의 유효성 검사
    for (const item of cart.items) {
      const result = {
        itemId: item.id,
        productId: item.productId,
        productName: item.productName,
        isValid: true,
        errors: [] as string[],
      };

      try {
        // 재고 확인
        const stockCheck = await checkStockAvailability(item.productId, item.quantity);
        if (!stockCheck.available) {
          result.isValid = false;
          result.errors.push('재고가 부족합니다.');
          hasErrors = true;
        }

        // 최소 주문 수량 확인 (DB에서 최신 정보 조회)
        const pool = getPool();
        const productResult = await pool.query(
          'SELECT min_order_quantity, is_active FROM products WHERE id = $1',
          [item.productId]
        );

        if (productResult.rows.length === 0 || !productResult.rows[0].is_active) {
          result.isValid = false;
          result.errors.push('상품이 더 이상 판매되지 않습니다.');
          hasErrors = true;
        } else {
          const minOrderQuantity = productResult.rows[0].min_order_quantity;
          if (item.quantity < minOrderQuantity) {
            result.isValid = false;
            result.errors.push(`최소 주문 수량은 ${minOrderQuantity}개입니다.`);
            hasErrors = true;
          }
        }
      } catch (error) {
        result.isValid = false;
        result.errors.push('상품 정보를 확인할 수 없습니다.');
        hasErrors = true;
      }

      validationResults.push(result);
    }

    const response = {
      isValid: !hasErrors,
      totalAmount: cart.totalAmount,
      itemCount: cart.items.length,
      validationResults,
    };

    sendSuccess(res, response, hasErrors ? '장바구니에 문제가 있습니다.' : '장바구니가 유효합니다.');
  }
);
