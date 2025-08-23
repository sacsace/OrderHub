import { Request, Response, NextFunction } from 'express';
import { AppError } from './errorHandler';
import { AuthRequest } from './authMiddleware';
import { hasPermission, hasAnyPermission, hasAllPermissions } from '../utils/permissions';
import { USER_ROLES } from '../constants/roles';
import { PERMISSION_GROUPS } from '../constants/permissions';

// 권한 체크 미들웨어 팩토리
export function requirePermission(permissionName: string) {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        throw new AppError('인증이 필요합니다.', 401);
      }

      const hasAccess = await hasPermission(req.user.id, permissionName);
      
      if (!hasAccess) {
        throw new AppError('이 작업을 수행할 권한이 없습니다.', 403);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

// 복수 권한 체크 미들웨어 (AND 조건)
export function requireAllPermissions(permissionNames: string[]) {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        throw new AppError('인증이 필요합니다.', 401);
      }

      const hasAccess = await hasAllPermissions(req.user.id, permissionNames);
      
      if (!hasAccess) {
        throw new AppError('이 작업을 수행할 권한이 없습니다.', 403);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

// 복수 권한 체크 미들웨어 (OR 조건)
export function requireAnyPermission(permissionNames: string[]) {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        throw new AppError('인증이 필요합니다.', 401);
      }

      const hasAccess = await hasAnyPermission(req.user.id, permissionNames);
      
      if (!hasAccess) {
        throw new AppError('이 작업을 수행할 권한이 없습니다.', 403);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

// 역할 기반 권한 체크 미들웨어
export function requireRole(roles: string | string[]) {
  const allowedRoles = Array.isArray(roles) ? roles : [roles];
  
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        throw new AppError('인증이 필요합니다.', 401);
      }

      if (!allowedRoles.includes(req.user.role)) {
        throw new AppError('이 작업을 수행할 권한이 없습니다.', 403);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

// 리소스별 권한 체크 미들웨어
export function requireResourcePermission(resource: string, action: string) {
  const permissionName = `${resource}.${action}`;
  return requirePermission(permissionName);
}

// 관리자 전용 미들웨어 (root, supplier)
export const requireAdmin = requireRole([USER_ROLES.ROOT, USER_ROLES.SUPPLIER]);

// 직원 이상 권한 미들웨어 (root, supplier, staff)
export const requireStaff = requireRole([USER_ROLES.ROOT, USER_ROLES.SUPPLIER, USER_ROLES.STAFF]);

// 고객 이상 권한 미들웨어 (모든 역할)
export const requireAuth = requireRole([
  USER_ROLES.ROOT, 
  USER_ROLES.SUPPLIER, 
  USER_ROLES.STAFF, 
  USER_ROLES.CUSTOMER, 
  USER_ROLES.BUYER
]);

// 유통업체 관련 권한 체크
export const requireSupplierAccess = requireAnyPermission(PERMISSION_GROUPS.SUPPLIER_ACCESS);

// 상품 관리 권한 체크
export const requireProductManagement = requireAnyPermission(PERMISSION_GROUPS.PRODUCT_MANAGEMENT);

// 주문 처리 권한 체크
export const requireOrderProcessing = requireAnyPermission(PERMISSION_GROUPS.ORDER_PROCESSING);

// 사용자 관리 권한 체크
export const requireUserManagement = requireAnyPermission(PERMISSION_GROUPS.USER_MANAGEMENT);

// 고객사 관리 권한 체크
export const requireCustomerManagement = requireAnyPermission(PERMISSION_GROUPS.CUSTOMER_MANAGEMENT);
