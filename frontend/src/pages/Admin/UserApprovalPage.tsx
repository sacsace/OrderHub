import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '../../store';
import api from '../../services/api';

interface PendingUser {
  id: string;
  username: string;
  email: string;
  name: string;
  approvalStatus: string;
  createdAt: string;
  customer: {
    companyName: string;
    businessNumber?: string;
    contactPerson: string;
    phone?: string;
    address?: string;
  };
}

const UserApprovalPage: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { user } = useSelector((state: RootState) => state.auth);
  
  const [pendingUsers, setPendingUsers] = useState<PendingUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingUsers, setProcessingUsers] = useState<Set<string>>(new Set());

  // 승인 대기 사용자 목록 조회
  const fetchPendingUsers = async () => {
    try {
      setLoading(true);
      const response = await api.get('/auth/pending-users');
      setPendingUsers(response.data.data);
      setError(null);
    } catch (error: any) {
      setError(error.response?.data?.message || '승인 대기 사용자 조회 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPendingUsers();
  }, []);

  // 사용자 승인/거부 처리
  const handleUserAction = async (userId: string, action: 'approve' | 'reject') => {
    try {
      setProcessingUsers(prev => new Set(prev).add(userId));
      
      await api.put(`/auth/approve/${userId}`, { action });
      
      // 성공 시 목록에서 제거
      setPendingUsers(prev => prev.filter(user => user.id !== userId));
      
      // 성공 메시지 표시 (간단한 알림)
      const actionText = action === 'approve' ? '승인' : '거부';
      alert(`사용자가 ${actionText}되었습니다.`);
      
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || `사용자 ${action === 'approve' ? '승인' : '거부'} 중 오류가 발생했습니다.`;
      alert(errorMessage);
    } finally {
      setProcessingUsers(prev => {
        const newSet = new Set(prev);
        newSet.delete(userId);
        return newSet;
      });
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">사용자 승인 관리</h1>
        <p className="mt-2 text-sm text-gray-600">
          회원가입한 사용자들의 승인 요청을 관리합니다.
        </p>
      </div>

      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          </div>
        </div>
      )}

      {pendingUsers.length === 0 ? (
        <div className="text-center py-12">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">승인 대기 중인 사용자가 없습니다</h3>
          <p className="mt-1 text-sm text-gray-500">
            새로운 회원가입 요청이 있으면 여기에 표시됩니다.
          </p>
          <div className="mt-6">
            <button
              onClick={fetchPendingUsers}
              className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
            >
              새로고침
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <p className="text-sm text-gray-600">
              총 {pendingUsers.length}명의 사용자가 승인을 기다리고 있습니다.
            </p>
            <button
              onClick={fetchPendingUsers}
              className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
            >
              <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              새로고침
            </button>
          </div>

          <div className="grid gap-6">
            {pendingUsers.map((user) => (
              <div key={user.id} className="bg-white border border-gray-200 rounded-lg shadow-sm p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3">
                      <div className="flex-shrink-0">
                        <div className="h-10 w-10 bg-gray-300 rounded-full flex items-center justify-center">
                          <svg className="h-6 w-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                          </svg>
                        </div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center space-x-2">
                          <h3 className="text-lg font-medium text-gray-900">{user.name}</h3>
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                            승인 대기
                          </span>
                        </div>
                        <div className="mt-1 text-sm text-gray-500">
                          <span className="font-medium">사용자명:</span> {user.username} | 
                          <span className="font-medium ml-2">이메일:</span> {user.email}
                        </div>
                        <div className="mt-1 text-xs text-gray-400">
                          신청일: {formatDate(user.createdAt)}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 bg-gray-50 rounded-md p-4">
                      <h4 className="text-sm font-medium text-gray-900 mb-3">회사 정보</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                        <div>
                          <span className="font-medium text-gray-700">회사명:</span>
                          <span className="ml-2 text-gray-900">{user.customer.companyName}</span>
                        </div>
                        <div>
                          <span className="font-medium text-gray-700">담당자:</span>
                          <span className="ml-2 text-gray-900">{user.customer.contactPerson}</span>
                        </div>
                        {user.customer.businessNumber && (
                          <div>
                            <span className="font-medium text-gray-700">사업자번호:</span>
                            <span className="ml-2 text-gray-900">{user.customer.businessNumber}</span>
                          </div>
                        )}
                        {user.customer.phone && (
                          <div>
                            <span className="font-medium text-gray-700">연락처:</span>
                            <span className="ml-2 text-gray-900">{user.customer.phone}</span>
                          </div>
                        )}
                        {user.customer.address && (
                          <div className="md:col-span-2">
                            <span className="font-medium text-gray-700">주소:</span>
                            <span className="ml-2 text-gray-900">{user.customer.address}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col space-y-2 ml-6">
                    <button
                      onClick={() => handleUserAction(user.id, 'approve')}
                      disabled={processingUsers.has(user.id)}
                      className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {processingUsers.has(user.id) ? (
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                      ) : (
                        <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                      승인
                    </button>
                    <button
                      onClick={() => handleUserAction(user.id, 'reject')}
                      disabled={processingUsers.has(user.id)}
                      className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {processingUsers.has(user.id) ? (
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                      ) : (
                        <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      )}
                      거부
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default UserApprovalPage;

