import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '../../store';
import { 
  fetchProducts, 
  fetchCategories, 
  setFilters, 
  clearError, 
  resetProducts 
} from '../../store/slices/productSlice';

const ProductManagement: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { 
    products, 
    categories, 
    loading, 
    error, 
    filters, 
    pagination 
  } = useSelector((state: RootState) => state.products);

  const [searchTerm, setSearchTerm] = useState(filters.search || '');
  const [selectedCategory, setSelectedCategory] = useState(filters.categoryId || '');

  useEffect(() => {
    dispatch(fetchCategories());
    dispatch(fetchProducts(filters));
  }, [dispatch]);

  // 필터 변경 시 상품 조회
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      const newFilters = {
        page: 1,
        limit: filters.limit,
        search: searchTerm.trim() || undefined,
        categoryId: selectedCategory || undefined,
        sortBy: 'created_at',
        sortOrder: 'desc' as const,
      };
      
      dispatch(setFilters(newFilters));
      dispatch(fetchProducts(newFilters));
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchTerm, selectedCategory, dispatch]);

  // 페이지 변경
  const handlePageChange = (page: number) => {
    const newFilters = { ...filters, page };
    dispatch(setFilters(newFilters));
    dispatch(fetchProducts(newFilters));
  };

  const getStockStatus = (product: any) => {
    if (product.inventoryType === 'simple') {
      return product.isInStock ? '재고 있음' : '품절';
    } else {
      return `${product.stockQuantity}개`;
    }
  };

  const getStockColor = (product: any) => {
    if (product.inventoryType === 'simple') {
      return product.isInStock ? 'text-success-600' : 'text-error-600';
    } else {
      return product.stockQuantity > 0 ? 'text-success-600' : 'text-error-600';
    }
  };

  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">상품 관리</h1>
            <p className="text-gray-600 mt-1">등록된 상품을 관리하고 새로운 상품을 추가하세요</p>
          </div>
          
          <button className="btn-primary">
            + 새 상품 추가
          </button>
        </div>
      </div>

      {/* 필터 및 검색 */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* 검색 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              상품 검색
            </label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="상품명 또는 설명 검색"
              className="input"
            />
          </div>

          {/* 카테고리 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              카테고리
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="input"
            >
              <option value="">전체 카테고리</option>
              {categories.map((category) => (
                <React.Fragment key={category.id}>
                  <option value={category.id}>{category.name}</option>
                  {category.children && category.children.length > 0 && 
                    category.children.map((child) => (
                      <option key={child.id} value={child.id}>
                        ㄴ {child.name}
                      </option>
                    ))
                  }
                </React.Fragment>
              ))}
            </select>
          </div>

          {/* 초기화 버튼 */}
          <div className="flex items-end">
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedCategory('');
                dispatch(resetProducts());
                dispatch(fetchProducts({ page: 1, limit: 20 }));
              }}
              className="btn-outline w-full"
            >
              필터 초기화
            </button>
          </div>
        </div>
      </div>

      {/* 에러 메시지 */}
      {error && (
        <div className="bg-error-50 border border-error-200 rounded-md p-4">
          <p className="text-sm text-error-800">{error}</p>
        </div>
      )}

      {/* 상품 목록 */}
      <div className="bg-white rounded-lg shadow">
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">상품을 불러오는 중...</p>
          </div>
        ) : products.length > 0 ? (
          <>
            <div className="px-6 py-4 border-b border-gray-200">
              <p className="text-sm text-gray-600">
                총 {pagination.total}개 상품 중 {products.length}개 표시
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      상품 정보
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      카테고리
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      가격
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      재고 상태
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      등록일
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                      작업
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {products.map((product) => (
                    <tr key={product.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-12 w-12">
                            {product.imageUrl ? (
                              <img
                                className="h-12 w-12 rounded-lg object-cover"
                                src={product.imageUrl}
                                alt={product.name}
                              />
                            ) : (
                              <div className="h-12 w-12 rounded-lg bg-gray-200 flex items-center justify-center">
                                <svg className="h-6 w-6 text-gray-400" fill="none" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                              </div>
                            )}
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">
                              {product.name}
                            </div>
                            <div className="text-sm text-gray-500">
                              {product.specification} / {product.unit}
                            </div>
                            {product.supplier && (
                              <div className="text-xs text-gray-400">
                                공급사: {product.supplier}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">
                          {product.category?.name || '-'}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-gray-900">
                          {product.price.toLocaleString()}원
                        </div>
                        <div className="text-xs text-gray-500">
                          최소 {product.minOrderQuantity}개
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className={`text-sm font-medium ${getStockColor(product)}`}>
                          {getStockStatus(product)}
                        </div>
                        <div className="text-xs text-gray-500">
                          {product.inventoryType === 'simple' ? '간단 관리' : '상세 관리'}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {new Date(product.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-right text-sm font-medium">
                        <div className="flex justify-end space-x-2">
                          <button className="text-indigo-600 hover:text-indigo-900">
                            수정
                          </button>
                          <button className="text-error-600 hover:text-error-900">
                            삭제
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* 페이지네이션 */}
            {pagination.totalPages > 1 && (
              <div className="px-6 py-4 border-t border-gray-200">
                <div className="flex justify-center">
                  <nav className="inline-flex rounded-md shadow-sm -space-x-px">
                    <button
                      onClick={() => handlePageChange(pagination.page - 1)}
                      disabled={pagination.page <= 1}
                      className="px-2 py-2 rounded-l-md border bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:bg-gray-100"
                    >
                      이전
                    </button>

                    {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                      const pageNum = Math.max(1, pagination.page - 2) + i;
                      if (pageNum > pagination.totalPages) return null;
                      
                      return (
                        <button
                          key={pageNum}
                          onClick={() => handlePageChange(pageNum)}
                          className={`px-4 py-2 border text-sm font-medium ${
                            pageNum === pagination.page
                              ? 'bg-primary-50 border-primary-500 text-primary-600'
                              : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}

                    <button
                      onClick={() => handlePageChange(pagination.page + 1)}
                      disabled={pagination.page >= pagination.totalPages}
                      className="px-2 py-2 rounded-r-md border bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:bg-gray-100"
                    >
                      다음
                    </button>
                  </nav>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12">
            <svg className="w-24 h-24 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
            <h3 className="text-lg font-medium text-gray-900 mb-2">등록된 상품이 없습니다</h3>
            <p className="text-gray-600 mb-6">새로운 상품을 추가해보세요.</p>
            <button className="btn-primary">
              첫 상품 추가하기
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductManagement;
