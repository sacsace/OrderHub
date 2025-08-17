import { Request, Response, NextFunction } from 'express';
import { getPool } from '../database/connection';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/authMiddleware';
import { sendSuccess, sendPaginatedSuccess, sendCreated, sendUpdated, sendDeleted, calculatePagination } from '../utils/response';
import { withTransaction } from '../utils/database';

// 고객사 목록 조회
export const getCustomers = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const pool = getPool();
    
    const {
      page = 1,
      limit = 20,
      search = '',
      isActive = '',
      paymentTerm = '',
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

    // 검색 조건
    if (search && typeof search === 'string' && search.trim()) {
      conditions.push(`(c.company_name ILIKE $${paramIndex} OR c.contact_person ILIKE $${paramIndex} OR c.email ILIKE $${paramIndex})`);
      values.push(`%${search.trim()}%`);
      paramIndex++;
    }

    // 활성화 상태 필터
    if (isActive && typeof isActive === 'string' && ['true', 'false'].includes(isActive)) {
      conditions.push(`c.is_active = $${paramIndex}`);
      values.push(isActive === 'true');
      paramIndex++;
    }

    // 결제 조건 필터
    if (paymentTerm && typeof paymentTerm === 'string') {
      conditions.push(`c.payment_term = $${paramIndex}`);
      values.push(paymentTerm);
      paramIndex++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // 정렬 옵션 검증
    const validSortBy = ['created_at', 'company_name', 'contact_person', 'email'];
    const validSortOrder = ['asc', 'desc'];
    const finalSortBy = validSortBy.includes(sortBy as string) ? String(sortBy) : 'created_at';
    const finalSortOrder = validSortOrder.includes(sortOrder as string) ? String(sortOrder) : 'desc';

    // 총 개수 조회
    const countQuery = `
      SELECT COUNT(*) as total
      FROM customers c
      ${whereClause}
    `;

    const countResult = await pool.query(countQuery, values);
    const total = parseInt(countResult.rows[0].total);

    // 고객사 목록 조회 (주문 통계 포함)
    const customersQuery = `
      SELECT 
        c.id, c.company_name, c.business_number, c.contact_person, c.email, c.phone,
        c.address, c.payment_term, c.is_active, c.created_at, c.updated_at,
        COUNT(o.id) as total_orders,
        COALESCE(SUM(CASE WHEN o.status != 'cancelled' THEN o.total_amount ELSE 0 END), 0) as total_spent,
        MAX(o.created_at) as last_order_date
      FROM customers c
      LEFT JOIN orders o ON c.id = o.customer_id
      ${whereClause}
      GROUP BY c.id, c.company_name, c.business_number, c.contact_person, c.email, 
               c.phone, c.address, c.payment_term, c.is_active, c.created_at, c.updated_at
      ORDER BY c.${finalSortBy} ${finalSortOrder.toUpperCase()}
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    values.push(validLimit, offset);

    const customersResult = await pool.query(customersQuery, values);

    const customers = customersResult.rows.map(row => ({
      id: row.id,
      companyName: row.company_name,
      businessNumber: row.business_number,
      contactPerson: row.contact_person,
      email: row.email,
      phone: row.phone,
      address: row.address,
      paymentTerm: row.payment_term,
      isActive: row.is_active,
      totalOrders: parseInt(row.total_orders),
      totalSpent: parseFloat(row.total_spent),
      lastOrderDate: row.last_order_date,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));

    sendPaginatedSuccess(res, customers, {
      page: parseInt(page as string),
      limit: validLimit,
      total,
    }, '고객사 목록을 조회했습니다.');
  }
);

// 고객사 상세 조회
export const getCustomer = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;
    const pool = getPool();

    // 고객사 기본 정보 조회
    const customerQuery = `
      SELECT 
        c.id, c.company_name, c.business_number, c.contact_person, c.email, c.phone,
        c.address, c.payment_term, c.is_active, c.created_at, c.updated_at,
        COUNT(o.id) as total_orders,
        COALESCE(SUM(CASE WHEN o.status != 'cancelled' THEN o.total_amount ELSE 0 END), 0) as total_spent,
        MAX(o.created_at) as last_order_date,
        COUNT(u.id) as user_count
      FROM customers c
      LEFT JOIN orders o ON c.id = o.customer_id
      LEFT JOIN users u ON c.id = u.customer_id AND u.is_active = true
      WHERE c.id = $1
      GROUP BY c.id, c.company_name, c.business_number, c.contact_person, c.email, 
               c.phone, c.address, c.payment_term, c.is_active, c.created_at, c.updated_at
    `;

    const customerResult = await pool.query(customerQuery, [id]);

    if (customerResult.rows.length === 0) {
      throw new AppError('고객사를 찾을 수 없습니다.', 404);
    }

    const customer = customerResult.rows[0];

    // 최근 주문 내역 조회
    const recentOrdersQuery = `
      SELECT 
        o.id, o.order_number, o.status, o.total_amount, o.created_at,
        COUNT(oi.id) as item_count
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      WHERE o.customer_id = $1
      GROUP BY o.id, o.order_number, o.status, o.total_amount, o.created_at
      ORDER BY o.created_at DESC
      LIMIT 10
    `;

    const recentOrdersResult = await pool.query(recentOrdersQuery, [id]);

    // 고객사 사용자 목록 조회
    const usersQuery = `
      SELECT 
        u.id, u.username, u.name, u.email, u.is_active, u.last_login_at, u.created_at
      FROM users u
      WHERE u.customer_id = $1
      ORDER BY u.created_at DESC
    `;

    const usersResult = await pool.query(usersQuery, [id]);

    const customerData = {
      id: customer.id,
      companyName: customer.company_name,
      businessNumber: customer.business_number,
      contactPerson: customer.contact_person,
      email: customer.email,
      phone: customer.phone,
      address: customer.address,
      paymentTerm: customer.payment_term,
      isActive: customer.is_active,
      totalOrders: parseInt(customer.total_orders),
      totalSpent: parseFloat(customer.total_spent),
      lastOrderDate: customer.last_order_date,
      userCount: parseInt(customer.user_count),
      createdAt: customer.created_at,
      updatedAt: customer.updated_at,
      
      // 최근 주문 내역
      recentOrders: recentOrdersResult.rows.map(row => ({
        id: row.id,
        orderNumber: row.order_number,
        status: row.status,
        totalAmount: parseFloat(row.total_amount),
        itemCount: parseInt(row.item_count),
        createdAt: row.created_at,
      })),

      // 사용자 목록
      users: usersResult.rows.map(row => ({
        id: row.id,
        username: row.username,
        name: row.name,
        email: row.email,
        isActive: row.is_active,
        lastLoginAt: row.last_login_at,
        createdAt: row.created_at,
      })),
    };

    sendSuccess(res, customerData, '고객사 정보를 조회했습니다.');
  }
);

// 고객사 생성
export const createCustomer = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    const { 
      companyName, 
      businessNumber, 
      contactPerson, 
      email, 
      phone, 
      address, 
      paymentTerm = 'NET_30' 
    } = req.body;
    
    if (!req.user) {
      throw new AppError('인증이 필요합니다.', 401);
    }

    const pool = getPool();

    // 이메일 중복 확인
    const emailCheck = await pool.query(
      'SELECT id FROM customers WHERE email = $1',
      [email]
    );

    if (emailCheck.rows.length > 0) {
      throw new AppError('이미 등록된 이메일입니다.', 400);
    }

    // 사업자번호 중복 확인 (있는 경우)
    if (businessNumber) {
      const businessNumberCheck = await pool.query(
        'SELECT id FROM customers WHERE business_number = $1',
        [businessNumber]
      );

      if (businessNumberCheck.rows.length > 0) {
        throw new AppError('이미 등록된 사업자번호입니다.', 400);
      }
    }

    const newCustomerId = await withTransaction(async (client) => {
      const insertQuery = `
        INSERT INTO customers (
          company_name, business_number, contact_person, email, phone, address, payment_term, is_active
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING id
      `;

      const result = await client.query(insertQuery, [
        companyName,
        businessNumber || null,
        contactPerson,
        email,
        phone || null,
        address || null,
        paymentTerm,
        true
      ]);

      return result.rows[0].id;
    });

    // 생성된 고객사 조회
    const newCustomerResult = await pool.query(
      `SELECT 
        id, company_name, business_number, contact_person, email, phone,
        address, payment_term, is_active, created_at, updated_at
      FROM customers 
      WHERE id = $1`,
      [newCustomerId]
    );

    const newCustomer = newCustomerResult.rows[0];

    const responseData = {
      id: newCustomer.id,
      companyName: newCustomer.company_name,
      businessNumber: newCustomer.business_number,
      contactPerson: newCustomer.contact_person,
      email: newCustomer.email,
      phone: newCustomer.phone,
      address: newCustomer.address,
      paymentTerm: newCustomer.payment_term,
      isActive: newCustomer.is_active,
      createdAt: newCustomer.created_at,
      updatedAt: newCustomer.updated_at,
    };

    sendCreated(res, responseData, '고객사가 성공적으로 생성되었습니다.');
  }
);

// 고객사 정보 수정
export const updateCustomer = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    const { id } = req.params;
    const { 
      companyName, 
      businessNumber, 
      contactPerson, 
      email, 
      phone, 
      address, 
      paymentTerm,
      isActive
    } = req.body;
    
    if (!req.user) {
      throw new AppError('인증이 필요합니다.', 401);
    }

    const pool = getPool();

    // 고객사 존재 확인
    const existingCustomerResult = await pool.query(
      'SELECT id FROM customers WHERE id = $1',
      [id]
    );

    if (existingCustomerResult.rows.length === 0) {
      throw new AppError('고객사를 찾을 수 없습니다.', 404);
    }

    // 이메일 중복 확인 (본인 제외)
    if (email) {
      const emailCheck = await pool.query(
        'SELECT id FROM customers WHERE email = $1 AND id != $2',
        [email, id]
      );

      if (emailCheck.rows.length > 0) {
        throw new AppError('이미 사용 중인 이메일입니다.', 400);
      }
    }

    // 사업자번호 중복 확인 (본인 제외)
    if (businessNumber) {
      const businessNumberCheck = await pool.query(
        'SELECT id FROM customers WHERE business_number = $1 AND id != $2',
        [businessNumber, id]
      );

      if (businessNumberCheck.rows.length > 0) {
        throw new AppError('이미 사용 중인 사업자번호입니다.', 400);
      }
    }

    // 업데이트할 필드 구성
    const updateFields: string[] = [];
    const updateValues: any[] = [];
    let paramIndex = 1;

    if (companyName !== undefined) {
      updateFields.push(`company_name = $${paramIndex}`);
      updateValues.push(companyName);
      paramIndex++;
    }

    if (businessNumber !== undefined) {
      updateFields.push(`business_number = $${paramIndex}`);
      updateValues.push(businessNumber || null);
      paramIndex++;
    }

    if (contactPerson !== undefined) {
      updateFields.push(`contact_person = $${paramIndex}`);
      updateValues.push(contactPerson);
      paramIndex++;
    }

    if (email !== undefined) {
      updateFields.push(`email = $${paramIndex}`);
      updateValues.push(email);
      paramIndex++;
    }

    if (phone !== undefined) {
      updateFields.push(`phone = $${paramIndex}`);
      updateValues.push(phone || null);
      paramIndex++;
    }

    if (address !== undefined) {
      updateFields.push(`address = $${paramIndex}`);
      updateValues.push(address || null);
      paramIndex++;
    }

    if (paymentTerm !== undefined) {
      updateFields.push(`payment_term = $${paramIndex}`);
      updateValues.push(paymentTerm);
      paramIndex++;
    }

    if (isActive !== undefined) {
      updateFields.push(`is_active = $${paramIndex}`);
      updateValues.push(isActive);
      paramIndex++;
    }

    if (updateFields.length === 0) {
      throw new AppError('수정할 데이터가 없습니다.', 400);
    }

    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    updateValues.push(id);

    const updateQuery = `
      UPDATE customers 
      SET ${updateFields.join(', ')}
      WHERE id = $${paramIndex}
    `;

    await pool.query(updateQuery, updateValues);

    // 업데이트된 고객사 조회
    const updatedCustomerResult = await pool.query(
      `SELECT 
        id, company_name, business_number, contact_person, email, phone,
        address, payment_term, is_active, created_at, updated_at
      FROM customers 
      WHERE id = $1`,
      [id]
    );

    const updatedCustomer = updatedCustomerResult.rows[0];

    const responseData = {
      id: updatedCustomer.id,
      companyName: updatedCustomer.company_name,
      businessNumber: updatedCustomer.business_number,
      contactPerson: updatedCustomer.contact_person,
      email: updatedCustomer.email,
      phone: updatedCustomer.phone,
      address: updatedCustomer.address,
      paymentTerm: updatedCustomer.payment_term,
      isActive: updatedCustomer.is_active,
      createdAt: updatedCustomer.created_at,
      updatedAt: updatedCustomer.updated_at,
    };

    sendUpdated(res, responseData, '고객사 정보가 수정되었습니다.');
  }
);

// 고객사 삭제 (비활성화)
export const deleteCustomer = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    const { id } = req.params;
    
    if (!req.user) {
      throw new AppError('인증이 필요합니다.', 401);
    }

    const pool = getPool();

    // 고객사 존재 확인
    const customerCheck = await pool.query(
      'SELECT id FROM customers WHERE id = $1',
      [id]
    );

    if (customerCheck.rows.length === 0) {
      throw new AppError('고객사를 찾을 수 없습니다.', 404);
    }

    // 진행 중인 주문이 있는지 확인
    const activeOrdersCheck = await pool.query(
      `SELECT COUNT(*) as count 
       FROM orders 
       WHERE customer_id = $1 AND status IN ('pending', 'confirmed', 'processing', 'picking', 'shipped')`,
      [id]
    );

    const activeOrdersCount = parseInt(activeOrdersCheck.rows[0].count);

    if (activeOrdersCount > 0) {
      throw new AppError('진행 중인 주문이 있어 삭제할 수 없습니다.', 400);
    }

    await withTransaction(async (client) => {
      // 고객사 비활성화
      await client.query(
        'UPDATE customers SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
        [id]
      );

      // 해당 고객사의 모든 사용자 비활성화
      await client.query(
        'UPDATE users SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE customer_id = $1',
        [id]
      );
    });

    sendDeleted(res, '고객사가 비활성화되었습니다.');
  }
);

// 고객사 통계 조회
export const getCustomerStats = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;
    const pool = getPool();

    // 고객사 존재 확인
    const customerCheck = await pool.query(
      'SELECT company_name FROM customers WHERE id = $1',
      [id]
    );

    if (customerCheck.rows.length === 0) {
      throw new AppError('고객사를 찾을 수 없습니다.', 404);
    }

    const companyName = customerCheck.rows[0].company_name;

    // 통계 조회
    const statsQuery = `
      SELECT 
        COUNT(*) as total_orders,
        COUNT(CASE WHEN status = 'delivered' THEN 1 END) as completed_orders,
        COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_orders,
        COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_amount ELSE 0 END), 0) as total_spent,
        COALESCE(AVG(CASE WHEN status = 'delivered' THEN total_amount END), 0) as avg_order_amount,
        MIN(created_at) as first_order_date,
        MAX(created_at) as last_order_date,
        COUNT(CASE WHEN DATE(created_at) >= DATE_TRUNC('month', CURRENT_DATE) THEN 1 END) as month_orders,
        COALESCE(SUM(CASE WHEN DATE(created_at) >= DATE_TRUNC('month', CURRENT_DATE) AND status != 'cancelled' THEN total_amount ELSE 0 END), 0) as month_spent
      FROM orders 
      WHERE customer_id = $1
    `;

    const statsResult = await pool.query(statsQuery, [id]);
    const stats = statsResult.rows[0];

    // 월별 주문 트렌드 (최근 12개월)
    const trendQuery = `
      SELECT 
        DATE_TRUNC('month', created_at) as month,
        COUNT(*) as order_count,
        COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_amount ELSE 0 END), 0) as revenue
      FROM orders 
      WHERE customer_id = $1 
        AND created_at >= DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '11 months'
      GROUP BY DATE_TRUNC('month', created_at)
      ORDER BY month DESC
    `;

    const trendResult = await pool.query(trendQuery, [id]);

    // 인기 상품 Top 10
    const topProductsQuery = `
      SELECT 
        p.id, p.name, p.price,
        SUM(oi.quantity) as total_ordered,
        COUNT(DISTINCT oi.order_id) as order_count,
        COALESCE(SUM(oi.total_price), 0) as total_spent
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      JOIN orders o ON oi.order_id = o.id
      WHERE o.customer_id = $1 AND o.status != 'cancelled'
      GROUP BY p.id, p.name, p.price
      ORDER BY total_ordered DESC
      LIMIT 10
    `;

    const topProductsResult = await pool.query(topProductsQuery, [id]);

    const customerStats = {
      companyName,
      totalOrders: parseInt(stats.total_orders),
      completedOrders: parseInt(stats.completed_orders),
      cancelledOrders: parseInt(stats.cancelled_orders),
      totalSpent: parseFloat(stats.total_spent),
      avgOrderAmount: parseFloat(stats.avg_order_amount),
      firstOrderDate: stats.first_order_date,
      lastOrderDate: stats.last_order_date,
      monthOrders: parseInt(stats.month_orders),
      monthSpent: parseFloat(stats.month_spent),
      
      // 월별 트렌드
      monthlyTrend: trendResult.rows.map(row => ({
        month: row.month,
        orderCount: parseInt(row.order_count),
        revenue: parseFloat(row.revenue),
      })),

      // 인기 상품
      topProducts: topProductsResult.rows.map(row => ({
        id: row.id,
        name: row.name,
        price: parseFloat(row.price),
        totalOrdered: parseInt(row.total_ordered),
        orderCount: parseInt(row.order_count),
        totalSpent: parseFloat(row.total_spent),
      })),
    };

    sendSuccess(res, customerStats, '고객사 통계를 조회했습니다.');
  }
);
