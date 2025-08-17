import { Request, Response, NextFunction } from 'express';
import { getPool } from '../database/connection';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/authMiddleware';
import { sendSuccess, sendCreated, sendUpdated, sendDeleted } from '../utils/response';

// 카테고리 목록 조회 (계층 구조)
export const getCategories = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const pool = getPool();

    const categoriesQuery = `
      SELECT 
        id, name, parent_id, description, sort_order, is_active,
        created_at, updated_at
      FROM categories 
      WHERE is_active = true
      ORDER BY parent_id NULLS FIRST, sort_order ASC, name ASC
    `;

    const result = await pool.query(categoriesQuery);

    // 계층 구조로 변환
    const categoryMap = new Map();
    const rootCategories: any[] = [];

    // 먼저 모든 카테고리를 Map에 저장
    result.rows.forEach(row => {
      const category = {
        id: row.id,
        name: row.name,
        parentId: row.parent_id,
        description: row.description,
        sortOrder: row.sort_order,
        isActive: row.is_active,
        children: [],
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };
      categoryMap.set(row.id, category);
    });

    // 계층 구조 구성
    categoryMap.forEach(category => {
      if (category.parentId) {
        const parent = categoryMap.get(category.parentId);
        if (parent) {
          parent.children.push(category);
        }
      } else {
        rootCategories.push(category);
      }
    });

    sendSuccess(res, rootCategories, '카테고리 목록을 조회했습니다.');
  }
);

// 플랫 카테고리 목록 조회 (셀렉트박스용)
export const getFlatCategories = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const pool = getPool();

    const categoriesQuery = `
      SELECT 
        c.id, c.name, c.parent_id, c.description,
        CASE 
          WHEN c.parent_id IS NULL THEN c.name
          ELSE p.name || ' > ' || c.name
        END as display_name
      FROM categories c
      LEFT JOIN categories p ON c.parent_id = p.id
      WHERE c.is_active = true
      ORDER BY c.parent_id NULLS FIRST, c.sort_order ASC, c.name ASC
    `;

    const result = await pool.query(categoriesQuery);

    const categories = result.rows.map(row => ({
      id: row.id,
      name: row.name,
      displayName: row.display_name,
      parentId: row.parent_id,
      description: row.description,
    }));

    sendSuccess(res, categories, '카테고리 목록을 조회했습니다.');
  }
);

// 특정 카테고리의 상품 개수 조회
export const getCategoryWithProductCount = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const pool = getPool();

    const query = `
      SELECT 
        c.id, c.name, c.parent_id, c.description, c.sort_order,
        COUNT(p.id) as product_count
      FROM categories c
      LEFT JOIN products p ON c.id = p.category_id AND p.is_active = true
      WHERE c.is_active = true
      GROUP BY c.id, c.name, c.parent_id, c.description, c.sort_order
      ORDER BY c.parent_id NULLS FIRST, c.sort_order ASC, c.name ASC
    `;

    const result = await pool.query(query);

    const categories = result.rows.map(row => ({
      id: row.id,
      name: row.name,
      parentId: row.parent_id,
      description: row.description,
      sortOrder: row.sort_order,
      productCount: parseInt(row.product_count),
    }));

    sendSuccess(res, categories, '카테고리별 상품 개수를 조회했습니다.');
  }
);

// 카테고리 상세 조회
export const getCategory = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;
    const pool = getPool();

    const categoryQuery = `
      SELECT 
        c.id, c.name, c.parent_id, c.description, c.sort_order, c.is_active,
        c.created_at, c.updated_at,
        p.name as parent_name,
        COUNT(pr.id) as product_count
      FROM categories c
      LEFT JOIN categories p ON c.parent_id = p.id
      LEFT JOIN products pr ON c.id = pr.category_id AND pr.is_active = true
      WHERE c.id = $1 AND c.is_active = true
      GROUP BY c.id, c.name, c.parent_id, c.description, c.sort_order, 
               c.is_active, c.created_at, c.updated_at, p.name
    `;

    const result = await pool.query(categoryQuery, [id]);

    if (result.rows.length === 0) {
      throw new AppError('카테고리를 찾을 수 없습니다.', 404);
    }

    const row = result.rows[0];
    const category = {
      id: row.id,
      name: row.name,
      parentId: row.parent_id,
      parentName: row.parent_name,
      description: row.description,
      sortOrder: row.sort_order,
      isActive: row.is_active,
      productCount: parseInt(row.product_count),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };

    sendSuccess(res, category, '카테고리 정보를 조회했습니다.');
  }
);

// 카테고리 생성 (관리자 전용)
export const createCategory = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    const { name, parentId, description, sortOrder = 0 } = req.body;
    const pool = getPool();

    // 부모 카테고리 존재 확인
    if (parentId) {
      const parentResult = await pool.query(
        'SELECT id FROM categories WHERE id = $1 AND is_active = true',
        [parentId]
      );
      
      if (parentResult.rows.length === 0) {
        throw new AppError('유효하지 않은 부모 카테고리입니다.', 400);
      }
    }

    // 중복 이름 확인 (같은 부모 하위에서)
    const duplicateQuery = parentId 
      ? 'SELECT id FROM categories WHERE name = $1 AND parent_id = $2 AND is_active = true'
      : 'SELECT id FROM categories WHERE name = $1 AND parent_id IS NULL AND is_active = true';
    
    const duplicateParams = parentId ? [name, parentId] : [name];
    const duplicateResult = await pool.query(duplicateQuery, duplicateParams);

    if (duplicateResult.rows.length > 0) {
      throw new AppError('같은 레벨에 동일한 이름의 카테고리가 이미 존재합니다.', 409);
    }

    // 카테고리 생성
    const createQuery = `
      INSERT INTO categories (name, parent_id, description, sort_order)
      VALUES ($1, $2, $3, $4)
      RETURNING id, name, parent_id, description, sort_order, is_active, created_at, updated_at
    `;

    const result = await pool.query(createQuery, [
      name,
      parentId || null,
      description || null,
      sortOrder
    ]);

    const newCategory = result.rows[0];

    sendCreated(res, {
      id: newCategory.id,
      name: newCategory.name,
      parentId: newCategory.parent_id,
      description: newCategory.description,
      sortOrder: newCategory.sort_order,
      isActive: newCategory.is_active,
      createdAt: newCategory.created_at,
      updatedAt: newCategory.updated_at,
    }, '카테고리가 성공적으로 생성되었습니다.');
  }
);

// 카테고리 수정 (관리자 전용)
export const updateCategory = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    const { id } = req.params;
    const { name, parentId, description, sortOrder } = req.body;
    const pool = getPool();

    // 카테고리 존재 확인
    const existingCategory = await pool.query(
      'SELECT id, parent_id FROM categories WHERE id = $1 AND is_active = true',
      [id]
    );

    if (existingCategory.rows.length === 0) {
      throw new AppError('카테고리를 찾을 수 없습니다.', 404);
    }

    // 자기 자신을 부모로 설정하는 것 방지
    if (parentId === id) {
      throw new AppError('자기 자신을 부모 카테고리로 설정할 수 없습니다.', 400);
    }

    // 부모 카테고리 존재 확인
    if (parentId) {
      const parentResult = await pool.query(
        'SELECT id FROM categories WHERE id = $1 AND is_active = true',
        [parentId]
      );
      
      if (parentResult.rows.length === 0) {
        throw new AppError('유효하지 않은 부모 카테고리입니다.', 400);
      }

      // 순환 참조 방지 (부모의 부모가 자기 자신인지 확인)
      const checkCircularQuery = `
        WITH RECURSIVE category_tree AS (
          SELECT id, parent_id, 1 as level
          FROM categories 
          WHERE id = $1
          
          UNION ALL
          
          SELECT c.id, c.parent_id, ct.level + 1
          FROM categories c
          JOIN category_tree ct ON c.id = ct.parent_id
          WHERE ct.level < 10
        )
        SELECT id FROM category_tree WHERE id = $2
      `;

      const circularResult = await pool.query(checkCircularQuery, [parentId, id]);
      
      if (circularResult.rows.length > 0) {
        throw new AppError('순환 참조가 발생합니다. 부모 카테고리를 확인해주세요.', 400);
      }
    }

    // 카테고리 업데이트
    const updateQuery = `
      UPDATE categories 
      SET name = $1, parent_id = $2, description = $3, sort_order = $4, updated_at = CURRENT_TIMESTAMP
      WHERE id = $5
      RETURNING id, name, parent_id, description, sort_order, is_active, created_at, updated_at
    `;

    const result = await pool.query(updateQuery, [
      name,
      parentId || null,
      description || null,
      sortOrder,
      id
    ]);

    const updatedCategory = result.rows[0];

    sendUpdated(res, {
      id: updatedCategory.id,
      name: updatedCategory.name,
      parentId: updatedCategory.parent_id,
      description: updatedCategory.description,
      sortOrder: updatedCategory.sort_order,
      isActive: updatedCategory.is_active,
      createdAt: updatedCategory.created_at,
      updatedAt: updatedCategory.updated_at,
    }, '카테고리가 성공적으로 수정되었습니다.');
  }
);

// 카테고리 삭제 (관리자 전용) - 소프트 삭제
export const deleteCategory = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    const { id } = req.params;
    const pool = getPool();

    // 카테고리 존재 확인
    const existingCategory = await pool.query(
      'SELECT id FROM categories WHERE id = $1 AND is_active = true',
      [id]
    );

    if (existingCategory.rows.length === 0) {
      throw new AppError('카테고리를 찾을 수 없습니다.', 404);
    }

    // 하위 카테고리 존재 확인
    const childrenResult = await pool.query(
      'SELECT id FROM categories WHERE parent_id = $1 AND is_active = true',
      [id]
    );

    if (childrenResult.rows.length > 0) {
      throw new AppError('하위 카테고리가 존재하여 삭제할 수 없습니다.', 400);
    }

    // 해당 카테고리에 속한 상품 존재 확인
    const productsResult = await pool.query(
      'SELECT id FROM products WHERE category_id = $1 AND is_active = true',
      [id]
    );

    if (productsResult.rows.length > 0) {
      throw new AppError('해당 카테고리에 등록된 상품이 있어 삭제할 수 없습니다.', 400);
    }

    // 소프트 삭제
    await pool.query(
      'UPDATE categories SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
      [id]
    );

    sendDeleted(res, '카테고리가 성공적으로 삭제되었습니다.');
  }
);
