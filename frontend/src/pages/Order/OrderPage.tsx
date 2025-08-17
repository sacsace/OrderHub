import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { AppDispatch, RootState } from '../../store';
import { fetchCart } from '../../store/slices/cartSlice';
import { createOrder } from '../../store/slices/orderSlice';

const OrderPage: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { cart } = useSelector((state: RootState) => state.cart);
  const { loading, error } = useSelector((state: RootState) => state.orders);
  const { user } = useSelector((state: RootState) => state.auth);

  const [formData, setFormData] = useState({
    shippingAddress: '',
    requestedDeliveryDate: '',
    notes: '',
    paymentMethod: 'credit',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (user?.role === 'customer') {
      dispatch(fetchCart());
    }
  }, [dispatch, user]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!cart || cart.items.length === 0) {
      alert('장바구니가 비어있습니다.');
      return;
    }

    if (!formData.shippingAddress.trim()) {
      alert('배송주소를 입력해주세요.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await dispatch(createOrder(formData)).unwrap();
      
      // 주문 성공 시 주문 상세 페이지로 이동
      navigate(`/orders/${result.id}`, {
        state: { 
          message: '주문이 성공적으로 완료되었습니다!',
          orderNumber: result.orderNumber 
        }
      });
    } catch (error) {
      console.error('주문 생성 실패:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (user?.role !== 'customer') {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-medium text-gray-900 mb-2">접근 권한 없음</h3>
        <p className="text-gray-600">고객만 주문할 수 있습니다.</p>
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-lg shadow">
          <div className="text-center py-12">
            <svg className="w-24 h-24 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4m0 0L7 13m0 0l-1.5 1.5M7 13l1.5 1.5M13 13v6a2 2 0 01-2 2H9a2 2 0 01-2-2v-6m8 0V9a2 2 0 00-2-2H9a2 2 0 00-2 2v4.01" />
            </svg>
            <h3 className="text-lg font-medium text-gray-900 mb-2">장바구니가 비어있습니다</h3>
            <p className="text-gray-600 mb-6">주문하려면 먼저 상품을 장바구니에 담아주세요.</p>
            <div className="space-x-4">
              <Link to="/catalog" className="btn-primary">
                상품 둘러보기
              </Link>
              <Link to="/cart" className="btn-outline">
                장바구니 확인
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* 헤더 */}
      <div className="bg-white rounded-lg shadow p-6">
        <h1 className="text-2xl font-bold text-gray-900">주문하기</h1>
        <p className="text-gray-600 mt-1">주문 정보를 입력하고 주문을 완료하세요</p>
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
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 주문 정보 입력 */}
        <div className="lg:col-span-2 space-y-6">
          {/* 배송 정보 */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">배송 정보</h2>
            
            <div className="space-y-4">
              <div>
                <label htmlFor="shippingAddress" className="block text-sm font-medium text-gray-700 mb-2">
                  배송 주소 *
                </label>
                <textarea
                  id="shippingAddress"
                  name="shippingAddress"
                  value={formData.shippingAddress}
                  onChange={handleInputChange}
                  rows={3}
                  required
                  className="input"
                  placeholder="배송받을 주소를 상세히 입력해주세요"
                />
              </div>

              <div>
                <label htmlFor="requestedDeliveryDate" className="block text-sm font-medium text-gray-700 mb-2">
                  배송 희망일
                </label>
                <input
                  type="date"
                  id="requestedDeliveryDate"
                  name="requestedDeliveryDate"
                  value={formData.requestedDeliveryDate}
                  onChange={handleInputChange}
                  min={new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0]} // 내일부터
                  className="input"
                />
                <p className="text-xs text-gray-500 mt-1">
                  배송 희망일을 지정하지 않으면 가능한 빠른 날짜에 배송됩니다.
                </p>
              </div>
            </div>
          </div>

          {/* 결제 정보 */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">결제 정보</h2>
            
            <div>
              <label htmlFor="paymentMethod" className="block text-sm font-medium text-gray-700 mb-2">
                결제 방식
              </label>
              <select
                id="paymentMethod"
                name="paymentMethod"
                value={formData.paymentMethod}
                onChange={handleInputChange}
                className="input"
              >
                <option value="credit">후불결제 (신용거래)</option>
                <option value="prepaid">선불결제</option>
                <option value="cash">현금결제</option>
              </select>
            </div>
          </div>

          {/* 추가 요청사항 */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">추가 요청사항</h2>
            
            <div>
              <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-2">
                요청사항
              </label>
              <textarea
                id="notes"
                name="notes"
                value={formData.notes}
                onChange={handleInputChange}
                rows={4}
                className="input"
                placeholder="배송 시 특별한 요청사항이 있으시면 입력해주세요"
              />
            </div>
          </div>
        </div>

        {/* 주문 요약 */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow p-6 sticky top-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">주문 요약</h2>
            
            {/* 주문 상품 목록 */}
            <div className="space-y-3 mb-4">
              {cart.items.map((item) => (
                <div key={item.id} className="flex items-center space-x-3 text-sm">
                  <div className="flex-shrink-0">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.productName}
                        className="w-10 h-10 object-cover rounded"
                      />
                    ) : (
                      <div className="w-10 h-10 bg-gray-100 rounded flex items-center justify-center">
                        <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">{item.productName}</p>
                    <p className="text-gray-600">{item.quantity}개 × {item.unitPrice.toLocaleString()}원</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{item.totalPrice.toLocaleString()}원</p>
                  </div>
                </div>
              ))}
            </div>

            {/* 합계 */}
            <div className="border-t border-gray-200 pt-4 space-y-2">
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

              <div className="flex justify-between pt-2 border-t border-gray-200">
                <span className="text-lg font-semibold text-gray-900">총 결제 금액</span>
                <span className="text-xl font-bold text-primary-600">
                  {cart.totalAmount.toLocaleString()}원
                </span>
              </div>
            </div>

            {/* 주문 버튼 */}
            <div className="mt-6 space-y-3">
              <button
                type="submit"
                disabled={isSubmitting || loading}
                className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    주문 중...
                  </div>
                ) : (
                  `${cart.totalAmount.toLocaleString()}원 주문하기`
                )}
              </button>
              
              <Link
                to="/cart"
                className="w-full btn-outline text-center block"
              >
                장바구니로 돌아가기
              </Link>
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
                    주문 확정 후에는 변경이나 취소가 어려울 수 있습니다. 주문 내용을 다시 한번 확인해주세요.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default OrderPage;
