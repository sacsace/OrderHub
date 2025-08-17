import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '../../store';
import { fetchProduct, clearCurrentProduct } from '../../store/slices/productSlice';
import { addToCart } from '../../store/slices/cartSlice';

const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  
  const { currentProduct: product, loading, error } = useSelector((state: RootState) => state.products);
  const { user } = useSelector((state: RootState) => state.auth);
  
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);

  useEffect(() => {
    if (id) {
      dispatch(fetchProduct(id));
    }
    
    return () => {
      dispatch(clearCurrentProduct());
    };
  }, [dispatch, id]);

  const handleAddToCart = async () => {
    if (!product || !id) return;
    
    setAddingToCart(true);
    try {
      await dispatch(addToCart({ productId: id, quantity })).unwrap();
      // 성공 메시지 표시 또는 장바구니로 이동
      navigate('/cart');
    } catch (error) {
      console.error('장바구니 추가 실패:', error);
    } finally {
      setAddingToCart(false);
    }
  };

  const handleQuantityChange = (newQuantity: number) => {
    if (product && newQuantity >= product.minOrderQuantity) {
      setQuantity(newQuantity);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">상품 정보를 불러오는 중...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="bg-error-50 border border-error-200 rounded-lg p-6 max-w-md mx-auto">
            <svg className="w-12 h-12 text-error-600 mx-auto mb-4" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
            <h3 className="text-lg font-medium text-error-900 mb-2">{error}</h3>
            <div className="space-x-2">
              <button
                onClick={() => navigate('/catalog')}
                className="btn-primary"
              >
                상품 목록으로
              </button>
              <button
                onClick={() => window.location.reload()}
                className="btn-outline"
              >
                다시 시도
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h3 className="text-lg font-medium text-gray-900 mb-2">상품을 찾을 수 없습니다</h3>
          <button
            onClick={() => navigate('/catalog')}
            className="btn-primary"
          >
            상품 목록으로 돌아가기
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* 브레드크럼 */}
      <nav className="flex" aria-label="Breadcrumb">
        <ol className="inline-flex items-center space-x-1 md:space-x-3">
          <li className="inline-flex items-center">
            <Link to="/" className="text-gray-700 hover:text-primary-600">
              홈
            </Link>
          </li>
          <li>
            <div className="flex items-center">
              <svg className="w-6 h-6 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
              </svg>
              <Link to="/catalog" className="ml-1 text-gray-700 hover:text-primary-600 md:ml-2">
                상품 카탈로그
              </Link>
            </div>
          </li>
          {product.category && (
            <li>
              <div className="flex items-center">
                <svg className="w-6 h-6 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                </svg>
                <span className="ml-1 text-gray-500 md:ml-2">{product.category.name}</span>
              </div>
            </li>
          )}
          <li aria-current="page">
            <div className="flex items-center">
              <svg className="w-6 h-6 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
              </svg>
              <span className="ml-1 text-gray-500 md:ml-2 font-medium">{product.name}</span>
            </div>
          </li>
        </ol>
      </nav>

      <div className="bg-white rounded-lg shadow">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 p-6">
          {/* 상품 이미지 */}
          <div className="space-y-4">
            <div className="aspect-w-1 aspect-h-1 bg-gray-200 rounded-lg overflow-hidden">
              {product.imageUrl ? (
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="w-full h-96 object-cover"
                />
              ) : (
                <div className="w-full h-96 flex items-center justify-center bg-gray-100">
                  <svg className="w-24 h-24 text-gray-400" fill="none" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
              )}
            </div>
          </div>

          {/* 상품 정보 */}
          <div className="space-y-6">
            {/* 카테고리 */}
            {product.category && (
              <div className="text-sm text-primary-600 font-medium">
                {product.category.name}
              </div>
            )}

            {/* 상품명 */}
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{product.name}</h1>
              {product.supplier && (
                <p className="mt-2 text-gray-600">공급사: {product.supplier}</p>
              )}
            </div>

            {/* 가격 */}
            <div className="border-t border-b border-gray-200 py-4">
              <div className="flex items-center justify-between">
                <span className="text-3xl font-bold text-gray-900">
                  {product.price.toLocaleString()}원
                </span>
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                  product.isInStock 
                    ? 'bg-success-100 text-success-800'
                    : 'bg-error-100 text-error-800'
                }`}>
                  {product.stockDisplay || (product.isInStock ? '재고 있음' : '품절')}
                </span>
              </div>
            </div>

            {/* 상품 정보 */}
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <dt className="text-sm font-medium text-gray-500">단위</dt>
                  <dd className="mt-1 text-sm text-gray-900">{product.unit}</dd>
                </div>
                {product.specification && (
                  <div>
                    <dt className="text-sm font-medium text-gray-500">규격</dt>
                    <dd className="mt-1 text-sm text-gray-900">{product.specification}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-sm font-medium text-gray-500">최소 주문 수량</dt>
                  <dd className="mt-1 text-sm text-gray-900">{product.minOrderQuantity}개</dd>
                </div>
                {product.inventoryType === 'detailed' && (
                  <div>
                    <dt className="text-sm font-medium text-gray-500">재고 수량</dt>
                    <dd className="mt-1 text-sm text-gray-900">{product.stockQuantity}개</dd>
                  </div>
                )}
              </div>
            </div>

            {/* 상품 설명 */}
            {product.description && (
              <div>
                <h3 className="text-sm font-medium text-gray-900 mb-2">상품 설명</h3>
                <p className="text-sm text-gray-600">{product.description}</p>
              </div>
            )}

            {/* 주문 섹션 (고객만) */}
            {user?.role === 'customer' && (
              <div className="space-y-4 pt-4 border-t border-gray-200">
                {product.isInStock ? (
                  <>
                    {/* 수량 선택 */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        주문 수량
                      </label>
                      <div className="flex items-center space-x-3">
                        <button
                          onClick={() => handleQuantityChange(quantity - 1)}
                          disabled={quantity <= product.minOrderQuantity}
                          className="p-2 border border-gray-300 rounded-md hover:bg-gray-50 disabled:bg-gray-100 disabled:cursor-not-allowed"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                          </svg>
                        </button>
                        <input
                          type="number"
                          value={quantity}
                          onChange={(e) => handleQuantityChange(parseInt(e.target.value) || product.minOrderQuantity)}
                          min={product.minOrderQuantity}
                          max={product.inventoryType === 'detailed' ? product.stockQuantity : undefined}
                          className="w-20 text-center border border-gray-300 rounded-md py-2"
                        />
                        <button
                          onClick={() => handleQuantityChange(quantity + 1)}
                          disabled={product.inventoryType === 'detailed' && quantity >= product.stockQuantity}
                          className="p-2 border border-gray-300 rounded-md hover:bg-gray-50 disabled:bg-gray-100 disabled:cursor-not-allowed"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                          </svg>
                        </button>
                      </div>
                      <p className="mt-1 text-xs text-gray-500">
                        최소 주문 수량: {product.minOrderQuantity}개
                      </p>
                    </div>

                    {/* 총 가격 */}
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="flex justify-between items-center">
                        <span className="text-lg font-medium text-gray-900">총 금액</span>
                        <span className="text-2xl font-bold text-primary-600">
                          {(product.price * quantity).toLocaleString()}원
                        </span>
                      </div>
                    </div>

                    {/* 액션 버튼 */}
                    <div className="flex space-x-4">
                      <button
                        onClick={handleAddToCart}
                        disabled={addingToCart}
                        className="flex-1 btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {addingToCart ? (
                          <div className="flex items-center justify-center">
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                            추가 중...
                          </div>
                        ) : (
                          '장바구니에 추가'
                        )}
                      </button>
                      <Link
                        to="/cart"
                        className="flex-1 btn-outline text-center"
                      >
                        장바구니 보기
                      </Link>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-6 bg-gray-50 rounded-lg">
                    <p className="text-gray-600 mb-4">현재 품절된 상품입니다.</p>
                    <Link
                      to="/catalog"
                      className="btn-outline"
                    >
                      다른 상품 보기
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* 직원/관리자 정보 */}
            {(user?.role === 'staff' || user?.role === 'admin') && (
              <div className="pt-4 border-t border-gray-200">
                <h3 className="text-sm font-medium text-gray-900 mb-2">관리 정보</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">상품 ID:</span>
                    <span className="ml-2 text-gray-900">{product.id}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">등록일:</span>
                    <span className="ml-2 text-gray-900">
                      {new Date(product.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500">재고 관리:</span>
                    <span className="ml-2 text-gray-900">
                      {product.inventoryType === 'simple' ? '간단' : '상세'}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500">수정일:</span>
                    <span className="ml-2 text-gray-900">
                      {new Date(product.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetailPage;
