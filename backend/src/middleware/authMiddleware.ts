import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { getPool } from '../database/connection';
import { AppError } from './errorHandler';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    username: string;
    email: string;
    name: string;
    role: 'customer' | 'staff' | 'admin';
    customerId?: string;
  };
}

export const authenticateToken = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      throw new AppError('접근 토큰이 필요합니다.', 401);
    }

    if (!process.env.JWT_SECRET) {
      throw new AppError('JWT 시크릿이 설정되지 않았습니다.', 500);
    }

    // JWT 토큰 검증
    const decoded = jwt.verify(token, process.env.JWT_SECRET) as any;

    // 데이터베이스에서 사용자 정보 조회
    const pool = getPool();
    const userQuery = `
      SELECT 
        u.id, u.username, u.email, u.name, u.role, u.customer_id,
        u.is_active, u.last_login_at
      FROM users u
      WHERE u.id = $1 AND u.is_active = true
    `;

    const userResult = await pool.query(userQuery, [decoded.userId]);

    if (userResult.rows.length === 0) {
      throw new AppError('유효하지 않은 사용자입니다.', 401);
    }

    const user = userResult.rows[0];

    // req.user에 사용자 정보 추가
    req.user = {
      id: user.id,
      username: user.username,
      email: user.email,
      name: user.name,
      role: user.role,
      customerId: user.customer_id,
    };

    next();
  } catch (error: any) {
    if (error.name === 'JsonWebTokenError') {
      next(new AppError('유효하지 않은 토큰입니다.', 401));
    } else if (error.name === 'TokenExpiredError') {
      next(new AppError('토큰이 만료되었습니다.', 401));
    } else {
      next(error);
    }
  }
};

// 역할 기반 접근 제어
export const authorize = (...roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError('인증이 필요합니다.', 401));
      return;
    }

    if (!roles.includes(req.user.role)) {
      next(new AppError('접근 권한이 없습니다.', 403));
      return;
    }

    next();
  };
};

// 고객사 데이터 접근 제어 (고객은 자신의 회사 데이터만 접근)
export const authorizeCustomerData = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    next(new AppError('인증이 필요합니다.', 401));
    return;
  }

  // 관리자와 직원은 모든 데이터 접근 가능
  if (req.user.role === 'admin' || req.user.role === 'staff') {
    next();
    return;
  }

  // 고객은 자신의 회사 데이터만 접근 가능
  if (req.user.role === 'customer') {
    const customerId = req.params.customerId || req.query.customerId || req.body.customerId;
    
    if (customerId && customerId !== req.user.customerId) {
      next(new AppError('다른 회사의 데이터에 접근할 수 없습니다.', 403));
      return;
    }
  }

  next();
};
