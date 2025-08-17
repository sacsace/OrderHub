import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { AppDispatch, RootState } from '../../store';
import { 
  fetchProducts, 
  fetchCategories, 
  setFilters, 
  clearError, 
  resetProducts 
} from '../../store/slices/productSlice';
import { addToCart } from '../../store/slices/cartSlice';
import { ProductFilters } from '../../types';

const CatalogPage: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { 
    products, 
    categories, 
    loading, 
    error, 
    filters, 
    pagination 
  } = useSelector((state: RootState) => state.products);
  
  const { user } = useSelector((state: RootState) => state.auth);
  
  // 로컬 상태
  const [searchTerm, setSearchTerm] = useState(filters.search || '');
  const [selectedCategory, setSelectedCategory] = useState(filters.categoryId || '');
  const [inStockOnly, setInStockOnly] = useState(filters.inStockOnly || false);
  const [sortBy, setSortBy] = useState(filters.sortBy || 'name');
  const [sortOrder, setSortOrder] = useState(filters.sortOrder || 'asc');

  // 초기 데이터 로드
  useEffect(() => {
    dispatch(fetchCategories());
    dispatch(fetchProducts(filters));
  }, [dispatch]);

  // 필터 변경 시 상품 조회
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      const newFilters: ProductFilters = {
        page: 1,
        limit: filters.limit,
        search: searchTerm.trim() || undefined,
        categoryId: selectedCategory || undefined,
        inStockOnly,
        sortBy,
        sortOrder,
      };
      
      dispatch(setFilters(newFilters));
      dispatch(fetchProducts(newFilters));
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchTerm, selectedCategory, inStockOnly, sortBy, sortOrder, dispatch]);

  // 페이지 변경
  const handlePageChange = (page: number) => {
    const newFilters = { ...filters, page };
    dispatch(setFilters(newFilters));
    dispatch(fetchProducts(newFilters));
  };

  // 필터 초기화
  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedCategory('');
    setInStockOnly(false);
    setSortBy('name');
    setSortOrder('asc');
    dispatch(resetProducts());
    
    const defaultFilters: ProductFilters = {
      page: 1,
      limit: 20,
      sortBy: 'name',
      sortOrder: 'asc',
    };
    dispatch(setFilters(defaultFilters));
    dispatch(fetchProducts(defaultFilters));
  };

  // 장바구니 추가
  const handleAddToCart = async (productId: string, quantity: number = 1) => {
    try {
      await dispatch(addToCart({ productId, quantity })).unwrap();
    } catch (error) {
      console.error('장바구니 추가 실패:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">상품 카탈로그</h1>
            <p className="text-gray-600 mt-1">원하는 식자재를 검색하고 주문하세요</p>
          </div>
          
          {/* 정렬 옵션 */}
          <select
            value={`${sortBy}-${sortOrder}`}
            onChange={(e) => {
              const [newSortBy, newSortOrder] = e.target.value.split('-');
              setSortBy(newSortBy);
              setSortOrder(newSortOrder);
            }}
            className="input w-auto"
          >
            <option value="name-asc">이름 순 (가-하)</option>
            <option value="name-desc">이름 순 (하-가)</option>
            <option value="price-asc">가격 낮은 순</option>
            <option value="price-desc">가격 높은 순</option>
            <option value="created_at-desc">최신 등록 순</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* 필터 사이드바 */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow p-6 sticky top-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">필터</h3>
              <button
                onClick={handleResetFilters}
                className="text-sm text-primary-600 hover:text-primary-700"
              >
                초기화
              </button>
            </div>

            <div className="space-y-6">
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

              {/* 재고 있는 상품만 */}
              <div>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => setInStockOnly(e.target.checked)}
                    className="rounded border-gray-300 text-primary-600"
                  />
                  <span className="ml-2 text-sm text-gray-700">재고 있는 상품만</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* 상품 목록 */}
        <div className="lg:col-span-3">
          {/* 에러 메시지 */}
          {error && (
            <div className="bg-error-50 border border-error-200 rounded-md p-4 mb-6">
              <p className="text-sm text-error-800">{error}</p>
            </div>
          )}

          {/* 로딩 상태 */}
          {loading && (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">상품을 불러오는 중...</p>
            </div>
          )}

          {/* 상품 목록 */}
          {!loading && products.length > 0 && (
            <>
              <div className="flex justify-between items-center mb-6">
                <p className="text-sm text-gray-600">
                  총 {pagination.total}개 상품 중 {products.length}개 표시
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {products.map((product) => (
                  <div key={product.id} className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow border">
                    {/* 상품 이미지 */}
                    <div className="h-48 bg-gray-100 rounded-t-lg flex items-center justify-center">
                      {product.imageUrl ? (
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="w-full h-full object-cover rounded-t-lg"
                        />
                      ) : (
                        <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      )}
                    </div>

                    <div className="p-4">
                      {/* 카테고리 */}
                      {product.category && (
                        <div className="text-xs text-primary-600 font-medium mb-1">
                          {product.category.name}
                        </div>
                      )}

                      {/* 상품명 */}
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">
                        <Link 
                          to={`/product/${product.id}`}
                          className="hover:text-primary-600 transition-colors"
                        >
                          {product.name}
                        </Link>
                      </h3>

                      {/* 규격 및 단위 */}
                      <p className="text-sm text-gray-600 mb-2">
                        {product.specification} / {product.unit}
                      </p>

                      {/* 가격 */}
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xl font-bold text-gray-900">
                          {product.price.toLocaleString()}원
                        </span>
                        
                        {/* 재고 상태 */}
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          product.isInStock 
                            ? 'bg-success-100 text-success-800'
                            : 'bg-error-100 text-error-800'
                        }`}>
                          {product.stockDisplay || (product.isInStock ? '재고 있음' : '품절')}
                        </span>
                      </div>

                      {/* 공급사 */}
                      {product.supplier && (
                        <p className="text-xs text-gray-500 mb-3">공급사: {product.supplier}</p>
                      )}

                      {/* 액션 버튼 */}
                      <div className="flex space-x-2">
                        <Link
                          to={`/product/${product.id}`}
                          className="flex-1 btn-outline text-center"
                        >
                          상세보기
                        </Link>
                        
                        {user?.role === 'customer' && product.isInStock && (
                          <button
                            onClick={() => handleAddToCart(product.id)}
                            className="flex-1 btn-primary"
                          >
                            장바구니
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* 페이지네이션 */}
              {pagination.totalPages > 1 && (
                <div className="mt-8 flex justify-center">
                  <nav className="inline-flex rounded-md shadow-sm -space-x-px">
                    <button
                      onClick={() => handlePageChange(pagination.page - 1)}
                      disabled={pagination.page <= 1}
                      className="px-2 py-2 rounded-l-md border bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:bg-gray-100 disabled:cursor-not-allowed"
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
                      className="px-2 py-2 rounded-r-md border bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:bg-gray-100 disabled:cursor-not-allowed"
                    >
                      다음
                    </button>
                  </nav>
                </div>
              )}
            </>
          )}

          {/* 상품 없음 */}
          {!loading && products.length === 0 && (
            <div className="text-center py-12">
              <svg className="w-24 h-24 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-2.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 009.586 13H7" />
              </svg>
              <h3 className="text-lg font-medium text-gray-900 mb-2">상품이 없습니다</h3>
              <p className="text-gray-600 mb-4">검색 조건을 변경하거나 필터를 초기화해보세요.</p>
              <button
                onClick={handleResetFilters}
                className="btn-primary"
              >
                필터 초기화
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CatalogPage;
