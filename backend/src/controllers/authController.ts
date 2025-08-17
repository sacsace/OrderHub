import { Request, Response, NextFunction } from 'express';
import { getPool } from '../database/connection';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/authMiddleware';
import { hashPassword, comparePassword, generateToken } from '../utils/auth';
import { sendSuccess, sendCreated } from '../utils/response';

// 로그인
export const login = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const { username, password } = req.body;
    const pool = getPool();

    // 사용자 조회
    const userQuery = `
      SELECT 
        u.id, u.username, u.email, u.password_hash, u.name, u.role, 
        u.customer_id, u.is_active,
        c.company_name, c.contact_person
      FROM users u
      LEFT JOIN customers c ON u.customer_id = c.id
      WHERE u.username = $1 AND u.is_active = true
    `;

    const userResult = await pool.query(userQuery, [username]);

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

    // 응답 데이터 준비
    const responseData = {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        name: user.name,
        role: user.role,
        customerId: user.customer_id,
        customerName: user.company_name,
        contactPerson: user.contact_person,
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
        u.id, u.username, u.email, u.name, u.role, u.customer_id,
        u.last_login_at, u.created_at,
        c.company_name, c.contact_person, c.email as customer_email,
        c.phone as customer_phone, c.address as customer_address
      FROM users u
      LEFT JOIN customers c ON u.customer_id = c.id
      WHERE u.id = $1 AND u.is_active = true
    `;

    const userResult = await pool.query(userQuery, [req.user.id]);

    if (userResult.rows.length === 0) {
      throw new AppError('사용자를 찾을 수 없습니다.', 404);
    }

    const user = userResult.rows[0];

    const responseData = {
      id: user.id,
      username: user.username,
      email: user.email,
      name: user.name,
      role: user.role,
      customerId: user.customer_id,
      lastLoginAt: user.last_login_at,
      createdAt: user.created_at,
      customer: user.customer_id ? {
        name: user.company_name,
        contactPerson: user.contact_person,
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
