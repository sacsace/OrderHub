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
    role: 'root' | 'supplier' | 'staff' | 'customer' | 'buyer';
    supplierId?: string;
    customerId?: string;
    permissions?: string[];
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
        u.id, u.username, u.email, u.name, u.role, 
        u.supplier_id, u.customer_id, u.is_active, u.last_login_at,
        u.approval_status
      FROM users u
      WHERE u.id = $1 AND u.is_active = true AND u.approval_status = 'approved'
    `;

    const userResult = await pool.query(userQuery, [decoded.userId]);

    if (userResult.rows.length === 0) {
      throw new AppError('유효하지 않은 사용자입니다.', 401);
    }

    const user = userResult.rows[0];

    // 사용자 권한 정보 조회
    const { getUserPermissions } = await import('../utils/permissions');
    const permissions = await getUserPermissions(user.id);

    // req.user에 사용자 정보 추가
    req.user = {
      id: user.id,
      username: user.username,
      email: user.email,
      name: user.name,
      role: user.role,
      supplierId: user.supplier_id,
      customerId: user.customer_id,
      permissions,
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

// 고객사 데이터 접근 제어 
export const authorizeCustomerData = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('인증이 필요합니다.', 401);
    }

    // Root는 모든 데이터 접근 가능
    if (req.user.role === 'root') {
      next();
      return;
    }

    const customerId = req.params.customerId || req.query.customerId || req.body.customerId;
    
    if (!customerId) {
      next();
      return;
    }

    const { canAccessCustomerData } = await import('../utils/permissions');
    const hasAccess = await canAccessCustomerData(req.user.id, customerId);
    
    if (!hasAccess) {
      throw new AppError('이 고객사 데이터에 접근할 권한이 없습니다.', 403);
    }

    next();
  } catch (error) {
    next(error);
  }
};

// 유통업체 데이터 접근 제어
export const authorizeSupplierData = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('인증이 필요합니다.', 401);
    }

    // Root는 모든 데이터 접근 가능
    if (req.user.role === 'root') {
      next();
      return;
    }

    const supplierId = req.params.supplierId || req.query.supplierId || req.body.supplierId;
    
    if (!supplierId) {
      next();
      return;
    }

    const { canAccessSupplierData } = await import('../utils/permissions');
    const hasAccess = await canAccessSupplierData(req.user.id, supplierId);
    
    if (!hasAccess) {
      throw new AppError('이 유통업체 데이터에 접근할 권한이 없습니다.', 403);
    }

    next();
  } catch (error) {
    next(error);
  }
};
