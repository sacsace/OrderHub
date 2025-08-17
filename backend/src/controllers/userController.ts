import { Request, Response, NextFunction } from 'express';
import { getPool } from '../database/connection';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/authMiddleware';
import { sendSuccess, sendPaginatedSuccess, sendCreated, sendUpdated, sendDeleted, calculatePagination } from '../utils/response';
import { hashPassword } from '../utils/auth';
import { withTransaction } from '../utils/database';

// 사용자 목록 조회
export const getUsers = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const pool = getPool();
    
    const {
      page = 1,
      limit = 20,
      search = '',
      role = '',
      isActive = '',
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
      conditions.push(`(u.name ILIKE $${paramIndex} OR u.username ILIKE $${paramIndex} OR u.email ILIKE $${paramIndex})`);
      values.push(`%${search.trim()}%`);
      paramIndex++;
    }

    // 역할 필터
    if (role && typeof role === 'string' && ['customer', 'staff', 'admin'].includes(role)) {
      conditions.push(`u.role = $${paramIndex}`);
      values.push(role);
      paramIndex++;
    }

    // 활성화 상태 필터
    if (isActive && typeof isActive === 'string' && ['true', 'false'].includes(isActive)) {
      conditions.push(`u.is_active = $${paramIndex}`);
      values.push(isActive === 'true');
      paramIndex++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // 정렬 옵션 검증
    const validSortBy = ['created_at', 'name', 'username', 'email', 'role', 'last_login_at'];
    const validSortOrder = ['asc', 'desc'];
    const finalSortBy = validSortBy.includes(sortBy as string) ? String(sortBy) : 'created_at';
    const finalSortOrder = validSortOrder.includes(sortOrder as string) ? String(sortOrder) : 'desc';

    // 총 개수 조회
    const countQuery = `
      SELECT COUNT(*) as total
      FROM users u
      LEFT JOIN customers c ON u.customer_id = c.id
      ${whereClause}
    `;

    const countResult = await pool.query(countQuery, values);
    const total = parseInt(countResult.rows[0].total);

    // 사용자 목록 조회
    const usersQuery = `
      SELECT 
        u.id, u.username, u.email, u.name, u.role, u.customer_id,
        u.is_active, u.last_login_at, u.created_at, u.updated_at,
        c.company_name as customer_name
      FROM users u
      LEFT JOIN customers c ON u.customer_id = c.id
      ${whereClause}
      ORDER BY u.${finalSortBy} ${finalSortOrder.toUpperCase()}
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    values.push(validLimit, offset);

    const usersResult = await pool.query(usersQuery, values);

    const users = usersResult.rows.map(row => ({
      id: row.id,
      username: row.username,
      email: row.email,
      name: row.name,
      role: row.role,
      customerId: row.customer_id,
      customerName: row.customer_name,
      isActive: row.is_active,
      lastLoginAt: row.last_login_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));

    sendPaginatedSuccess(res, users, {
      page: parseInt(page as string),
      limit: validLimit,
      total,
    }, '사용자 목록을 조회했습니다.');
  }
);

// 사용자 상세 조회
export const getUser = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;
    const pool = getPool();

    const userQuery = `
      SELECT 
        u.id, u.username, u.email, u.name, u.role, u.customer_id,
        u.is_active, u.last_login_at, u.created_at, u.updated_at,
        c.company_name as customer_name, c.contact_person, c.phone
      FROM users u
      LEFT JOIN customers c ON u.customer_id = c.id
      WHERE u.id = $1
    `;

    const result = await pool.query(userQuery, [id]);

    if (result.rows.length === 0) {
      throw new AppError('사용자를 찾을 수 없습니다.', 404);
    }

    const user = result.rows[0];

    const userData = {
      id: user.id,
      username: user.username,
      email: user.email,
      name: user.name,
      role: user.role,
      customerId: user.customer_id,
      customerName: user.customer_name,
      customerContact: user.contact_person,
      customerPhone: user.phone,
      isActive: user.is_active,
      lastLoginAt: user.last_login_at,
      createdAt: user.created_at,
      updatedAt: user.updated_at,
    };

    sendSuccess(res, userData, '사용자 정보를 조회했습니다.');
  }
);

// 사용자 생성
export const createUser = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    const { username, email, password, name, role, customerId } = req.body;
    
    if (!req.user) {
      throw new AppError('인증이 필요합니다.', 401);
    }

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

    // 고객 역할인 경우 고객사 확인
    if (role === 'customer') {
      if (!customerId) {
        throw new AppError('고객 사용자는 고객사를 지정해야 합니다.', 400);
      }

      const customerCheck = await pool.query(
        'SELECT id FROM customers WHERE id = $1 AND is_active = true',
        [customerId]
      );

      if (customerCheck.rows.length === 0) {
        throw new AppError('유효하지 않은 고객사입니다.', 400);
      }
    }

    const hashedPassword = await hashPassword(password);

    const newUserId = await withTransaction(async (client) => {
      const insertQuery = `
        INSERT INTO users (username, email, password_hash, name, role, customer_id, is_active)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING id
      `;

      const result = await client.query(insertQuery, [
        username,
        email,
        hashedPassword,
        name,
        role,
        role === 'customer' ? customerId : null,
        true
      ]);

      return result.rows[0].id;
    });

    // 생성된 사용자 조회
    const userQuery = `
      SELECT 
        u.id, u.username, u.email, u.name, u.role, u.customer_id,
        u.is_active, u.created_at, u.updated_at,
        c.company_name as customer_name
      FROM users u
      LEFT JOIN customers c ON u.customer_id = c.id
      WHERE u.id = $1
    `;

    const newUserResult = await pool.query(userQuery, [newUserId]);
    const newUser = newUserResult.rows[0];

    const responseData = {
      id: newUser.id,
      username: newUser.username,
      email: newUser.email,
      name: newUser.name,
      role: newUser.role,
      customerId: newUser.customer_id,
      customerName: newUser.customer_name,
      isActive: newUser.is_active,
      createdAt: newUser.created_at,
      updatedAt: newUser.updated_at,
    };

    sendCreated(res, responseData, '사용자가 성공적으로 생성되었습니다.');
  }
);

// 사용자 정보 수정
export const updateUser = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    const { id } = req.params;
    const { email, name, role, customerId, isActive } = req.body;
    
    if (!req.user) {
      throw new AppError('인증이 필요합니다.', 401);
    }

    const pool = getPool();

    // 사용자 존재 확인
    const existingUserResult = await pool.query(
      'SELECT id, username, role FROM users WHERE id = $1',
      [id]
    );

    if (existingUserResult.rows.length === 0) {
      throw new AppError('사용자를 찾을 수 없습니다.', 404);
    }

    // 이메일 중복 확인 (본인 제외)
    if (email) {
      const emailCheck = await pool.query(
        'SELECT id FROM users WHERE email = $1 AND id != $2',
        [email, id]
      );

      if (emailCheck.rows.length > 0) {
        throw new AppError('이미 사용 중인 이메일입니다.', 400);
      }
    }

    // 고객 역할인 경우 고객사 확인
    if (role === 'customer' && customerId) {
      const customerCheck = await pool.query(
        'SELECT id FROM customers WHERE id = $1 AND is_active = true',
        [customerId]
      );

      if (customerCheck.rows.length === 0) {
        throw new AppError('유효하지 않은 고객사입니다.', 400);
      }
    }

    // 업데이트할 필드 구성
    const updateFields: string[] = [];
    const updateValues: any[] = [];
    let paramIndex = 1;

    if (email !== undefined) {
      updateFields.push(`email = $${paramIndex}`);
      updateValues.push(email);
      paramIndex++;
    }

    if (name !== undefined) {
      updateFields.push(`name = $${paramIndex}`);
      updateValues.push(name);
      paramIndex++;
    }

    if (role !== undefined) {
      updateFields.push(`role = $${paramIndex}`);
      updateValues.push(role);
      paramIndex++;
    }

    if (customerId !== undefined) {
      updateFields.push(`customer_id = $${paramIndex}`);
      updateValues.push(role === 'customer' ? customerId : null);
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
      UPDATE users 
      SET ${updateFields.join(', ')}
      WHERE id = $${paramIndex}
    `;

    await pool.query(updateQuery, updateValues);

    // 업데이트된 사용자 조회
    const userQuery = `
      SELECT 
        u.id, u.username, u.email, u.name, u.role, u.customer_id,
        u.is_active, u.last_login_at, u.created_at, u.updated_at,
        c.company_name as customer_name
      FROM users u
      LEFT JOIN customers c ON u.customer_id = c.id
      WHERE u.id = $1
    `;

    const updatedUserResult = await pool.query(userQuery, [id]);
    const updatedUser = updatedUserResult.rows[0];

    const responseData = {
      id: updatedUser.id,
      username: updatedUser.username,
      email: updatedUser.email,
      name: updatedUser.name,
      role: updatedUser.role,
      customerId: updatedUser.customer_id,
      customerName: updatedUser.customer_name,
      isActive: updatedUser.is_active,
      lastLoginAt: updatedUser.last_login_at,
      createdAt: updatedUser.created_at,
      updatedAt: updatedUser.updated_at,
    };

    sendUpdated(res, responseData, '사용자 정보가 수정되었습니다.');
  }
);

// 사용자 비밀번호 재설정
export const resetUserPassword = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    const { id } = req.params;
    const { newPassword } = req.body;
    
    if (!req.user) {
      throw new AppError('인증이 필요합니다.', 401);
    }

    const pool = getPool();

    // 사용자 존재 확인
    const userCheck = await pool.query(
      'SELECT id FROM users WHERE id = $1',
      [id]
    );

    if (userCheck.rows.length === 0) {
      throw new AppError('사용자를 찾을 수 없습니다.', 404);
    }

    const hashedPassword = await hashPassword(newPassword);

    await pool.query(
      'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [hashedPassword, id]
    );

    sendSuccess(res, null, '비밀번호가 재설정되었습니다.');
  }
);

// 사용자 삭제 (비활성화)
export const deleteUser = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    const { id } = req.params;
    
    if (!req.user) {
      throw new AppError('인증이 필요합니다.', 401);
    }

    // 자기 자신을 삭제하려는지 확인
    if (req.user.id === id) {
      throw new AppError('자기 자신을 삭제할 수 없습니다.', 400);
    }

    const pool = getPool();

    // 사용자 존재 확인
    const userCheck = await pool.query(
      'SELECT id FROM users WHERE id = $1',
      [id]
    );

    if (userCheck.rows.length === 0) {
      throw new AppError('사용자를 찾을 수 없습니다.', 404);
    }

    // 사용자 비활성화
    await pool.query(
      'UPDATE users SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
      [id]
    );

    sendDeleted(res, '사용자가 비활성화되었습니다.');
  }
);
