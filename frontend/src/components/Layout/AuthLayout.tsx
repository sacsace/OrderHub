import React from 'react';

interface AuthLayoutProps {
  children: React.ReactNode;
}

const AuthLayout: React.FC<AuthLayoutProps> = ({ children }) => {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        {/* 로고 */}
        <div className="flex justify-center">
          <div className="flex items-center space-x-2">
            <div className="w-12 h-12 bg-primary-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-lg">OH</span>
            </div>
            <span className="text-2xl font-bold text-gray-900">OrderHub</span>
          </div>
        </div>
        <h2 className="mt-6 text-center text-sm text-gray-600">
          온라인 식자재 발주 시스템
        </h2>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          {children}
        </div>
      </div>
      
      {/* 하단 정보 */}
      <div className="mt-8 text-center">
        <p className="text-xs text-gray-500">
          문제가 있으신가요? <a href="/contact" className="text-primary-600 hover:underline">고객센터</a>에 문의하세요.
        </p>
        <p className="mt-2 text-xs text-gray-400">
          © 2024 OrderHub. All rights reserved.
        </p>
      </div>
    </div>
  );
};

export default AuthLayout;
