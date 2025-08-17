import React from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';
import Header from './Header';
import Sidebar from './Sidebar';
import Footer from './Footer';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user } = useSelector((state: RootState) => state.auth);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 헤더 */}
      <Header />

      <div className="flex">
        {/* 사이드바 (내부 직원/관리자만) */}
        {user && (user.role === 'staff' || user.role === 'admin') && (
          <Sidebar />
        )}

        {/* 메인 콘텐츠 */}
        <main className="flex-1">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {children}
          </div>
        </main>
      </div>

      {/* 푸터 */}
      <Footer />
    </div>
  );
};

export default Layout;
