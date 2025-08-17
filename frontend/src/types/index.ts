// 사용자 관련 타입
export interface User {
  id: string;
  username: string;
  email: string;
  name: string;
  role: 'customer' | 'staff' | 'admin';
  customerId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  companyName: string;
  businessNumber: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  paymentTerm: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// 상품 관련 타입
export interface Product {
  id: string;
  name: string;
  categoryId: string;
  category?: Category;
  description: string;
  unit: string;
  specification: string;
  price: number;
  supplier: string;
  imageUrl?: string;
  isActive: boolean;
  // 재고 관리
  inventoryType: 'simple' | 'detailed'; // "재고 있음" vs "남은수량"
  stockQuantity?: number;
  isInStock: boolean;
  minOrderQuantity: number;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  parentId?: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// 장바구니 관련 타입
export interface CartItem {
  id: string;
  productId: string;
  product: Product;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  addedAt: string;
}

export interface Cart {
  id: string;
  userId: string;
  items: CartItem[];
  totalAmount: number;
  updatedAt: string;
}

// 주문 관련 타입
export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  product: Product;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface Order {
  id: string;
  customerId: string;
  customer: Customer;
  userId: string;
  user: User;
  orderNumber: string;
  status: OrderStatus;
  items: OrderItem[];
  totalAmount: number;
  shippingAddress: string;
  requestedDeliveryDate?: string;
  notes?: string;
  paymentMethod: string;
  // 처리 정보
  processedAt?: string;
  processedBy?: string;
  shippedAt?: string;
  deliveredAt?: string;
  trackingNumber?: string;
  createdAt: string;
  updatedAt: string;
}

export type OrderStatus = 
  | 'pending'      // 주문 접수
  | 'confirmed'    // 주문 확인
  | 'processing'   // 처리 중
  | 'picking'      // 피킹 중
  | 'shipped'      // 배송 중
  | 'delivered'    // 배송 완료
  | 'cancelled';   // 취소됨

// API 응답 타입
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// 검색 및 필터 타입
export interface ProductFilters {
  categoryId?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  page?: number;
  limit?: number;
  sortBy?: 'name' | 'price' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

export interface OrderFilters {
  status?: OrderStatus;
  customerId?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
  sortBy?: 'createdAt' | 'orderNumber' | 'totalAmount';
  sortOrder?: 'asc' | 'desc';
}

// 폼 데이터 타입
export interface LoginForm {
  username: string;
  password: string;
}

export interface OrderForm {
  shippingAddress: string;
  requestedDeliveryDate?: string;
  notes?: string;
  paymentMethod: string;
}

// 재고 관련 타입
export interface InventoryUpdate {
  productId: string;
  quantity: number;
  type: 'add' | 'subtract' | 'set';
  reason?: string;
}

// 알림 관련 타입
export interface Notification {
  id: string;
  type: 'order_received' | 'order_shipped' | 'order_delivered' | 'stock_low';
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}
