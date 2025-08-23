import { Pool } from 'pg';
import { getPool } from '../database/connection';

// 트랜잭션 헬퍼
export const withTransaction = async <T>(
  callback: (client: any) => Promise<T>
): Promise<T> => {
  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// 재고 업데이트 (로그와 함께)
export const updateInventory = async (
  productId: string,
  quantityChange: number,
  type: 'add' | 'subtract' | 'set' | 'order',
  reason?: string,
  referenceId?: string,
  userId?: string
): Promise<void> => {
  await withTransaction(async (client) => {
    // 현재 재고 조회
    const productResult = await client.query(
      'SELECT stock_quantity FROM products WHERE id = $1',
      [productId]
    );

    if (productResult.rows.length === 0) {
      throw new Error('상품을 찾을 수 없습니다.');
    }

    const currentStock = productResult.rows[0].stock_quantity;
    let newStock: number;

    // 재고 계산
    switch (type) {
      case 'add':
        newStock = currentStock + quantityChange;
        break;
      case 'subtract':
        newStock = Math.max(0, currentStock - quantityChange);
        break;
      case 'set':
        newStock = quantityChange;
        break;
      case 'order':
        newStock = Math.max(0, currentStock - quantityChange);
        break;
      default:
        throw new Error('올바르지 않은 재고 업데이트 타입입니다.');
    }

    // 재고 업데이트
    await client.query(
      `UPDATE products 
       SET stock_quantity = $1, 
           is_in_stock = $2, 
           updated_at = CURRENT_TIMESTAMP 
       WHERE id = $3`,
      [newStock, newStock > 0, productId]
    );

    // 재고 로그 추가
    await client.query(
      `INSERT INTO inventory_logs 
       (product_id, type, quantity_before, quantity_after, quantity_change, reason, reference_id, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        productId,
        type,
        currentStock,
        newStock,
        type === 'set' ? newStock - currentStock : 
        type === 'add' ? quantityChange : -quantityChange,
        reason,
        referenceId,
        userId,
      ]
    );
  });
};

// 주문 번호 생성
export const generateOrderNumber = async (): Promise<string> => {
  const pool = getPool();
  
  // 오늘 날짜로 시작하는 주문 수 조회
  const dateString = new Date().toISOString().split('T')[0];
  if (!dateString) {
    throw new Error('날짜 생성에 실패했습니다.');
  }
  const today = dateString.replace(/-/g, '');
  const countResult = await pool.query(
    `SELECT COUNT(*) as count 
     FROM orders 
     WHERE order_number LIKE $1`,
    [`ORD-${today}-%`]
  );

  const orderCount = parseInt(countResult.rows[0].count) + 1;
  const orderNumber = `ORD-${today}-${orderCount.toString().padStart(4, '0')}`;

  return orderNumber;
};

// 사용자의 장바구니 조회
export const getUserCart = async (userId: string): Promise<any> => {
  const pool = getPool();
  
  const cartQuery = `
    SELECT 
      c.id as cart_id,
      ci.id as item_id,
      ci.product_id,
      p.name as product_name,
      p.unit,
      p.specification,
      ci.quantity,
      ci.unit_price,
      ci.quantity * ci.unit_price as total_price,
      p.image_url,
      p.is_in_stock,
      p.inventory_type,
      p.stock_quantity
    FROM carts c
    LEFT JOIN cart_items ci ON c.id = ci.cart_id
    LEFT JOIN products p ON ci.product_id = p.id
    WHERE c.user_id = $1
    ORDER BY ci.added_at DESC
  `;

  const result = await pool.query(cartQuery, [userId]);
  
  if (result.rows.length === 0) {
    return {
      cartId: null,
      items: [],
      totalAmount: 0,
    };
  }

  const cartId = result.rows[0].cart_id;
  const items = result.rows
    .filter(row => row.item_id) // 장바구니는 있지만 아이템이 없는 경우 제외
    .map(row => ({
      id: row.item_id,
      productId: row.product_id,
      productName: row.product_name,
      unit: row.unit,
      specification: row.specification,
      quantity: row.quantity,
      unitPrice: parseFloat(row.unit_price),
      totalPrice: parseFloat(row.total_price),
      imageUrl: row.image_url,
      isInStock: row.is_in_stock,
      inventoryType: row.inventory_type,
      stockQuantity: row.stock_quantity,
    }));

  const totalAmount = items.reduce((sum, item) => sum + item.totalPrice, 0);

  return {
    cartId,
    items,
    totalAmount,
  };
};

// 재고 충분 여부 확인
export const checkStockAvailability = async (
  productId: string,
  requestedQuantity: number
): Promise<{ available: boolean; currentStock: number; inventoryType: string }> => {
  const pool = getPool();
  
  const result = await pool.query(
    `SELECT stock_quantity, is_in_stock, inventory_type 
     FROM products 
     WHERE id = $1 AND is_active = true`,
    [productId]
  );

  if (result.rows.length === 0) {
    throw new Error('상품을 찾을 수 없습니다.');
  }

  const { stock_quantity, is_in_stock, inventory_type } = result.rows[0];

  // simple 타입인 경우 is_in_stock만 확인
  if (inventory_type === 'simple') {
    return {
      available: is_in_stock,
      currentStock: stock_quantity || 0,
      inventoryType: inventory_type,
    };
  }

  // detailed 타입인 경우 실제 재고 수량 확인
  return {
    available: stock_quantity >= requestedQuantity,
    currentStock: stock_quantity,
    inventoryType: inventory_type,
  };
};
