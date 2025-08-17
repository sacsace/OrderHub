import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { AppDispatch, RootState } from '../../store';
import { 
  fetchCart, 
  updateCartItem, 
  removeFromCart, 
  clearCart, 
  updateItemQuantityLocally,
  clearError 
} from '../../store/slices/cartSlice';

const CartPage: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { cart, loading, error } = useSelector((state: RootState) => state.cart);
  const { user } = useSelector((state: RootState) => state.auth);
  
  const [updatingItems, setUpdatingItems] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (user?.role === 'customer') {
      dispatch(fetchCart());
    }
  }, [dispatch, user]);

  // 수량 변경 (낙관적 업데이트 + 서버 동기화)
  const handleQuantityChange = async (itemId: string, newQuantity: number) => {
    if (newQuantity < 1) return;

    // 낙관적 업데이트
    dispatch(updateItemQuantityLocally({ itemId, quantity: newQuantity }));
    
    // 서버 동기화
    setUpdatingItems(prev => new Set(prev).add(itemId));
    try {
      await dispatch(updateCartItem({ itemId, quantity: newQuantity })).unwrap();
    } catch (error) {
      // 실패 시 다시 장바구니 조회하여 상태 복구
      dispatch(fetchCart());
    } finally {
      setUpdatingItems(prev => {
        const newSet = new Set(prev);
        newSet.delete(itemId);
        return newSet;
      });
    }
  };

  // 아이템 삭제
  const handleRemoveItem = async (itemId: string) => {
    if (window.confirm('이 상품을 장바구니에서 삭제하시겠습니까?')) {
      try {
        await dispatch(removeFromCart(itemId)).unwrap();
        // 성공 시 장바구니 재조회
        dispatch(fetchCart());
      } catch (error) {
        console.error('아이템 삭제 실패:', error);
      }
    }
  };

  // 장바구니 비우기
  const handleClearCart = async () => {
    if (window.confirm('장바구니를 모두 비우시겠습니까?')) {
      try {
        await dispatch(clearCart()).unwrap();
        dispatch(fetchCart());
      } catch (error) {
        console.error('장바구니 비우기 실패:', error);
      }
    }
  };

  // 주문하기
  const handleCheckout = () => {
    navigate('/order');
  };

  // 쇼핑 계속하기
  const handleContinueShopping = () => {
    navigate('/catalog');
  };

  if (user?.role !== 'customer') {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-medium text-gray-900 mb-2">접근 권한 없음</h3>
        <p className="text-gray-600">고객만 장바구니를 이용할 수 있습니다.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">장바구니를 불러오는 중...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* 헤더 */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">장바구니</h1>
            <p className="text-gray-600 mt-1">
              {cart?.items.length ? `${cart.items.length}개 상품` : '장바구니가 비어있습니다'}
            </p>
          </div>
          
          {cart?.items.length ? (
            <button
              onClick={handleClearCart}
              className="text-error-600 hover:text-error-700 text-sm font-medium"
            >
              전체 삭제
            </button>
          ) : null}
        </div>
      </div>

      {/* 에러 메시지 */}
      {error && (
        <div className="bg-error-50 border border-error-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-error-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-error-800">{error}</p>
            </div>
            <div className="ml-auto pl-3">
              <button
                onClick={() => dispatch(clearError())}
                className="inline-flex rounded-md p-1.5 text-error-500 hover:bg-error-100"
              >
                <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 장바구니 아이템 목록 */}
        <div className="lg:col-span-2">
          {cart?.items.length ? (
            <div className="bg-white rounded-lg shadow">
              <div className="p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">상품 목록</h2>
                
                <div className="space-y-4">
                  {cart.items.map((item) => (
                    <div key={item.id} className="flex items-center space-x-4 p-4 border border-gray-200 rounded-lg">
                      {/* 상품 이미지 */}
                      <div className="flex-shrink-0">
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.productName}
                            className="w-16 h-16 object-cover rounded-md"
                          />
                        ) : (
                          <div className="w-16 h-16 bg-gray-100 rounded-md flex items-center justify-center">
                            <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                          </div>
                        )}
                      </div>

                      {/* 상품 정보 */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between">
                          <div>
                            <h3 className="font-medium text-gray-900">
                              <Link 
                                to={`/product/${item.productId}`}
                                className="hover:text-primary-600 transition-colors"
                              >
                                {item.productName}
                              </Link>
                            </h3>
                            <p className="text-sm text-gray-600 mt-1">
                              {item.specification} / {item.unit}
                            </p>
                            <p className="text-lg font-semibold text-gray-900 mt-2">
                              {item.unitPrice.toLocaleString()}원
                            </p>
                          </div>

                          {/* 재고 상태 */}
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            item.isInStock 
                              ? 'bg-success-100 text-success-800'
                              : 'bg-error-100 text-error-800'
                          }`}>
                            {item.inventoryType === 'simple' 
                              ? (item.isInStock ? '재고 있음' : '품절')
                              : `${item.stockQuantity}개`}
                          </span>
                        </div>

                        {/* 수량 조절 및 총 가격 */}
                        <div className="flex items-center justify-between mt-4">
                          <div className="flex items-center space-x-3">
                            <span className="text-sm text-gray-600">수량:</span>
                            <div className="flex items-center space-x-2">
                              <button
                                onClick={() => handleQuantityChange(item.id, item.quantity - 1)}
                                disabled={item.quantity <= 1 || updatingItems.has(item.id)}
                                className="p-1 border border-gray-300 rounded hover:bg-gray-50 disabled:bg-gray-100 disabled:cursor-not-allowed"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                                </svg>
                              </button>
                              <span className="w-12 text-center font-medium">
                                {updatingItems.has(item.id) ? (
                                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-600 mx-auto"></div>
                                ) : (
                                  item.quantity
                                )}
                              </span>
                              <button
                                onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                                disabled={
                                  !item.isInStock || 
                                  updatingItems.has(item.id) ||
                                  (item.inventoryType === 'detailed' && item.quantity >= item.stockQuantity)
                                }
                                className="p-1 border border-gray-300 rounded hover:bg-gray-50 disabled:bg-gray-100 disabled:cursor-not-allowed"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                </svg>
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center space-x-4">
                            <span className="text-lg font-bold text-gray-900">
                              {item.totalPrice.toLocaleString()}원
                            </span>
                            <button
                              onClick={() => handleRemoveItem(item.id)}
                              className="text-error-600 hover:text-error-700 p-1"
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow">
              <div className="text-center py-12">
                <svg className="w-24 h-24 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4m0 0L7 13m0 0l-1.5 1.5M7 13l1.5 1.5M13 13v6a2 2 0 01-2 2H9a2 2 0 01-2-2v-6m8 0V9a2 2 0 00-2-2H9a2 2 0 00-2 2v4.01" />
                </svg>
                <h3 className="text-lg font-medium text-gray-900 mb-2">장바구니가 비어있습니다</h3>
                <p className="text-gray-600 mb-6">원하는 상품을 담아보세요!</p>
                <button
                  onClick={handleContinueShopping}
                  className="btn-primary"
                >
                  쇼핑 계속하기
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 주문 요약 */}
        {cart?.items.length ? (
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow p-6 sticky top-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">주문 요약</h2>
              
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">상품 수량</span>
                  <span className="font-medium">{cart.items.length}개 상품</span>
                </div>
                
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">총 수량</span>
                  <span className="font-medium">
                    {cart.items.reduce((sum, item) => sum + item.quantity, 0)}개
                  </span>
                </div>

                <div className="border-t border-gray-200 pt-3">
                  <div className="flex justify-between">
                    <span className="text-lg font-semibold text-gray-900">총 결제 금액</span>
                    <span className="text-xl font-bold text-primary-600">
                      {cart.totalAmount.toLocaleString()}원
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-6 space-y-3">
                <button
                  onClick={handleCheckout}
                  className="w-full btn-primary"
                >
                  주문하기
                </button>
                <button
                  onClick={handleContinueShopping}
                  className="w-full btn-outline"
                >
                  쇼핑 계속하기
                </button>
              </div>

              {/* 주의사항 */}
              <div className="mt-6 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-yellow-800">
                      주문 전에 재고 상황을 다시 한번 확인해주세요.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default CartPage;
