# OrderHub 데이터베이스 ERD

OrderHub 온라인 식자재 발주 시스템의 데이터베이스 설계 문서입니다.

## 📊 ERD 다이어그램

```mermaid
erDiagram
    customers {
        uuid id PK
        string company_name
        string business_number UK
        string contact_person
        string email UK
        string phone
        text address
        string payment_term
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }
    
    users {
        uuid id PK
        string username UK
        string email UK
        string password_hash
        string name
        enum role
        uuid customer_id FK
        boolean is_active
        timestamp last_login_at
        timestamp created_at
        timestamp updated_at
    }
    
    categories {
        uuid id PK
        string name
        uuid parent_id FK
        text description
        boolean is_active
        integer sort_order
        timestamp created_at
        timestamp updated_at
    }
    
    products {
        uuid id PK
        string name
        uuid category_id FK
        text description
        string unit
        string specification
        decimal price
        string supplier
        string image_url
        boolean is_active
        enum inventory_type
        integer stock_quantity
        boolean is_in_stock
        integer min_order_quantity
        timestamp created_at
        timestamp updated_at
    }
    
    carts {
        uuid id PK
        uuid user_id FK
        timestamp created_at
        timestamp updated_at
    }
    
    cart_items {
        uuid id PK
        uuid cart_id FK
        uuid product_id FK
        integer quantity
        decimal unit_price
        timestamp added_at
    }
    
    orders {
        uuid id PK
        string order_number UK
        uuid customer_id FK
        uuid user_id FK
        enum status
        decimal total_amount
        text shipping_address
        date requested_delivery_date
        text notes
        string payment_method
        timestamp processed_at
        uuid processed_by FK
        timestamp shipped_at
        timestamp delivered_at
        string tracking_number
        timestamp created_at
        timestamp updated_at
    }
    
    order_items {
        uuid id PK
        uuid order_id FK
        uuid product_id FK
        integer quantity
        decimal unit_price
        decimal total_price
        timestamp created_at
    }
    
    inventory_logs {
        uuid id PK
        uuid product_id FK
        enum type
        integer quantity_before
        integer quantity_after
        integer quantity_change
        string reason
        uuid reference_id
        uuid created_by FK
        timestamp created_at
    }
    
    notifications {
        uuid id PK
        uuid user_id FK
        string type
        string title
        text message
        boolean is_read
        jsonb metadata
        timestamp created_at
    }

    %% 관계 정의
    customers ||--o{ users : "소속"
    users ||--|| carts : "소유"
    carts ||--o{ cart_items : "포함"
    products ||--o{ cart_items : "담김"
    
    categories ||--o{ categories : "상위카테고리"
    categories ||--o{ products : "분류"
    
    customers ||--o{ orders : "주문"
    users ||--o{ orders : "주문생성"
    users ||--o{ orders : "처리담당"
    orders ||--o{ order_items : "포함"
    products ||--o{ order_items : "주문됨"
    
    products ||--o{ inventory_logs : "재고변동"
    users ||--o{ inventory_logs : "변경자"
    
    users ||--o{ notifications : "수신"
```

## 🏗️ 테이블 설계

### 1. 고객사 (customers)
- **목적**: 외부 거래처 정보 관리
- **주요 필드**: 
  - `company_name`: 회사명
  - `business_number`: 사업자등록번호 (유니크)
  - `payment_term`: 결제 조건 (NET_30, NET_15, PREPAID 등)

### 2. 사용자 (users)
- **목적**: 시스템 사용자 (고객, 직원, 관리자) 관리
- **역할 구분**: 
  - `customer`: 외부 고객
  - `staff`: 내부 직원
  - `admin`: 관리자
- **관계**: 고객 사용자는 고객사와 연결됨

### 3. 카테고리 (categories)
- **목적**: 상품 분류 관리 (계층 구조 지원)
- **특징**: 
  - 대분류/소분류 지원 (`parent_id`)
  - 정렬 순서 지원 (`sort_order`)

### 4. 상품 (products)
- **목적**: 식자재 상품 정보 관리
- **재고 관리**: 
  - `inventory_type`: 'simple' (재고 있음) / 'detailed' (남은수량)
  - `stock_quantity`: 실제 재고 수량
  - `is_in_stock`: 재고 여부 (simple 타입용)

### 5. 장바구니 (carts, cart_items)
- **목적**: 주문 전 임시 저장
- **특징**: 
  - 사용자당 하나의 장바구니
  - 장바구니에 여러 상품 아이템

### 6. 주문 (orders, order_items)
- **목적**: 주문 정보 및 처리 상태 관리
- **상태 플로우**: 
  - `pending` → `confirmed` → `processing` → `picking` → `shipped` → `delivered`
- **처리 정보**: 처리자, 처리 시간, 배송 정보 포함

### 7. 재고 로그 (inventory_logs)
- **목적**: 재고 변동 이력 추적
- **타입**: 
  - `add`: 입고
  - `subtract`: 출고
  - `set`: 재고 조정
  - `order`: 주문 처리

### 8. 알림 (notifications)
- **목적**: 사용자 알림 관리
- **타입**: 주문 관련, 재고 관련 등

## 🔑 주요 인덱스

### 성능 최적화를 위한 인덱스
- **사용자 검색**: `email`, `customer_id`, `role`
- **상품 검색**: `name`, `category_id`, `is_active`, `price`
- **주문 조회**: `customer_id`, `status`, `created_at`, `order_number`
- **재고 추적**: `product_id`, `created_at`

## 🚀 확장 가능성

### 향후 추가 고려사항
1. **다중 창고 지원**: `warehouses` 테이블 추가
2. **가격 정책**: 고객별 차등 가격 지원
3. **프로모션**: 할인, 쿠폰 시스템
4. **배송 관리**: 배송 업체, 배송비 관리
5. **정산 관리**: 세금계산서, 미수금 관리

## 🔧 트리거 및 함수

### 자동화 기능
- **updated_at 자동 업데이트**: 모든 주요 테이블에 적용
- **주문번호 자동 생성**: `ORD-YYYYMMDD-NNNN` 형식
- **재고 자동 차감**: 주문 확정 시 트리거 (향후 구현)

## 📋 제약 조건

### 데이터 무결성
- **역할 제한**: `role` ENUM 체크
- **주문 상태**: `status` ENUM 체크
- **수량 검증**: 수량은 항상 양수
- **재고 타입**: `inventory_type` ENUM 체크
- **유니크 제약**: 이메일, 사업자번호, 주문번호

## 🔐 보안 고려사항

### 데이터 보호
- **비밀번호**: bcrypt 해시 저장
- **개인정보**: 이메일, 연락처 암호화 고려
- **접근 제어**: 고객은 자사 데이터만 조회
- **감사 로그**: 중요 변경 사항 추적

---

이 ERD는 OrderHub의 핵심 기능을 지원하며, 확장성과 성능을 고려하여 설계되었습니다.
