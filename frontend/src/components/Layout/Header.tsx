import React, { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { RootState, AppDispatch } from '../../store';
import { logoutUser } from '../../store/slices/authSlice';

const Header: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { user } = useSelector((state: RootState) => state.auth);
  const { cart } = useSelector((state: RootState) => state.cart);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  const handleLogout = async () => {
    await dispatch(logoutUser());
    navigate('/login');
  };

  const cartItemCount = cart?.items?.length || 0;

  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* 로고 */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">OH</span>
              </div>
              <span className="text-xl font-bold text-gray-900">OrderHub</span>
            </Link>
          </div>

          {/* 네비게이션 */}
          <nav className="hidden md:flex items-center space-x-8">
            {user?.role === 'customer' && (
              <>
                <Link 
                  to="/catalog" 
                  className="text-gray-700 hover:text-primary-600 font-medium transition-colors"
                >
                  상품 카탈로그
                </Link>
                <Link 
                  to="/orders" 
                  className="text-gray-700 hover:text-primary-600 font-medium transition-colors"
                >
                  주문 내역
                </Link>
              </>
            )}
            
            {(user?.role === 'staff' || user?.role === 'admin') && (
              <>
                <Link 
                  to="/dashboard" 
                  className="text-gray-700 hover:text-primary-600 font-medium transition-colors"
                >
                  대시보드
                </Link>
                <Link 
                  to="/admin/orders" 
                  className="text-gray-700 hover:text-primary-600 font-medium transition-colors"
                >
                  주문 관리
                </Link>
              </>
            )}
          </nav>

          {/* 우측 액션들 */}
          <div className="flex items-center space-x-4">
            {/* 장바구니 (고객만) */}
            {user?.role === 'customer' && (
              <Link
                to="/cart"
                className="relative p-2 text-gray-700 hover:text-primary-600 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4m0 0L7 13m0 0l-1.5 1.5M7 13l1.5 1.5M13 13v6a2 2 0 01-2 2H9a2 2 0 01-2-2v-6m8 0V9a2 2 0 00-2-2H9a2 2 0 00-2 2v4.01" />
                </svg>
                {cartItemCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-primary-600 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                    {cartItemCount}
                  </span>
                )}
              </Link>
            )}

            {/* 사용자 메뉴 */}
            <div className="relative">
              <button
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                className="flex items-center space-x-3 text-sm rounded-full focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                  <span className="text-gray-700 font-medium">
                    {user?.name?.charAt(0) || 'U'}
                  </span>
                </div>
                <div className="hidden md:block text-left">
                  <div className="text-gray-900 font-medium">{user?.name}</div>
                  <div className="text-gray-500 text-xs">
                    {user?.role === 'customer' && '고객'}
                    {user?.role === 'staff' && '직원'}
                    {user?.role === 'admin' && '관리자'}
                  </div>
                </div>
                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* 드롭다운 메뉴 */}
              {isUserMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg border border-gray-200 z-50">
                  <div className="py-1">
                    <div className="px-4 py-2 text-sm text-gray-500 border-b border-gray-100">
                      {user?.email}
                      {user?.role === 'customer' && user?.customerName && (
                        <div className="text-xs text-gray-400 mt-1">{user.customerName}</div>
                      )}
                    </div>
                    
                    <Link
                      to="/profile"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      프로필 설정
                    </Link>
                    
                    {user?.role === 'admin' && (
                      <Link
                        to="/admin"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      >
                        관리자 페이지
                      </Link>
                    )}
                    
                    <div className="border-t border-gray-100">
                      <button
                        onClick={handleLogout}
                        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      >
                        로그아웃
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 모바일 메뉴 토글 버튼 */}
      <div className="md:hidden px-4 pb-3">
        <nav className="flex space-x-4">
          {user?.role === 'customer' && (
            <>
              <Link 
                to="/catalog" 
                className="text-gray-700 hover:text-primary-600 font-medium text-sm"
              >
                상품
              </Link>
              <Link 
                to="/orders" 
                className="text-gray-700 hover:text-primary-600 font-medium text-sm"
              >
                주문
              </Link>
            </>
          )}
          
          {(user?.role === 'staff' || user?.role === 'admin') && (
            <>
              <Link 
                to="/dashboard" 
                className="text-gray-700 hover:text-primary-600 font-medium text-sm"
              >
                대시보드
              </Link>
              <Link 
                to="/admin/orders" 
                className="text-gray-700 hover:text-primary-600 font-medium text-sm"
              >
                주문 관리
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Header;
