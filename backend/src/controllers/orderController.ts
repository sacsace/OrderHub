import { Request, Response, NextFunction } from 'express';
import { getPool } from '../database/connection';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/authMiddleware';
import { sendSuccess, sendPaginatedSuccess, sendCreated, sendUpdated, calculatePagination } from '../utils/response';
import { withTransaction, generateOrderNumber, getUserCart, updateInventory } from '../utils/database';

// 주문 목록 조회
export const getOrders = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AppError('인증이 필요합니다.', 401);
    }

    const user = req.user; // 타입 가드를 위한 지역 변수
    const pool = getPool();
    const {
      page = 1,
      limit = 20,
      status = '',
      startDate = '',
      endDate = '',
      customerId = '',
      sortBy = 'created_at',
      sortOrder = 'desc'
    } = req.query;

    const { offset, limit: validLimit } = calculatePagination(
      parseInt(page as string),
      parseInt(limit as string)
    );

    // WHERE 조건 구성
    const conditions: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    // 권한에 따른 필터링
    if (user.role === 'customer') {
      // 고객은 자신의 주문만 조회
      conditions.push(`c.id = $${paramIndex}`);
      values.push(user.customerId);
      paramIndex++;
    } else if (customerId && typeof customerId === 'string') {
      // 직원/관리자는 특정 고객사 주문 필터링 가능
      conditions.push(`c.id = $${paramIndex}`);
      values.push(customerId);
      paramIndex++;
    }

    // 상태 필터
    if (status && typeof status === 'string') {
      conditions.push(`o.status = $${paramIndex}`);
      values.push(status);
      paramIndex++;
    }

    // 날짜 범위 필터
    if (startDate && typeof startDate === 'string') {
      conditions.push(`o.created_at >= $${paramIndex}`);
      values.push(startDate);
      paramIndex++;
    }

    if (endDate && typeof endDate === 'string') {
      conditions.push(`o.created_at <= $${paramIndex}::date + INTERVAL '1 day'`);
      values.push(endDate);
      paramIndex++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // 정렬 옵션 검증
    const validSortBy = ['created_at', 'order_number', 'total_amount', 'status'];
    const validSortOrder = ['asc', 'desc'];
    const finalSortBy = validSortBy.includes(sortBy as string) ? String(sortBy) : 'created_at';
    const finalSortOrder = validSortOrder.includes(sortOrder as string) ? String(sortOrder) : 'desc';

    // 총 개수 조회
    const countQuery = `
      SELECT COUNT(*) as total
      FROM orders o
      JOIN customers c ON o.customer_id = c.id
      ${whereClause}
    `;

    const countResult = await pool.query(countQuery, values);
    const total = parseInt(countResult.rows[0].total);

    // 주문 목록 조회
    const ordersQuery = `
      SELECT 
        o.id, o.order_number, o.customer_id, o.status, o.total_amount,
        o.shipping_address, o.requested_delivery_date, o.payment_method, o.notes,
        o.tracking_number, o.created_at, o.updated_at,
        c.company_name, c.contact_person,
        u.name as created_by_name,
        COUNT(oi.id) as item_count
      FROM orders o
      JOIN customers c ON o.customer_id = c.id
      LEFT JOIN users u ON o.created_by = u.id
      LEFT JOIN order_items oi ON o.id = oi.order_id
      ${whereClause}
      GROUP BY o.id, c.company_name, c.contact_person, u.name
      ORDER BY o.${finalSortBy} ${finalSortOrder.toUpperCase()}
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    values.push(validLimit, offset);

    const ordersResult = await pool.query(ordersQuery, values);

    const orders = ordersResult.rows.map(row => ({
      id: row.id,
      orderNumber: row.order_number,
      customerId: row.customer_id,
      customerName: row.company_name,
      contactPerson: row.contact_person,
      status: row.status,
      totalAmount: parseFloat(row.total_amount),
      shippingAddress: row.shipping_address,
      requestedDeliveryDate: row.requested_delivery_date,
      paymentMethod: row.payment_method,
      notes: row.notes,
      trackingNumber: row.tracking_number,
      createdByName: row.created_by_name,
      itemCount: parseInt(row.item_count),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));

    sendPaginatedSuccess(res, orders, {
      page: parseInt(page as string),
      limit: validLimit,
      total,
    }, '주문 목록을 조회했습니다.');
  }
);

// 주문 상세 조회
export const getOrder = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    const { id } = req.params;
    
    if (!req.user) {
      throw new AppError('인증이 필요합니다.', 401);
    }

    const user = req.user; // 타입 가드를 위한 지역 변수
    const pool = getPool();

    // 기본 주문 정보 조회
    let orderQuery = `
      SELECT 
        o.id, o.order_number, o.customer_id, o.status, o.total_amount,
        o.shipping_address, o.requested_delivery_date, o.payment_method, o.notes,
        o.tracking_number, o.created_at, o.updated_at,
        c.company_name, c.contact_person, c.email as customer_email, c.phone as customer_phone,
        u.name as created_by_name
      FROM orders o
      JOIN customers c ON o.customer_id = c.id
      LEFT JOIN users u ON o.created_by = u.id
      WHERE o.id = $1
    `;

    const queryParams = [id];

    // 고객은 자신의 주문만 조회 가능
    if (user.role === 'customer') {
      orderQuery += ' AND c.id = $2';
      queryParams.push(user.customerId!);
    }

    const orderResult = await pool.query(orderQuery, queryParams);

    if (orderResult.rows.length === 0) {
      throw new AppError('주문을 찾을 수 없습니다.', 404);
    }

    const orderRow = orderResult.rows[0];

    // 주문 아이템 조회
    const itemsQuery = `
      SELECT 
        oi.id, oi.product_id, oi.quantity, oi.unit_price, oi.total_price,
        p.name as product_name, p.unit, p.specification, p.image_url,
        c.name as category_name
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE oi.order_id = $1
      ORDER BY oi.created_at
    `;

    const itemsResult = await pool.query(itemsQuery, [id]);

    const items = itemsResult.rows.map(row => ({
      id: row.id,
      productId: row.product_id,
      productName: row.product_name,
      quantity: row.quantity,
      unitPrice: parseFloat(row.unit_price),
      totalPrice: parseFloat(row.total_price),
      unit: row.unit,
      specification: row.specification,
      imageUrl: row.image_url,
      categoryName: row.category_name,
    }));

    // 주문 이력 조회 (상태 변경 내역)
    const historyQuery = `
      SELECT 
        status, notes, created_at, created_by,
        u.name as created_by_name
      FROM order_status_history osh
      LEFT JOIN users u ON osh.created_by = u.id
      WHERE osh.order_id = $1
      ORDER BY osh.created_at DESC
    `;

    const historyResult = await pool.query(historyQuery, [id]);

    const statusHistory = historyResult.rows.map(row => ({
      status: row.status,
      notes: row.notes,
      createdAt: row.created_at,
      createdByName: row.created_by_name || '시스템',
    }));

    const order = {
      id: orderRow.id,
      orderNumber: orderRow.order_number,
      customerId: orderRow.customer_id,
      customerName: orderRow.company_name,
      contactPerson: orderRow.contact_person,
      customerEmail: orderRow.customer_email,
      customerPhone: orderRow.customer_phone,
      status: orderRow.status,
      totalAmount: parseFloat(orderRow.total_amount),
      shippingAddress: orderRow.shipping_address,
      requestedDeliveryDate: orderRow.requested_delivery_date,
      paymentMethod: orderRow.payment_method,
      notes: orderRow.notes,
      trackingNumber: orderRow.tracking_number,
      createdByName: orderRow.created_by_name,
      items,
      statusHistory,
      createdAt: orderRow.created_at,
      updatedAt: orderRow.updated_at,
    };

    sendSuccess(res, order, '주문 정보를 조회했습니다.');
  }
);

// 주문 생성 (고객용)
export const createOrder = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    const { shippingAddress, requestedDeliveryDate, notes, paymentMethod = 'credit' } = req.body;
    
    if (!req.user || req.user.role !== 'customer' || !req.user.customerId) {
      throw new AppError('고객만 주문을 생성할 수 있습니다.', 403);
    }

    const user = req.user; // 타입 가드를 위한 지역 변수
    const pool = getPool();

    // 장바구니 조회
    const cart = await getUserCart(user.id);
    
    if (!cart || cart.items.length === 0) {
      throw new AppError('장바구니가 비어있습니다.', 400);
    }

    // 재고 검증
    for (const item of cart.items) {
      if (!item.isInStock) {
        throw new AppError(`${item.productName}이(가) 품절되었습니다.`, 400);
      }

      // 상세 재고 관리인 경우 수량 체크
      if (item.inventoryType === 'detailed' && item.quantity > item.stockQuantity) {
        throw new AppError(`${item.productName}의 재고가 부족합니다. (요청: ${item.quantity}개, 재고: ${item.stockQuantity}개)`, 400);
      }
    }

    const orderId = await withTransaction(async (client) => {
      // 주문 번호 생성
      const orderNumber = await generateOrderNumber();

      // 주문 생성
      const orderQuery = `
        INSERT INTO orders (
          order_number, customer_id, status, total_amount, shipping_address,
          requested_delivery_date, payment_method, notes, created_by
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING id
      `;

      const orderResult = await client.query(orderQuery, [
        orderNumber,
        user.customerId,
        'pending',
        cart.totalAmount,
        shippingAddress,
        requestedDeliveryDate || null,
        paymentMethod,
        notes || null,
        user.id
      ]);

      const orderId = orderResult.rows[0].id;

      // 주문 아이템 생성
      for (const item of cart.items) {
        await client.query(
          `INSERT INTO order_items (order_id, product_id, quantity, unit_price, total_price)
           VALUES ($1, $2, $3, $4, $5)`,
          [orderId, item.productId, item.quantity, item.unitPrice, item.totalPrice]
        );

        // 재고 차감 (상세 재고 관리인 경우만)
        if (item.inventoryType === 'detailed') {
          await updateInventory(
            item.productId,
            item.quantity,
            'order',
            `주문 ${orderNumber}`,
            orderId,
            user.id
          );
        }
      }

      // 주문 상태 이력 추가
      await client.query(
        `INSERT INTO order_status_history (order_id, status, notes, created_by)
         VALUES ($1, $2, $3, $4)`,
        [orderId, 'pending', '주문이 생성되었습니다.', user.id]
      );

      // 장바구니 비우기
      await client.query(
        'DELETE FROM cart_items WHERE cart_id = $1',
        [cart.cartId]
      );

      return orderId;
    });

    // 생성된 주문 조회
    const newOrderQuery = `
      SELECT 
        o.id, o.order_number, o.customer_id, o.status, o.total_amount,
        o.shipping_address, o.requested_delivery_date, o.payment_method, o.notes,
        o.created_at, o.updated_at,
        c.company_name, c.contact_person
      FROM orders o
      JOIN customers c ON o.customer_id = c.id
      WHERE o.id = $1
    `;

    const newOrderResult = await pool.query(newOrderQuery, [orderId]);
    const newOrder = newOrderResult.rows[0];

    const responseData = {
      id: newOrder.id,
      orderNumber: newOrder.order_number,
      customerId: newOrder.customer_id,
      customerName: newOrder.company_name,
      contactPerson: newOrder.contact_person,
      status: newOrder.status,
      totalAmount: parseFloat(newOrder.total_amount),
      shippingAddress: newOrder.shipping_address,
      requestedDeliveryDate: newOrder.requested_delivery_date,
      paymentMethod: newOrder.payment_method,
      notes: newOrder.notes,
      createdAt: newOrder.created_at,
      updatedAt: newOrder.updated_at,
    };

    sendCreated(res, responseData, '주문이 성공적으로 생성되었습니다.');
  }
);

// 주문 상태 업데이트 (직원/관리자용)
export const updateOrderStatus = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    const { id } = req.params;
    const { status, notes, trackingNumber } = req.body;
    
    if (!req.user) {
      throw new AppError('인증이 필요합니다.', 401);
    }

    const user = req.user; // 타입 가드를 위한 지역 변수
    const pool = getPool();

    // 주문 존재 확인
    const existingOrderResult = await pool.query(
      'SELECT id, status as current_status, order_number FROM orders WHERE id = $1',
      [id]
    );

    if (existingOrderResult.rows.length === 0) {
      throw new AppError('주문을 찾을 수 없습니다.', 404);
    }

    const currentOrder = existingOrderResult.rows[0];

    // 상태 변경 유효성 검증
    const validStatusTransitions: { [key: string]: string[] } = {
      'pending': ['confirmed', 'cancelled'],
      'confirmed': ['processing', 'cancelled'],
      'processing': ['picking', 'cancelled'],
      'picking': ['shipped'],
      'shipped': ['delivered'],
      'delivered': [],
      'cancelled': []
    };

    if (!validStatusTransitions[currentOrder.current_status]?.includes(status)) {
      throw new AppError(`${currentOrder.current_status}에서 ${status}로 변경할 수 없습니다.`, 400);
    }

    await withTransaction(async (client) => {
      // 주문 상태 업데이트
      const updateFields = ['status = $2', 'updated_at = CURRENT_TIMESTAMP'];
      const updateValues = [id, status];
      let paramIndex = 3;

      if (trackingNumber !== undefined) {
        updateFields.push(`tracking_number = $${paramIndex}`);
        updateValues.push(trackingNumber);
        paramIndex++;
      }

      await client.query(
        `UPDATE orders SET ${updateFields.join(', ')} WHERE id = $1`,
        updateValues
      );

      // 상태 변경 이력 추가
      await client.query(
        `INSERT INTO order_status_history (order_id, status, notes, created_by)
         VALUES ($1, $2, $3, $4)`,
        [id, status, notes || null, user.id]
      );

      // 주문 취소 시 재고 복구 (상세 재고 관리인 경우만)
      if (status === 'cancelled') {
        const orderItemsResult = await client.query(
          `SELECT oi.product_id, oi.quantity, p.inventory_type
           FROM order_items oi
           JOIN products p ON oi.product_id = p.id
           WHERE oi.order_id = $1`,
          [id]
        );

        for (const item of orderItemsResult.rows) {
          if (item.inventory_type === 'detailed') {
            await updateInventory(
              item.product_id,
              item.quantity,
              'add',
              `주문 취소 - ${currentOrder.order_number}`,
              id,
              user.id
            );
          }
        }
      }
    });

    // 업데이트된 주문 조회
    const updatedOrderResult = await pool.query(
      `SELECT 
        o.id, o.order_number, o.customer_id, o.status, o.total_amount,
        o.shipping_address, o.requested_delivery_date, o.payment_method, o.notes,
        o.tracking_number, o.created_at, o.updated_at,
        c.company_name, c.contact_person
      FROM orders o
      JOIN customers c ON o.customer_id = c.id
      WHERE o.id = $1`,
      [id]
    );

    const updatedOrder = updatedOrderResult.rows[0];

    const responseData = {
      id: updatedOrder.id,
      orderNumber: updatedOrder.order_number,
      customerId: updatedOrder.customer_id,
      customerName: updatedOrder.company_name,
      contactPerson: updatedOrder.contact_person,
      status: updatedOrder.status,
      totalAmount: parseFloat(updatedOrder.total_amount),
      shippingAddress: updatedOrder.shipping_address,
      requestedDeliveryDate: updatedOrder.requested_delivery_date,
      paymentMethod: updatedOrder.payment_method,
      notes: updatedOrder.notes,
      trackingNumber: updatedOrder.tracking_number,
      createdAt: updatedOrder.created_at,
      updatedAt: updatedOrder.updated_at,
    };

    sendUpdated(res, responseData, '주문 상태가 업데이트되었습니다.');
  }
);

// 주문 통계 조회 (직원/관리자용)
export const getOrderStats = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AppError('인증이 필요합니다.', 401);
    }

    const user = req.user; // 타입 가드를 위한 지역 변수
    const pool = getPool();

    // 오늘 날짜
    const today = new Date().toISOString().split('T')[0];

    // 기본 통계 조회
    const statsQuery = `
      SELECT 
        COUNT(*) as total_orders,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_orders,
        COUNT(CASE WHEN status = 'confirmed' THEN 1 END) as confirmed_orders,
        COUNT(CASE WHEN status = 'processing' THEN 1 END) as processing_orders,
        COUNT(CASE WHEN status = 'picking' THEN 1 END) as picking_orders,
        COUNT(CASE WHEN status = 'shipped' THEN 1 END) as shipped_orders,
        COUNT(CASE WHEN status = 'delivered' THEN 1 END) as delivered_orders,
        COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_orders,
        SUM(total_amount) as total_revenue,
        COUNT(CASE WHEN DATE(created_at) = $1 THEN 1 END) as today_orders,
        SUM(CASE WHEN DATE(created_at) = $1 THEN total_amount ELSE 0 END) as today_revenue
      FROM orders
    `;

    const statsResult = await pool.query(statsQuery, [today]);
    const stats = statsResult.rows[0];

    const responseData = {
      totalOrders: parseInt(stats.total_orders),
      pendingOrders: parseInt(stats.pending_orders),
      confirmedOrders: parseInt(stats.confirmed_orders),
      processingOrders: parseInt(stats.processing_orders),
      pickingOrders: parseInt(stats.picking_orders),
      shippedOrders: parseInt(stats.shipped_orders),
      deliveredOrders: parseInt(stats.delivered_orders),
      cancelledOrders: parseInt(stats.cancelled_orders),
      totalRevenue: parseFloat(stats.total_revenue) || 0,
      todayOrders: parseInt(stats.today_orders),
      todayRevenue: parseFloat(stats.today_revenue) || 0,
    };

    sendSuccess(res, responseData, '주문 통계를 조회했습니다.');
  }
);
