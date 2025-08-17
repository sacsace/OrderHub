import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { LoginForm, User, ApiResponse } from '../types';

// Axios 인스턴스 생성
const api: AxiosInstance = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:3001/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 요청 인터셉터 - 토큰 추가
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 응답 인터셉터 - 에러 처리
api.interceptors.response.use(
  (response: AxiosResponse) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      // 토큰 만료 또는 인증 실패
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// 인증 관련 API
export const authApi = {
  // 로그인
  login: (loginData: LoginForm): Promise<AxiosResponse<ApiResponse<{ user: User; token: string }>>> => {
    return api.post('/auth/login', loginData);
  },

  // 현재 사용자 정보 조회
  getCurrentUser: (): Promise<AxiosResponse<ApiResponse<User>>> => {
    return api.get('/auth/me');
  },

  // 로그아웃
  logout: (): Promise<AxiosResponse<ApiResponse<null>>> => {
    return api.post('/auth/logout');
  },

  // 비밀번호 변경
  changePassword: (passwords: { currentPassword: string; newPassword: string }): Promise<AxiosResponse<ApiResponse<null>>> => {
    return api.put('/auth/change-password', passwords);
  },
};

// 상품 관련 API
export const productApi = {
  // 상품 목록 조회
  getProducts: (params?: any): Promise<AxiosResponse<any>> => {
    return api.get('/products', { params });
  },

  // 상품 상세 조회
  getProduct: (id: string): Promise<AxiosResponse<any>> => {
    return api.get(`/products/${id}`);
  },
};

// 장바구니 관련 API
export const cartApi = {
  // 장바구니 조회
  getCart: (): Promise<AxiosResponse<any>> => {
    return api.get('/cart');
  },

  // 장바구니에 상품 추가
  addToCart: (data: { productId: string; quantity: number }): Promise<AxiosResponse<any>> => {
    return api.post('/cart/items', data);
  },

  // 장바구니 아이템 수량 변경
  updateCartItem: (itemId: string, quantity: number): Promise<AxiosResponse<any>> => {
    return api.put(`/cart/items/${itemId}`, { quantity });
  },

  // 장바구니 아이템 삭제
  removeFromCart: (itemId: string): Promise<AxiosResponse<any>> => {
    return api.delete(`/cart/items/${itemId}`);
  },

  // 장바구니 비우기
  clearCart: (): Promise<AxiosResponse<any>> => {
    return api.delete('/cart');
  },
};

// 주문 관련 API
export const orderApi = {
  // 주문 목록 조회
  getOrders: (params?: any): Promise<AxiosResponse<any>> => {
    return api.get('/orders', { params });
  },

  // 주문 상세 조회
  getOrder: (id: string): Promise<AxiosResponse<any>> => {
    return api.get(`/orders/${id}`);
  },

  // 주문 생성
  createOrder: (orderData: any): Promise<AxiosResponse<any>> => {
    return api.post('/orders', orderData);
  },

  // 주문 상태 업데이트 (내부 직원용)
  updateOrderStatus: (id: string, status: string, data?: any): Promise<AxiosResponse<any>> => {
    return api.put(`/orders/${id}/status`, { status, ...data });
  },
};

// 카테고리 관련 API
export const categoryApi = {
  // 카테고리 목록 조회
  getCategories: (): Promise<AxiosResponse<any>> => {
    return api.get('/categories');
  },
};

// 대시보드 관련 API
export const dashboardApi = {
  // 대시보드 데이터 조회
  getDashboardData: (): Promise<AxiosResponse<any>> => {
    return api.get('/dashboard');
  },

  // 통계 데이터 조회
  getStats: (period?: string): Promise<AxiosResponse<any>> => {
    return api.get('/dashboard/stats', { params: { period } });
  },
};

export default api;
