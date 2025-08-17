import React from 'react';

const Footer: React.FC = () => {
  return (
    <footer className="bg-white border-t border-gray-200 mt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* 회사 정보 */}
          <div className="md:col-span-2">
            <div className="flex items-center space-x-2 mb-4">
              <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">OH</span>
              </div>
              <span className="text-xl font-bold text-gray-900">OrderHub</span>
            </div>
            <p className="text-gray-600 text-sm mb-4">
              온라인 식자재 발주 시스템으로 효율적인 식자재 유통 관리를 지원합니다.
            </p>
            <div className="text-sm text-gray-500">
              <p>© 2024 OrderHub. All rights reserved.</p>
            </div>
          </div>

          {/* 고객 지원 */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-4">
              고객 지원
            </h3>
            <ul className="space-y-2 text-sm text-gray-600">
              <li>
                <a href="/help" className="hover:text-primary-600 transition-colors">
                  도움말 센터
                </a>
              </li>
              <li>
                <a href="/contact" className="hover:text-primary-600 transition-colors">
                  문의하기
                </a>
              </li>
              <li>
                <a href="/faq" className="hover:text-primary-600 transition-colors">
                  자주 묻는 질문
                </a>
              </li>
              <li>
                <span className="text-gray-500">고객센터: 1588-1234</span>
              </li>
            </ul>
          </div>

          {/* 서비스 정보 */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-4">
              서비스
            </h3>
            <ul className="space-y-2 text-sm text-gray-600">
              <li>
                <a href="/terms" className="hover:text-primary-600 transition-colors">
                  이용약관
                </a>
              </li>
              <li>
                <a href="/privacy" className="hover:text-primary-600 transition-colors">
                  개인정보처리방침
                </a>
              </li>
              <li>
                <a href="/business" className="hover:text-primary-600 transition-colors">
                  사업자 정보
                </a>
              </li>
              <li>
                <span className="text-gray-500">운영시간: 평일 9:00-18:00</span>
              </li>
            </ul>
          </div>
        </div>

        {/* 하단 구분선 및 추가 정보 */}
        <div className="border-t border-gray-200 mt-8 pt-8">
          <div className="flex flex-col sm:flex-row justify-between items-center">
            <div className="text-sm text-gray-500">
              OrderHub는 안전하고 신뢰할 수 있는 식자재 발주 서비스를 제공합니다.
            </div>
            <div className="flex space-x-4 mt-4 sm:mt-0">
              <span className="text-xs text-gray-400">Version 1.0.0</span>
              <span className="text-xs text-gray-400">|</span>
              <span className="text-xs text-gray-400">
                마지막 업데이트: {new Date().toLocaleDateString()}
              </span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
