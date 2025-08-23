import { Request, Response, NextFunction } from 'express';
import { getPool } from '../database/connection';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/authMiddleware';
import { sendSuccess } from '../utils/response';

// 대시보드 전체 통계 조회
export const getDashboardStats = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AppError('인증이 필요합니다.', 401);
    }

    const pool = getPool();
    const today = new Date().toISOString().split('T')[0];
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    // 기본 통계 조회
    const statsQuery = `
      SELECT 
        -- 전체 통계
        (SELECT COUNT(*) FROM orders) as total_orders,
        (SELECT COUNT(*) FROM customers WHERE is_active = true) as total_customers,
        (SELECT COUNT(*) FROM products WHERE is_active = true) as total_products,
        (SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE status != 'cancelled') as total_revenue,
        
        -- 오늘 통계
        (SELECT COUNT(*) FROM orders WHERE DATE(created_at) = $1) as today_orders,
        (SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE DATE(created_at) = $1 AND status != 'cancelled') as today_revenue,
        
        -- 이번 달 통계 
        (SELECT COUNT(*) FROM orders WHERE DATE(created_at) >= DATE_TRUNC('month', CURRENT_DATE)) as month_orders,
        (SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE DATE(created_at) >= DATE_TRUNC('month', CURRENT_DATE) AND status != 'cancelled') as month_revenue,
        
        -- 상태별 주문 수
        (SELECT COUNT(*) FROM orders WHERE status = 'pending') as pending_orders,
        (SELECT COUNT(*) FROM orders WHERE status = 'confirmed') as confirmed_orders,
        (SELECT COUNT(*) FROM orders WHERE status = 'processing') as processing_orders,
        (SELECT COUNT(*) FROM orders WHERE status = 'picking') as picking_orders,
        (SELECT COUNT(*) FROM orders WHERE status = 'shipped') as shipped_orders,
        (SELECT COUNT(*) FROM orders WHERE status = 'delivered') as delivered_orders
    `;

    const statsResult = await pool.query(statsQuery, [today]);
    const stats = statsResult.rows[0];

    // 최근 30일 일별 주문 트렌드
    const trendQuery = `
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as order_count,
        COALESCE(SUM(total_amount), 0) as revenue
      FROM orders 
      WHERE DATE(created_at) >= $1 AND status != 'cancelled'
      GROUP BY DATE(created_at)
      ORDER BY date DESC
      LIMIT 30
    `;

    const trendResult = await pool.query(trendQuery, [thirtyDaysAgo]);

    // 인기 상품 Top 10
    const topProductsQuery = `
      SELECT 
        p.id, p.name, p.price,
        SUM(oi.quantity) as total_sold,
        COUNT(DISTINCT oi.order_id) as order_count,
        COALESCE(SUM(oi.total_price), 0) as total_revenue
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      JOIN orders o ON oi.order_id = o.id
      WHERE o.status != 'cancelled' 
        AND DATE(o.created_at) >= $1
      GROUP BY p.id, p.name, p.price
      ORDER BY total_sold DESC
      LIMIT 10
    `;

    const topProductsResult = await pool.query(topProductsQuery, [thirtyDaysAgo]);

    // 활성 고객 Top 10
    const topCustomersQuery = `
      SELECT 
        c.id, c.company_name, c.contact_person,
        COUNT(o.id) as order_count,
        COALESCE(SUM(o.total_amount), 0) as total_spent
      FROM customers c
      JOIN orders o ON c.id = o.customer_id
      WHERE o.status != 'cancelled' 
        AND DATE(o.created_at) >= $1
      GROUP BY c.id, c.company_name, c.contact_person
      ORDER BY total_spent DESC
      LIMIT 10
    `;

    const topCustomersResult = await pool.query(topCustomersQuery, [thirtyDaysAgo]);

    // 재고 부족 상품
    const lowStockQuery = `
      SELECT 
        p.id, p.name, p.price, p.stock_quantity, p.min_stock_level,
        c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.is_active = true 
        AND p.inventory_type = 'detailed'
        AND p.stock_quantity <= p.min_stock_level
      ORDER BY (p.stock_quantity - p.min_stock_level) ASC
      LIMIT 10
    `;

    const lowStockResult = await pool.query(lowStockQuery);

    const dashboardData = {
      // 전체 통계
      totalStats: {
        totalOrders: parseInt(stats.total_orders),
        totalCustomers: parseInt(stats.total_customers),
        totalProducts: parseInt(stats.total_products),
        totalRevenue: parseFloat(stats.total_revenue),
      },
      
      // 일별 통계
      todayStats: {
        orders: parseInt(stats.today_orders),
        revenue: parseFloat(stats.today_revenue),
      },
      
      monthStats: {
        orders: parseInt(stats.month_orders),
        revenue: parseFloat(stats.month_revenue),
      },

      // 주문 상태별 통계
      ordersByStatus: {
        pending: parseInt(stats.pending_orders),
        confirmed: parseInt(stats.confirmed_orders),
        processing: parseInt(stats.processing_orders),
        picking: parseInt(stats.picking_orders),
        shipped: parseInt(stats.shipped_orders),
        delivered: parseInt(stats.delivered_orders),
      },

      // 트렌드 데이터
      orderTrend: trendResult.rows.map(row => ({
        date: row.date,
        orderCount: parseInt(row.order_count),
        revenue: parseFloat(row.revenue),
      })).reverse(), // 날짜 오름차순으로 정렬

      // 인기 상품
      topProducts: topProductsResult.rows.map(row => ({
        id: row.id,
        name: row.name,
        price: parseFloat(row.price),
        totalSold: parseInt(row.total_sold),
        orderCount: parseInt(row.order_count),
        totalRevenue: parseFloat(row.total_revenue),
      })),

      // 활성 고객
      topCustomers: topCustomersResult.rows.map(row => ({
        id: row.id,
        companyName: row.company_name,
        contactPerson: row.contact_person,
        orderCount: parseInt(row.order_count),
        totalSpent: parseFloat(row.total_spent),
      })),

      // 재고 부족 상품
      lowStockProducts: lowStockResult.rows.map(row => ({
        id: row.id,
        name: row.name,
        price: parseFloat(row.price),
        stockQuantity: row.stock_quantity,
        minStockLevel: row.min_stock_level,
        categoryName: row.category_name,
        shortage: row.min_stock_level - row.stock_quantity,
      })),
    };

    sendSuccess(res, dashboardData, '대시보드 데이터를 조회했습니다.');
  }
);

// 실시간 알림 조회
export const getDashboardNotifications = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AppError('인증이 필요합니다.', 401);
    }

    const pool = getPool();

    // 최근 활동 및 알림 조회
    interface DashboardNotification {
      type: string;
      title: string;
      message: string;
      createdAt: Date;
      priority: number;
      amount?: number;
      productId?: string;
      orderId?: string;
      customerName?: string;
      productName?: string;
      stockQuantity?: number;
      companyName?: string;
    }
    
    const notifications: DashboardNotification[] = [];

    // 1. 새로운 주문 (최근 24시간)
    const newOrdersResult = await pool.query(`
      SELECT 
        o.id, o.order_number, o.total_amount, o.created_at,
        c.company_name
      FROM orders o
      JOIN customers c ON o.customer_id = c.id
      WHERE o.created_at >= NOW() - INTERVAL '24 hours'
        AND o.status = 'pending'
      ORDER BY o.created_at DESC
      LIMIT 5
    `);

    newOrdersResult.rows.forEach(row => {
      notifications.push({
        type: 'new_order',
        title: '새로운 주문',
        message: `${row.company_name}에서 주문 ${row.order_number}을 생성했습니다.`,
        amount: parseFloat(row.total_amount),
        createdAt: row.created_at,
        orderId: row.id,
        priority: 1,
      });
    });

    // 2. 재고 부족 경고
    const lowStockResult = await pool.query(`
      SELECT p.id, p.name, p.stock_quantity, p.min_stock_level
      FROM products p
      WHERE p.is_active = true 
        AND p.inventory_type = 'detailed'
        AND p.stock_quantity <= p.min_stock_level
      ORDER BY (p.stock_quantity - p.min_stock_level) ASC
      LIMIT 5
    `);

    lowStockResult.rows.forEach(row => {
      notifications.push({
        type: 'low_stock',
        title: '재고 부족',
        message: `${row.name}의 재고가 부족합니다. (현재: ${row.stock_quantity}개)`,
        productId: row.id,
        stockQuantity: row.stock_quantity,
        createdAt: new Date(),
        priority: 2,
      });
    });

    // 3. 배송 대기 주문
    const shippingPendingResult = await pool.query(`
      SELECT 
        o.id, o.order_number, o.created_at,
        c.company_name
      FROM orders o
      JOIN customers c ON o.customer_id = c.id
      WHERE o.status = 'picking'
        AND o.created_at <= NOW() - INTERVAL '2 hours'
      ORDER BY o.created_at ASC
      LIMIT 5
    `);

    shippingPendingResult.rows.forEach(row => {
      notifications.push({
        type: 'shipping_pending',
        title: '배송 지연',
        message: `주문 ${row.order_number}이 2시간 이상 피킹 상태입니다.`,
        orderId: row.id,
        companyName: row.company_name,
        createdAt: row.created_at,
        priority: 3,
      });
    });

    // 시간순 정렬
    notifications.sort((a, b) => {
      const timeA = a.createdAt || new Date(0);
      const timeB = b.createdAt || new Date(0);
      return new Date(timeB).getTime() - new Date(timeA).getTime();
    });

    sendSuccess(res, notifications.slice(0, 10), '대시보드 알림을 조회했습니다.');
  }
);

// 월별 통계 조회
export const getMonthlyStats = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AppError('인증이 필요합니다.', 401);
    }

    const { year = new Date().getFullYear() } = req.query;
    const pool = getPool();

    const monthlyQuery = `
      SELECT 
        EXTRACT(MONTH FROM created_at) as month,
        COUNT(*) as order_count,
        COALESCE(SUM(total_amount), 0) as revenue,
        COUNT(DISTINCT customer_id) as unique_customers
      FROM orders 
      WHERE EXTRACT(YEAR FROM created_at) = $1 
        AND status != 'cancelled'
      GROUP BY EXTRACT(MONTH FROM created_at)
      ORDER BY month
    `;

    const result = await pool.query(monthlyQuery, [year]);

    // 12개월 데이터 생성 (없는 월은 0으로 채움)
    const monthlyStats = [];
    for (let month = 1; month <= 12; month++) {
      const found = result.rows.find(row => parseInt(row.month) === month);
      monthlyStats.push({
        month,
        orderCount: found ? parseInt(found.order_count) : 0,
        revenue: found ? parseFloat(found.revenue) : 0,
        uniqueCustomers: found ? parseInt(found.unique_customers) : 0,
      });
    }

    sendSuccess(res, { year: parseInt(year as string), monthlyStats }, '월별 통계를 조회했습니다.');
  }
);
