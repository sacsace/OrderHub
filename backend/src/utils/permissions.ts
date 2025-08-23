import { getPool } from '../database/connection';
import { USER_ROLES, APPROVAL_STATUS } from '../constants/roles';

// 권한 체크 유틸리티 타입
export interface UserWithPermissions {
  id: string;
  username: string;
  email: string;
  name: string;
  role: typeof USER_ROLES[keyof typeof USER_ROLES];
  supplierId?: string;
  customerId?: string;
  permissions?: string[];
}

// 권한 체크 함수
export async function hasPermission(
  userId: string,
  permissionName: string
): Promise<boolean> {
  const pool = getPool();

  try {
    // 사용자 정보와 역할 조회
    const userQuery = `
      SELECT role FROM users 
      WHERE id = $1 AND is_active = true AND approval_status = $2
    `;
    const userResult = await pool.query(userQuery, [userId, APPROVAL_STATUS.APPROVED]);

    if (userResult.rows.length === 0) {
      return false;
    }

    const { role } = userResult.rows[0];

    // Root는 모든 권한을 가짐
    if (role === USER_ROLES.ROOT) {
      return true;
    }

    // 역할별 권한 체크
    const rolePermissionQuery = `
      SELECT 1 FROM role_permissions rp
      JOIN permissions p ON rp.permission_id = p.id
      WHERE rp.role = $1 AND p.name = $2
    `;
    const rolePermissionResult = await pool.query(rolePermissionQuery, [role, permissionName]);

    if (rolePermissionResult.rows.length > 0) {
      return true;
    }

    // 사용자별 추가 권한 체크
    const userPermissionQuery = `
      SELECT 1 FROM user_permissions up
      JOIN permissions p ON up.permission_id = p.id
      WHERE up.user_id = $1 AND p.name = $2
    `;
    const userPermissionResult = await pool.query(userPermissionQuery, [userId, permissionName]);

    return userPermissionResult.rows.length > 0;
  } catch (error) {
    console.error('권한 체크 중 오류:', error);
    return false;
  }
}

// 복수 권한 체크 (AND 조건)
export async function hasAllPermissions(
  userId: string,
  permissionNames: string[]
): Promise<boolean> {
  for (const permission of permissionNames) {
    const hasAccess = await hasPermission(userId, permission);
    if (!hasAccess) {
      return false;
    }
  }
  return true;
}

// 복수 권한 체크 (OR 조건)
export async function hasAnyPermission(
  userId: string,
  permissionNames: string[]
): Promise<boolean> {
  for (const permission of permissionNames) {
    const hasAccess = await hasPermission(userId, permission);
    if (hasAccess) {
      return true;
    }
  }
  return false;
}

// 사용자의 모든 권한 조회
export async function getUserPermissions(userId: string): Promise<string[]> {
  const pool = getPool();

  try {
    const userQuery = `
      SELECT role FROM users 
      WHERE id = $1 AND is_active = true AND approval_status = $2
    `;
    const userResult = await pool.query(userQuery, [userId, APPROVAL_STATUS.APPROVED]);

    if (userResult.rows.length === 0) {
      return [];
    }

    const { role } = userResult.rows[0];

    // Root는 모든 권한을 가짐
    if (role === USER_ROLES.ROOT) {
      const allPermissionsQuery = `SELECT name FROM permissions`;
      const allPermissionsResult = await pool.query(allPermissionsQuery);
      return allPermissionsResult.rows.map(row => row.name);
    }

    // 역할별 권한 + 사용자별 추가 권한 조회
    const permissionsQuery = `
      SELECT DISTINCT p.name 
      FROM permissions p
      WHERE p.id IN (
        -- 역할별 권한
        SELECT rp.permission_id FROM role_permissions rp WHERE rp.role = $2
        UNION
        -- 사용자별 추가 권한
        SELECT up.permission_id FROM user_permissions up WHERE up.user_id = $1
      )
      ORDER BY p.name
    `;
    
    const permissionsResult = await pool.query(permissionsQuery, [userId, role]);
    return permissionsResult.rows.map(row => row.name);
  } catch (error) {
    console.error('사용자 권한 조회 중 오류:', error);
    return [];
  }
}

// 데이터 접근 권한 체크 (회사별 데이터 분리)
export async function canAccessSupplierData(
  userId: string, 
  targetSupplierId: string
): Promise<boolean> {
  const pool = getPool();

  try {
    const userQuery = `
      SELECT role, supplier_id FROM users 
      WHERE id = $1 AND is_active = true AND approval_status = 'approved'
    `;
    const userResult = await pool.query(userQuery, [userId]);

    if (userResult.rows.length === 0) {
      return false;
    }

    const { role, supplier_id } = userResult.rows[0];

    // Root는 모든 데이터 접근 가능
    if (role === 'root') {
      return true;
    }

    // Supplier/Staff는 자신의 회사 데이터만 접근 가능
    if ((role === 'supplier' || role === 'staff') && supplier_id === targetSupplierId) {
      return true;
    }

    return false;
  } catch (error) {
    console.error('데이터 접근 권한 체크 중 오류:', error);
    return false;
  }
}

// 고객사 데이터 접근 권한 체크
export async function canAccessCustomerData(
  userId: string, 
  targetCustomerId: string
): Promise<boolean> {
  const pool = getPool();

  try {
    const userQuery = `
      SELECT u.role, u.supplier_id, u.customer_id, c.supplier_id as customer_supplier_id
      FROM users u
      LEFT JOIN customers c ON u.customer_id = c.id
      WHERE u.id = $1 AND u.is_active = true AND u.approval_status = 'approved'
    `;
    const userResult = await pool.query(userQuery, [userId]);

    if (userResult.rows.length === 0) {
      return false;
    }

    const { role, supplier_id, customer_id, customer_supplier_id } = userResult.rows[0];

    // Root는 모든 데이터 접근 가능
    if (role === 'root') {
      return true;
    }

    // Customer/Buyer는 자신의 고객사 데이터만 접근 가능
    if ((role === 'customer' || role === 'buyer') && customer_id === targetCustomerId) {
      return true;
    }

    // Supplier/Staff는 자신의 고객사들 데이터 접근 가능
    if ((role === 'supplier' || role === 'staff')) {
      const customerQuery = `
        SELECT 1 FROM customers 
        WHERE id = $1 AND supplier_id = $2
      `;
      const customerResult = await pool.query(customerQuery, [targetCustomerId, supplier_id]);
      return customerResult.rows.length > 0;
    }

    return false;
  } catch (error) {
    console.error('고객사 데이터 접근 권한 체크 중 오류:', error);
    return false;
  }
}

// 권한별 리소스 필터링 함수
export async function filterResourcesByPermission(
  userId: string,
  resourceType: 'products' | 'customers' | 'orders',
  baseQuery: string,
  queryParams: any[] = []
): Promise<{ query: string; params: any[] }> {
  const pool = getPool();

  try {
    const userQuery = `
      SELECT role, supplier_id, customer_id FROM users 
      WHERE id = $1 AND is_active = true AND approval_status = 'approved'
    `;
    const userResult = await pool.query(userQuery, [userId]);

    if (userResult.rows.length === 0) {
      throw new Error('유효하지 않은 사용자입니다.');
    }

    const { role, supplier_id, customer_id } = userResult.rows[0];

    // Root는 필터링 없음
    if (role === 'root') {
      return { query: baseQuery, params: queryParams };
    }

    let filterCondition = '';
    const newParams = [...queryParams];

    switch (resourceType) {
      case 'products':
        if (role === 'supplier' || role === 'staff') {
          filterCondition = ` AND supplier_id = $${newParams.length + 1}`;
          newParams.push(supplier_id);
        } else {
          // Customer/Buyer는 자신의 유통업체 상품만 조회
          const customerSupplierQuery = `
            SELECT supplier_id FROM customers WHERE id = $1
          `;
          const customerSupplierResult = await pool.query(customerSupplierQuery, [customer_id]);
          if (customerSupplierResult.rows.length > 0) {
            filterCondition = ` AND supplier_id = $${newParams.length + 1}`;
            newParams.push(customerSupplierResult.rows[0].supplier_id);
          }
        }
        break;

      case 'customers':
        if (role === 'supplier' || role === 'staff') {
          filterCondition = ` AND supplier_id = $${newParams.length + 1}`;
          newParams.push(supplier_id);
        } else if (role === 'customer' || role === 'buyer') {
          filterCondition = ` AND id = $${newParams.length + 1}`;
          newParams.push(customer_id);
        }
        break;

      case 'orders':
        if (role === 'supplier' || role === 'staff') {
          filterCondition = ` AND customer_id IN (SELECT id FROM customers WHERE supplier_id = $${newParams.length + 1})`;
          newParams.push(supplier_id);
        } else if (role === 'customer' || role === 'buyer') {
          filterCondition = ` AND customer_id = $${newParams.length + 1}`;
          newParams.push(customer_id);
        }
        break;
    }

    const filteredQuery = baseQuery + filterCondition;
    return { query: filteredQuery, params: newParams };
  } catch (error) {
    console.error('리소스 필터링 중 오류:', error);
    throw error;
  }
}
