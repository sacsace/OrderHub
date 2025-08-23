// 사용자 역할 상수 (백엔드와 동일)
export const USER_ROLES = {
  ROOT: 'root',
  SUPPLIER: 'supplier', 
  STAFF: 'staff',
  CUSTOMER: 'customer',
  BUYER: 'buyer'
} as const;

// 승인 상태 상수
export const APPROVAL_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected'
} as const;

// 주문 상태 상수
export const ORDER_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  PROCESSING: 'processing',
  PICKING: 'picking',
  SHIPPED: 'shipped',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled'
} as const;

// 결제 조건 상수
export const PAYMENT_TERMS = {
  NET_30: 'NET_30',
  NET_15: 'NET_15',
  PREPAID: 'PREPAID'
} as const;

// 결제 방법 상수
export const PAYMENT_METHODS = {
  CREDIT: 'credit',
  PREPAID: 'prepaid',
  CASH: 'cash'
} as const;

// 재고 유형 상수
export const INVENTORY_TYPES = {
  SIMPLE: 'simple',
  DETAILED: 'detailed'
} as const;

// 알림 유형 상수
export const NOTIFICATION_TYPES = {
  ORDER_RECEIVED: 'order_received',
  ORDER_SHIPPED: 'order_shipped',
  ORDER_DELIVERED: 'order_delivered',
  STOCK_LOW: 'stock_low'
} as const;

// 역할 배열 (유효성 검사용)
export const USER_ROLE_VALUES = Object.values(USER_ROLES);
export const APPROVAL_STATUS_VALUES = Object.values(APPROVAL_STATUS);
export const ORDER_STATUS_VALUES = Object.values(ORDER_STATUS);
export const PAYMENT_TERM_VALUES = Object.values(PAYMENT_TERMS);
export const PAYMENT_METHOD_VALUES = Object.values(PAYMENT_METHODS);

// 타입 정의
export type UserRole = typeof USER_ROLES[keyof typeof USER_ROLES];
export type ApprovalStatus = typeof APPROVAL_STATUS[keyof typeof APPROVAL_STATUS];
export type OrderStatus = typeof ORDER_STATUS[keyof typeof ORDER_STATUS];
export type PaymentTerm = typeof PAYMENT_TERMS[keyof typeof PAYMENT_TERMS];
export type PaymentMethod = typeof PAYMENT_METHODS[keyof typeof PAYMENT_METHODS];
export type InventoryType = typeof INVENTORY_TYPES[keyof typeof INVENTORY_TYPES];
export type NotificationType = typeof NOTIFICATION_TYPES[keyof typeof NOTIFICATION_TYPES];

// 역할별 표시명
export const ROLE_LABELS = {
  [USER_ROLES.ROOT]: '시스템 관리자',
  [USER_ROLES.SUPPLIER]: '유통업체 관리자',
  [USER_ROLES.STAFF]: '유통업체 직원',
  [USER_ROLES.CUSTOMER]: '고객사 관리자',
  [USER_ROLES.BUYER]: '고객사 구매담당자'
} as const;

// 주문 상태별 표시명
export const ORDER_STATUS_LABELS = {
  [ORDER_STATUS.PENDING]: '주문 접수',
  [ORDER_STATUS.CONFIRMED]: '주문 확인',
  [ORDER_STATUS.PROCESSING]: '처리 중',
  [ORDER_STATUS.PICKING]: '피킹 중',
  [ORDER_STATUS.SHIPPED]: '배송 중',
  [ORDER_STATUS.DELIVERED]: '배송 완료',
  [ORDER_STATUS.CANCELLED]: '취소됨'
} as const;

// 권한별 색상 (UI용)
export const ROLE_COLORS = {
  [USER_ROLES.ROOT]: '#ff6b6b',
  [USER_ROLES.SUPPLIER]: '#4ecdc4', 
  [USER_ROLES.STAFF]: '#45b7d1',
  [USER_ROLES.CUSTOMER]: '#96ceb4',
  [USER_ROLES.BUYER]: '#ffeaa7'
} as const;
