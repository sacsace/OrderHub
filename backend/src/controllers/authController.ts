import { Request, Response, NextFunction } from 'express';
import { getPool } from '../database/connection';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/authMiddleware';
import { hashPassword, comparePassword, generateToken } from '../utils/auth';
import { sendSuccess, sendCreated } from '../utils/response';
import { USER_ROLES, APPROVAL_STATUS } from '../constants/roles';

// 로그인
export const login = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const { username, password } = req.body;
    const pool = getPool();

    // 사용자 조회 (승인된 사용자만)
    const userQuery = `
      SELECT 
        u.id, u.username, u.email, u.password_hash, u.name, u.role, 
        u.supplier_id, u.customer_id, u.is_active, u.approval_status,
        s.company_name as supplier_name, s.contact_person as supplier_contact,
        c.company_name as customer_name, c.contact_person as customer_contact
      FROM users u
      LEFT JOIN suppliers s ON u.supplier_id = s.id
      LEFT JOIN customers c ON u.customer_id = c.id
      WHERE u.username = $1 AND u.is_active = true AND u.approval_status = $2
    `;

    const userResult = await pool.query(userQuery, [username, APPROVAL_STATUS.APPROVED]);

    if (userResult.rows.length === 0) {
      throw new AppError('사용자명 또는 비밀번호가 올바르지 않습니다.', 401);
    }

    const user = userResult.rows[0];

    // 비밀번호 확인
    const isPasswordValid = await comparePassword(password, user.password_hash);

    if (!isPasswordValid) {
      throw new AppError('사용자명 또는 비밀번호가 올바르지 않습니다.', 401);
    }

    // JWT 토큰 생성
    const token = generateToken(user.id);

    // 마지막 로그인 시간 업데이트
    await pool.query(
      'UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = $1',
      [user.id]
    );

    // 사용자 권한 정보 조회
    const { getUserPermissions } = await import('../utils/permissions');
    const permissions = await getUserPermissions(user.id);

    // 응답 데이터 준비
    const responseData = {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        name: user.name,
        role: user.role,
        supplierId: user.supplier_id,
        supplierName: user.supplier_name,
        supplierContact: user.supplier_contact,
        customerId: user.customer_id,
        customerName: user.customer_name,
        customerContact: user.customer_contact,
        permissions,
      },
      token,
    };

    sendSuccess(res, responseData, '로그인에 성공했습니다.');
  }
);

// 현재 사용자 정보 조회
export const getCurrentUser = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    const pool = getPool();

    if (!req.user) {
      throw new AppError('인증이 필요합니다.', 401);
    }

    // 최신 사용자 정보 조회
    const userQuery = `
      SELECT 
        u.id, u.username, u.email, u.name, u.role, 
        u.supplier_id, u.customer_id, u.last_login_at, u.created_at,
        s.company_name as supplier_name, s.contact_person as supplier_contact,
        s.email as supplier_email, s.phone as supplier_phone, s.address as supplier_address,
        c.company_name as customer_name, c.contact_person as customer_contact, 
        c.email as customer_email, c.phone as customer_phone, c.address as customer_address
      FROM users u
      LEFT JOIN suppliers s ON u.supplier_id = s.id
      LEFT JOIN customers c ON u.customer_id = c.id
      WHERE u.id = $1 AND u.is_active = true
    `;

    const userResult = await pool.query(userQuery, [req.user.id]);

    if (userResult.rows.length === 0) {
      throw new AppError('사용자를 찾을 수 없습니다.', 404);
    }

    const user = userResult.rows[0];

    // 사용자 권한 정보 조회
    const { getUserPermissions } = await import('../utils/permissions');
    const permissions = await getUserPermissions(user.id);

    const responseData = {
      id: user.id,
      username: user.username,
      email: user.email,
      name: user.name,
      role: user.role,
      supplierId: user.supplier_id,
      customerId: user.customer_id,
      lastLoginAt: user.last_login_at,
      createdAt: user.created_at,
      permissions,
      supplier: user.supplier_id ? {
        name: user.supplier_name,
        contactPerson: user.supplier_contact,
        email: user.supplier_email,
        phone: user.supplier_phone,
        address: user.supplier_address,
      } : null,
      customer: user.customer_id ? {
        name: user.customer_name,
        contactPerson: user.customer_contact,
        email: user.customer_email,
        phone: user.customer_phone,
        address: user.customer_address,
      } : null,
    };

    sendSuccess(res, responseData, '사용자 정보를 조회했습니다.');
  }
);

// 로그아웃 (클라이언트에서 토큰 삭제)
export const logout = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    // 서버에서는 특별한 처리 없음 (JWT는 stateless)
    // 실제 로그아웃은 클라이언트에서 토큰을 삭제하여 처리
    
    sendSuccess(res, null, '로그아웃되었습니다.');
  }
);

// 사용자 생성 (관리자 전용)
export const createUser = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    const { username, email, password, name, role, customerId } = req.body;
    const pool = getPool();

    // 이미 존재하는 사용자명 또는 이메일 확인
    const existingUserQuery = `
      SELECT id FROM users 
      WHERE username = $1 OR email = $2
    `;
    const existingUser = await pool.query(existingUserQuery, [username, email]);

    if (existingUser.rows.length > 0) {
      throw new AppError('이미 존재하는 사용자명 또는 이메일입니다.', 409);
    }

    // 고객 역할인 경우 고객사 ID 확인
    if (role === 'customer' && customerId) {
      const customerQuery = 'SELECT id FROM customers WHERE id = $1 AND is_active = true';
      const customerResult = await pool.query(customerQuery, [customerId]);
      
      if (customerResult.rows.length === 0) {
        throw new AppError('유효하지 않은 고객사입니다.', 400);
      }
    }

    // 비밀번호 해싱
    const hashedPassword = await hashPassword(password);

    // 사용자 생성
    const createUserQuery = `
      INSERT INTO users (username, email, password_hash, name, role, customer_id)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, username, email, name, role, customer_id, created_at
    `;

    const newUserResult = await pool.query(createUserQuery, [
      username,
      email,
      hashedPassword,
      name,
      role,
      role === 'customer' ? customerId : null,
    ]);

    const newUser = newUserResult.rows[0];

    // 고객 사용자인 경우 장바구니 생성
    if (role === 'customer') {
      await pool.query(
        'INSERT INTO carts (user_id) VALUES ($1)',
        [newUser.id]
      );
    }

    const responseData = {
      id: newUser.id,
      username: newUser.username,
      email: newUser.email,
      name: newUser.name,
      role: newUser.role,
      customerId: newUser.customer_id,
      createdAt: newUser.created_at,
    };

    sendCreated(res, responseData, '사용자가 성공적으로 생성되었습니다.');
  }
);

// 비밀번호 변경
export const changePassword = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    const { currentPassword, newPassword } = req.body;
    const pool = getPool();

    if (!req.user) {
      throw new AppError('인증이 필요합니다.', 401);
    }

    // 현재 비밀번호 확인
    const userQuery = 'SELECT password_hash FROM users WHERE id = $1';
    const userResult = await pool.query(userQuery, [req.user.id]);

    if (userResult.rows.length === 0) {
      throw new AppError('사용자를 찾을 수 없습니다.', 404);
    }

    const { password_hash } = userResult.rows[0];
    const isCurrentPasswordValid = await comparePassword(currentPassword, password_hash);

    if (!isCurrentPasswordValid) {
      throw new AppError('현재 비밀번호가 올바르지 않습니다.', 400);
    }

    // 새 비밀번호 해싱 및 업데이트
    const newHashedPassword = await hashPassword(newPassword);
    
    await pool.query(
      'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [newHashedPassword, req.user.id]
    );

    sendSuccess(res, null, '비밀번호가 성공적으로 변경되었습니다.');
  }
);

// 회원가입
export const register = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const { username, email, password, name, companyName, businessNumber, contactPerson, phone, address } = req.body;
    const pool = getPool();

    // 사용자명 중복 확인
    const usernameCheck = await pool.query(
      'SELECT id FROM users WHERE username = $1',
      [username]
    );

    if (usernameCheck.rows.length > 0) {
      throw new AppError('이미 사용 중인 사용자명입니다.', 400);
    }

    // 이메일 중복 확인
    const emailCheck = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (emailCheck.rows.length > 0) {
      throw new AppError('이미 사용 중인 이메일입니다.', 400);
    }

    const hashedPassword = await hashPassword(password);

    // 트랜잭션으로 고객사와 사용자 생성
    const { Client } = require('pg');
    const client = new Client({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
    });

    try {
      await client.connect();
      await client.query('BEGIN');

      // 고객사 생성
      const customerQuery = `
        INSERT INTO customers (company_name, business_number, contact_person, email, phone, address, is_active)
        VALUES ($1, $2, $3, $4, $5, $6, true)
        RETURNING id
      `;

      const customerResult = await client.query(customerQuery, [
        companyName,
        businessNumber || null,
        contactPerson,
        email,
        phone || null,
        address || null
      ]);

      const customerId = customerResult.rows[0].id;

      // 사용자 생성 (승인 대기 상태)
      const userQuery = `
        INSERT INTO users (username, email, password_hash, name, role, customer_id, approval_status, is_active)
        VALUES ($1, $2, $3, $4, $5, $6, $7, true)
        RETURNING id, username, email, name, approval_status, created_at
      `;

      const userResult = await client.query(userQuery, [
        username,
        email,
        hashedPassword,
        name,
        USER_ROLES.CUSTOMER,
        customerId,
        APPROVAL_STATUS.PENDING
      ]);

      await client.query('COMMIT');

      const newUser = userResult.rows[0];

      const responseData = {
        id: newUser.id,
        username: newUser.username,
        email: newUser.email,
        name: newUser.name,
        approvalStatus: newUser.approval_status,
        createdAt: newUser.created_at,
      };

      sendCreated(res, responseData, '회원가입이 완료되었습니다. 관리자 승인 후 로그인이 가능합니다.');

    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      await client.end();
    }
  }
);

// 승인 대기 사용자 목록 조회 (관리자용)
export const getPendingUsers = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || (req.user.role !== USER_ROLES.ROOT && req.user.role !== USER_ROLES.SUPPLIER)) {
      throw new AppError('관리자만 접근 가능합니다.', 403);
    }

    const pool = getPool();

    const query = `
      SELECT 
        u.id, u.username, u.email, u.name, u.approval_status, u.created_at,
        c.company_name, c.business_number, c.contact_person, c.phone, c.address
      FROM users u
      JOIN customers c ON u.customer_id = c.id
      WHERE u.approval_status = $1
      ORDER BY u.created_at DESC
    `;

    const result = await pool.query(query, [APPROVAL_STATUS.PENDING]);

    const pendingUsers = result.rows.map(row => ({
      id: row.id,
      username: row.username,
      email: row.email,
      name: row.name,
      approvalStatus: row.approval_status,
      createdAt: row.created_at,
      customer: {
        companyName: row.company_name,
        businessNumber: row.business_number,
        contactPerson: row.contact_person,
        phone: row.phone,
        address: row.address,
      },
    }));

    sendSuccess(res, pendingUsers, '승인 대기 사용자 목록을 조회했습니다.');
  }
);

// 사용자 승인/거부 (관리자용)
export const approveUser = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    const { userId } = req.params;
    const { action, notes } = req.body; // action: 'approve' or 'reject'

    if (!req.user || (req.user.role !== USER_ROLES.ROOT && req.user.role !== USER_ROLES.SUPPLIER)) {
      throw new AppError('관리자만 접근 가능합니다.', 403);
    }

    if (!['approve', 'reject'].includes(action)) {
      throw new AppError('유효하지 않은 액션입니다.', 400);
    }

    const pool = getPool();

    // 사용자 존재 및 대기 상태 확인
    const userCheck = await pool.query(
      'SELECT id, username, approval_status FROM users WHERE id = $1',
      [userId]
    );

    if (userCheck.rows.length === 0) {
      throw new AppError('사용자를 찾을 수 없습니다.', 404);
    }

    const user = userCheck.rows[0];

    if (user.approval_status !== APPROVAL_STATUS.PENDING) {
      throw new AppError('이미 처리된 사용자입니다.', 400);
    }

    const approvalStatus = action === 'approve' ? APPROVAL_STATUS.APPROVED : APPROVAL_STATUS.REJECTED;

    // 승인/거부 처리
    await pool.query(
      `UPDATE users 
       SET approval_status = $1, approved_by = $2, approved_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       WHERE id = $3`,
      [approvalStatus, req.user.id, userId]
    );

    const message = action === 'approve' 
      ? `사용자 ${user.username}이 승인되었습니다.`
      : `사용자 ${user.username}이 거부되었습니다.`;

    sendSuccess(res, { approvalStatus }, message);
  }
);
