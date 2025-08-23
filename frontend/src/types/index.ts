import { UserRole, ApprovalStatus, OrderStatus, PaymentTerm, PaymentMethod, InventoryType, NotificationType } from '../constants/roles';

// 사용자 관련 타입
export interface User {
  id: string;
  username: string;
  email: string;
  name: string;
  role: UserRole;
  supplierId?: string;
  customerId?: string;
  approvalStatus: ApprovalStatus;
  createdAt: string;
  updatedAt: string;
}

// 유통업체 관련 타입
export interface Supplier {
  id: string;
  companyName: string;
  businessNumber?: string;
  contactPerson: string;
  email: string;
  phone?: string;
  address?: string;
  website?: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  supplierId: string;
  supplier?: Supplier;
  companyName: string;
  businessNumber?: string;
  contactPerson: string;
  email: string;
  phone?: string;
  address?: string;
  paymentTerm: PaymentTerm;
  creditLimit: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// 상품 관련 타입
export interface Product {
  id: string;
  supplierId: string;
  supplier?: Supplier;
  name: string;
  categoryId: string;
  category?: Category;
  description: string;
  unit: string;
  specification: string;
  price: number;
  costPrice?: number;
  imageUrl?: string;
  isActive: boolean;
  // 재고 관리
  inventoryType: InventoryType; // "재고 있음" vs "남은수량"
  stockQuantity?: number;
  isInStock: boolean;
  minOrderQuantity: number;
  maxOrderQuantity?: number;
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
  paymentMethod: PaymentMethod;
  // 처리 정보
  processedAt?: string;
  processedBy?: string;
  shippedAt?: string;
  deliveredAt?: string;
  trackingNumber?: string;
  createdAt: string;
  updatedAt: string;
}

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
export type InventoryLogType = 'add' | 'subtract' | 'set' | 'order';

export interface InventoryUpdate {
  productId: string;
  quantity: number;
  type: InventoryLogType;
  reason?: string;
}

// 알림 관련 타입
export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

// 권한 관련 타입
export interface Permission {
  id: string;
  name: string;
  resource: string;
  action: 'create' | 'read' | 'update' | 'delete' | 'admin';
  description?: string;
  createdAt: string;
}

export interface RolePermission {
  id: string;
  role: UserRole;
  permissionId: string;
  permission?: Permission;
  createdAt: string;
}

export interface UserPermission {
  id: string;
  userId: string;
  permissionId: string;
  permission?: Permission;
  grantedBy?: string;
  grantedAt: string;
}

// 권한 체크 타입
export type PermissionAction = 'create' | 'read' | 'update' | 'delete' | 'admin';
export type PermissionResource = 
  | 'system' | 'supplier' | 'user' | 'customer' 
  | 'product' | 'category' | 'order' | 'cart' 
  | 'inventory' | 'dashboard' | 'profile';
