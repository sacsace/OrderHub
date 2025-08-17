import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { AppDispatch, RootState } from '../../store';
import { fetchOrders, setFilters, clearError } from '../../store/slices/orderSlice';
import { OrderFilters } from '../../types';

const OrderHistoryPage: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { 
    orders, 
    loading, 
    error, 
    filters, 
    pagination 
  } = useSelector((state: RootState) => state.orders);
  const { user } = useSelector((state: RootState) => state.auth);

  const [statusFilter, setStatusFilter] = useState(filters.status || '');
  const [dateRange, setDateRange] = useState({
    startDate: filters.startDate || '',
    endDate: filters.endDate || '',
  });

  useEffect(() => {
    dispatch(fetchOrders(filters));
  }, [dispatch]);

  // 필터 변경 시 주문 조회
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      const newFilters: OrderFilters = {
        page: 1,
        limit: filters.limit,
        status: statusFilter || undefined,
        startDate: dateRange.startDate || undefined,
        endDate: dateRange.endDate || undefined,
      };
      
      dispatch(setFilters(newFilters));
      dispatch(fetchOrders(newFilters));
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [statusFilter, dateRange, dispatch]);

  // 페이지 변경
  const handlePageChange = (page: number) => {
    const newFilters = { ...filters, page };
    dispatch(setFilters(newFilters));
    dispatch(fetchOrders(newFilters));
  };

  // 필터 초기화
  const handleResetFilters = () => {
    setStatusFilter('');
    setDateRange({ startDate: '', endDate: '' });
    
    const defaultFilters: OrderFilters = {
      page: 1,
      limit: 20,
      sortBy: 'created_at',
      sortOrder: 'desc',
    };
    dispatch(setFilters(defaultFilters));
    dispatch(fetchOrders(defaultFilters));
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'confirmed':
        return 'bg-blue-100 text-blue-800';
      case 'processing':
        return 'bg-indigo-100 text-indigo-800';
      case 'picking':
        return 'bg-purple-100 text-purple-800';
      case 'shipped':
        return 'bg-orange-100 text-orange-800';
      case 'delivered':
        return 'bg-success-100 text-success-800';
      case 'cancelled':
        return 'bg-error-100 text-error-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending':
        return '주문 접수';
      case 'confirmed':
        return '주문 확인';
      case 'processing':
        return '처리 중';
      case 'picking':
        return '상품 준비';
      case 'shipped':
        return '배송 중';
      case 'delivered':
        return '배송 완료';
      case 'cancelled':
        return '주문 취소';
      default:
        return status;
    }
  };

  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">주문 내역</h1>
            <p className="text-gray-600 mt-1">주문한 내역을 확인하고 배송 상태를 추적하세요</p>
          </div>
          
          {user?.role === 'customer' && (
            <Link to="/catalog" className="btn-primary">
              새 주문하기
            </Link>
          )}
        </div>
      </div>

      {/* 필터 */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">필터</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* 상태 필터 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              주문 상태
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input"
            >
              <option value="">전체 상태</option>
              <option value="pending">주문 접수</option>
              <option value="confirmed">주문 확인</option>
              <option value="processing">처리 중</option>
              <option value="picking">상품 준비</option>
              <option value="shipped">배송 중</option>
              <option value="delivered">배송 완료</option>
              <option value="cancelled">주문 취소</option>
            </select>
          </div>

          {/* 시작 날짜 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              시작 날짜
            </label>
            <input
              type="date"
              value={dateRange.startDate}
              onChange={(e) => setDateRange(prev => ({ ...prev, startDate: e.target.value }))}
              className="input"
            />
          </div>

          {/* 종료 날짜 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              종료 날짜
            </label>
            <input
              type="date"
              value={dateRange.endDate}
              onChange={(e) => setDateRange(prev => ({ ...prev, endDate: e.target.value }))}
              className="input"
            />
          </div>

          {/* 초기화 버튼 */}
          <div className="flex items-end">
            <button
              onClick={handleResetFilters}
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

      {/* 주문 목록 */}
      <div className="bg-white rounded-lg shadow">
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">주문 내역을 불러오는 중...</p>
          </div>
        ) : orders.length > 0 ? (
          <>
            {/* 결과 요약 */}
            <div className="p-6 border-b border-gray-200">
              <p className="text-sm text-gray-600">
                총 {pagination.total}건의 주문 중 {orders.length}건 표시
              </p>
            </div>

            {/* 주문 목록 */}
            <div className="divide-y divide-gray-200">
              {orders.map((order) => (
                <div key={order.id} className="p-6 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-4 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">
                          주문번호: {order.orderNumber}
                        </h3>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                          {getStatusText(order.status)}
                        </span>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm text-gray-600">
                        <div>
                          <span className="font-medium">주문일:</span>
                          <span className="ml-1">{new Date(order.createdAt).toLocaleDateString()}</span>
                        </div>
                        <div>
                          <span className="font-medium">상품 수:</span>
                          <span className="ml-1">{order.itemCount}개 상품</span>
                        </div>
                        <div>
                          <span className="font-medium">결제 방식:</span>
                          <span className="ml-1">
                            {order.paymentMethod === 'credit' ? '후불결제' :
                             order.paymentMethod === 'prepaid' ? '선불결제' : '현금결제'}
                          </span>
                        </div>
                        <div>
                          <span className="font-medium">총 금액:</span>
                          <span className="ml-1 font-semibold text-gray-900">
                            {order.totalAmount.toLocaleString()}원
                          </span>
                        </div>
                      </div>

                      {/* 배송 정보 */}
                      {order.shippingAddress && (
                        <div className="mt-2 text-sm text-gray-600">
                          <span className="font-medium">배송지:</span>
                          <span className="ml-1">{order.shippingAddress}</span>
                        </div>
                      )}

                      {/* 운송장 번호 */}
                      {order.trackingNumber && (
                        <div className="mt-1 text-sm text-gray-600">
                          <span className="font-medium">운송장 번호:</span>
                          <span className="ml-1 font-mono">{order.trackingNumber}</span>
                        </div>
                      )}

                      {/* 요청사항 */}
                      {order.notes && (
                        <div className="mt-2 text-sm text-gray-600">
                          <span className="font-medium">요청사항:</span>
                          <span className="ml-1">{order.notes}</span>
                        </div>
                      )}
                    </div>

                    <div className="ml-4 flex flex-col space-y-2">
                      <Link
                        to={`/orders/${order.id}`}
                        className="btn-outline text-center"
                      >
                        상세보기
                      </Link>
                      
                      {order.status === 'delivered' && user?.role === 'customer' && (
                        <button className="btn-primary text-sm">
                          재주문
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* 페이지네이션 */}
            {pagination.totalPages > 1 && (
              <div className="px-6 py-4 border-t border-gray-200">
                <div className="flex justify-center">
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
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12">
            <svg className="w-24 h-24 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <h3 className="text-lg font-medium text-gray-900 mb-2">주문 내역이 없습니다</h3>
            <p className="text-gray-600 mb-6">아직 주문한 상품이 없습니다. 첫 주문을 시작해보세요!</p>
            <Link to="/catalog" className="btn-primary">
              상품 둘러보기
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default OrderHistoryPage;
