import { Request, Response, NextFunction } from 'express';
import { getPool } from '../database/connection';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/authMiddleware';
import { sendSuccess, sendPaginatedSuccess, sendCreated, sendUpdated, sendDeleted, calculatePagination } from '../utils/response';
import { filterResourcesByPermission } from '../utils/permissions';

// 상품 목록 조회 (페이지네이션, 검색, 필터링 지원)
export const getProducts = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    const pool = getPool();
    
    // 쿼리 파라미터 추출
    const {
      page = 1,
      limit = 20,
      search = '',
      categoryId = '',
      minPrice = '',
      maxPrice = '',
      inStockOnly = 'false',
      sortBy = 'name',
      sortOrder = 'asc'
    } = req.query;

    // 페이지네이션 계산
    const { offset, limit: validLimit } = calculatePagination(
      parseInt(page as string),
      parseInt(limit as string)
    );

    // WHERE 조건 구성
    const conditions: string[] = ['p.is_active = true'];
    const values: any[] = [];
    let paramIndex = 1;

    // 검색 조건
    if (search && typeof search === 'string' && search.trim()) {
      conditions.push(`(p.name ILIKE $${paramIndex} OR p.description ILIKE $${paramIndex})`);
      values.push(`%${search.trim()}%`);
      paramIndex++;
    }

    // 카테고리 필터
    if (categoryId && typeof categoryId === 'string' && categoryId.trim()) {
      conditions.push(`p.category_id = $${paramIndex}`);
      values.push(categoryId.trim());
      paramIndex++;
    }

    // 가격 범위 필터
    if (minPrice && typeof minPrice === 'string' && !isNaN(parseFloat(minPrice))) {
      conditions.push(`p.price >= $${paramIndex}`);
      values.push(parseFloat(minPrice));
      paramIndex++;
    }

    if (maxPrice && typeof maxPrice === 'string' && !isNaN(parseFloat(maxPrice))) {
      conditions.push(`p.price <= $${paramIndex}`);
      values.push(parseFloat(maxPrice));
      paramIndex++;
    }

    // 재고 있는 상품만 필터
    if (inStockOnly === 'true') {
      conditions.push(`(
        (p.inventory_type = 'simple' AND p.is_in_stock = true) OR
        (p.inventory_type = 'detailed' AND p.stock_quantity > 0)
      )`);
    }

    // 정렬 옵션 검증
    const validSortBy = ['name', 'price', 'created_at'];
    const validSortOrder = ['asc', 'desc'];
    const finalSortBy = validSortBy.includes(sortBy as string) ? String(sortBy) : 'name';
    const finalSortOrder = validSortOrder.includes(sortOrder as string) ? String(sortOrder) : 'asc';

    // 사용자 권한에 따른 제품 필터링 적용
    if (!req.user) {
      throw new AppError('인증이 필요합니다.', 401);
    }

    // 기본 쿼리에 업체별 필터링 적용
    const baseCountQuery = `
      SELECT COUNT(*) as total
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE ${conditions.join(' AND ')}
    `;

    const baseProductsQuery = `
      SELECT 
        p.id, p.name, p.description, p.unit, p.specification, p.price,
        p.supplier_id, p.image_url, p.inventory_type, p.stock_quantity, p.is_in_stock,
        p.min_order_quantity, p.created_at, p.updated_at,
        c.id as category_id, c.name as category_name,
        s.company_name as supplier_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      WHERE ${conditions.join(' AND ')}
      ORDER BY p.${finalSortBy} ${finalSortOrder.toUpperCase()}
    `;

    // 권한별 필터링 적용
    const { query: filteredCountQuery, params: countParams } = await filterResourcesByPermission(
      req.user.id,
      'products',
      baseCountQuery,
      values
    );

    const { query: filteredProductsQuery, params: productsParams } = await filterResourcesByPermission(
      req.user.id,
      'products',
      baseProductsQuery,
      values
    );

    // 총 개수 조회
    const countResult = await pool.query(filteredCountQuery, countParams);
    const total = parseInt(countResult.rows[0].total);

    // 페이지네이션 파라미터 추가
    const finalProductsQuery = `${filteredProductsQuery} LIMIT $${productsParams.length + 1} OFFSET $${productsParams.length + 2}`;
    const finalProductsParams = [...productsParams, validLimit, offset];

    // 상품 목록 조회
    const productsResult = await pool.query(finalProductsQuery, finalProductsParams);

    // 응답 데이터 포맷팅
    const products = productsResult.rows.map(row => ({
      id: row.id,
      name: row.name,
      description: row.description,
      unit: row.unit,
      specification: row.specification,
      price: parseFloat(row.price),
      supplierId: row.supplier_id,
      supplier: row.supplier_name,
      imageUrl: row.image_url,
      inventoryType: row.inventory_type,
      stockQuantity: row.stock_quantity,
      isInStock: row.inventory_type === 'simple' ? row.is_in_stock : row.stock_quantity > 0,
      stockDisplay: row.inventory_type === 'simple' 
        ? (row.is_in_stock ? '재고 있음' : '품절')
        : `${row.stock_quantity}개`,
      minOrderQuantity: row.min_order_quantity,
      category: row.category_id ? {
        id: row.category_id,
        name: row.category_name
      } : null,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));

    sendPaginatedSuccess(res, products, {
      page: parseInt(page as string),
      limit: validLimit,
      total,
    }, '상품 목록을 조회했습니다.');
  }
);

// 상품 상세 조회
export const getProduct = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    const { id } = req.params;
    const pool = getPool();

    if (!req.user) {
      throw new AppError('인증이 필요합니다.', 401);
    }

    // 업체별 필터링이 적용된 상품 조회
    const baseQuery = `
      SELECT 
        p.id, p.name, p.description, p.unit, p.specification, p.price,
        p.supplier_id, p.image_url, p.inventory_type, p.stock_quantity, p.is_in_stock,
        p.min_order_quantity, p.created_at, p.updated_at,
        c.id as category_id, c.name as category_name, c.description as category_description,
        s.company_name as supplier_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      WHERE p.id = $1 AND p.is_active = true
    `;

    const { query: filteredQuery, params: queryParams } = await filterResourcesByPermission(
      req.user.id,
      'products',
      baseQuery,
      [id]
    );

    const result = await pool.query(filteredQuery, queryParams);

    if (result.rows.length === 0) {
      throw new AppError('상품을 찾을 수 없습니다.', 404);
    }

    const row = result.rows[0];
    const product = {
      id: row.id,
      name: row.name,
      description: row.description,
      unit: row.unit,
      specification: row.specification,
      price: parseFloat(row.price),
      supplierId: row.supplier_id,
      supplier: row.supplier_name,
      imageUrl: row.image_url,
      inventoryType: row.inventory_type,
      stockQuantity: row.stock_quantity,
      isInStock: row.inventory_type === 'simple' ? row.is_in_stock : row.stock_quantity > 0,
      stockDisplay: row.inventory_type === 'simple' 
        ? (row.is_in_stock ? '재고 있음' : '품절')
        : `${row.stock_quantity}개`,
      minOrderQuantity: row.min_order_quantity,
      category: row.category_id ? {
        id: row.category_id,
        name: row.category_name,
        description: row.category_description
      } : null,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };

    sendSuccess(res, product, '상품 정보를 조회했습니다.');
  }
);

// 상품 생성 (업체 관리자/직원 전용)
export const createProduct = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    const {
      name,
      categoryId,
      description,
      unit,
      specification,
      price,
      inventoryType = 'simple',
      stockQuantity = 0,
      isInStock = true,
      minOrderQuantity = 1
    } = req.body;

    const pool = getPool();

    if (!req.user) {
      throw new AppError('인증이 필요합니다.', 401);
    }

    // 권한 검사: supplier나 staff만 상품 생성 가능
    if (!req.user.supplierId || !['supplier', 'staff'].includes(req.user.role)) {
      throw new AppError('상품 생성 권한이 없습니다.', 403);
    }

    // 카테고리 존재 확인
    if (categoryId) {
      const categoryResult = await pool.query(
        'SELECT id FROM categories WHERE id = $1 AND is_active = true',
        [categoryId]
      );
      
      if (categoryResult.rows.length === 0) {
        throw new AppError('유효하지 않은 카테고리입니다.', 400);
      }
    }

    // 상품 생성
    const createQuery = `
      INSERT INTO products (
        name, category_id, description, unit, specification, price, supplier_id,
        inventory_type, stock_quantity, is_in_stock, min_order_quantity
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING id, name, category_id, description, unit, specification, price, supplier_id,
                inventory_type, stock_quantity, is_in_stock, min_order_quantity,
                created_at, updated_at
    `;

    const result = await pool.query(createQuery, [
      name,
      categoryId || null,
      description || null,
      unit,
      specification || null,
      price,
      req.user.supplierId, // 사용자의 업체 ID 사용
      inventoryType,
      stockQuantity,
      isInStock,
      minOrderQuantity
    ]);

    const newProduct = result.rows[0];

    sendCreated(res, {
      id: newProduct.id,
      name: newProduct.name,
      categoryId: newProduct.category_id,
      description: newProduct.description,
      unit: newProduct.unit,
      specification: newProduct.specification,
      price: parseFloat(newProduct.price),
      supplierId: newProduct.supplier_id,
      inventoryType: newProduct.inventory_type,
      stockQuantity: newProduct.stock_quantity,
      isInStock: newProduct.is_in_stock,
      minOrderQuantity: newProduct.min_order_quantity,
      createdAt: newProduct.created_at,
      updatedAt: newProduct.updated_at,
    }, '상품이 성공적으로 등록되었습니다.');
  }
);

// 상품 수정 (관리자 전용)
export const updateProduct = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    const { id } = req.params;
    const {
      name,
      categoryId,
      description,
      unit,
      specification,
      price,
      supplier,
      inventoryType,
      stockQuantity,
      isInStock,
      minOrderQuantity
    } = req.body;

    const pool = getPool();

    // 상품 존재 확인
    const existingProduct = await pool.query(
      'SELECT id FROM products WHERE id = $1 AND is_active = true',
      [id]
    );

    if (existingProduct.rows.length === 0) {
      throw new AppError('상품을 찾을 수 없습니다.', 404);
    }

    // 카테고리 존재 확인
    if (categoryId) {
      const categoryResult = await pool.query(
        'SELECT id FROM categories WHERE id = $1 AND is_active = true',
        [categoryId]
      );
      
      if (categoryResult.rows.length === 0) {
        throw new AppError('유효하지 않은 카테고리입니다.', 400);
      }
    }

    // 상품 업데이트
    const updateQuery = `
      UPDATE products 
      SET name = $1, category_id = $2, description = $3, unit = $4, 
          specification = $5, price = $6, supplier = $7, inventory_type = $8,
          stock_quantity = $9, is_in_stock = $10, min_order_quantity = $11,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $12
      RETURNING id, name, category_id, description, unit, specification, price,
                supplier, inventory_type, stock_quantity, is_in_stock, min_order_quantity,
                created_at, updated_at
    `;

    const result = await pool.query(updateQuery, [
      name,
      categoryId || null,
      description || null,
      unit,
      specification || null,
      price,
      supplier || null,
      inventoryType,
      stockQuantity,
      isInStock,
      minOrderQuantity,
      id
    ]);

    const updatedProduct = result.rows[0];

    sendUpdated(res, {
      id: updatedProduct.id,
      name: updatedProduct.name,
      categoryId: updatedProduct.category_id,
      description: updatedProduct.description,
      unit: updatedProduct.unit,
      specification: updatedProduct.specification,
      price: parseFloat(updatedProduct.price),
      supplier: updatedProduct.supplier,
      inventoryType: updatedProduct.inventory_type,
      stockQuantity: updatedProduct.stock_quantity,
      isInStock: updatedProduct.is_in_stock,
      minOrderQuantity: updatedProduct.min_order_quantity,
      createdAt: updatedProduct.created_at,
      updatedAt: updatedProduct.updated_at,
    }, '상품이 성공적으로 수정되었습니다.');
  }
);

// 상품 삭제 (관리자 전용) - 소프트 삭제
export const deleteProduct = asyncHandler(
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    const { id } = req.params;
    const pool = getPool();

    // 상품 존재 확인
    const existingProduct = await pool.query(
      'SELECT id FROM products WHERE id = $1 AND is_active = true',
      [id]
    );

    if (existingProduct.rows.length === 0) {
      throw new AppError('상품을 찾을 수 없습니다.', 404);
    }

    // 소프트 삭제 (is_active를 false로 변경)
    await pool.query(
      'UPDATE products SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
      [id]
    );

    sendDeleted(res, '상품이 성공적으로 삭제되었습니다.');
  }
);
