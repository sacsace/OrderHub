-- OrderHub 데이터베이스 스키마
-- 온라인 식자재 발주 시스템

-- 확장 기능 활성화
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 유통업체 테이블 (공급업체)
CREATE TABLE suppliers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_name VARCHAR(255) NOT NULL,
    business_number VARCHAR(20) UNIQUE,
    contact_person VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20),
    address TEXT,
    website VARCHAR(255),
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 고객사 테이블
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    supplier_id UUID NOT NULL REFERENCES suppliers(id) ON DELETE RESTRICT,
    company_name VARCHAR(255) NOT NULL,
    business_number VARCHAR(20),
    contact_person VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    address TEXT,
    payment_term VARCHAR(50) DEFAULT 'NET_30', -- NET_30, NET_15, PREPAID 등
    credit_limit DECIMAL(12,2) DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 사용자 테이블
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('root', 'supplier', 'staff', 'customer', 'buyer')),
    supplier_id UUID REFERENCES suppliers(id) ON DELETE CASCADE,
    customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
    approval_status VARCHAR(20) DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
    approved_by UUID REFERENCES users(id) ON DELETE SET NULL,
    approved_at TIMESTAMP WITH TIME ZONE,
    is_active BOOLEAN DEFAULT true,
    last_login_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 카테고리 테이블 (계층 구조)
CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    parent_id UUID REFERENCES categories(id) ON DELETE CASCADE,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 상품 테이블
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    supplier_id UUID NOT NULL REFERENCES suppliers(id) ON DELETE RESTRICT,
    name VARCHAR(255) NOT NULL,
    category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
    description TEXT,
    unit VARCHAR(50) NOT NULL, -- kg, 개, 박스 등
    specification VARCHAR(255), -- 규격 정보
    price DECIMAL(10,2) NOT NULL,
    cost_price DECIMAL(10,2), -- 원가
    image_url VARCHAR(500),
    is_active BOOLEAN DEFAULT true,
    -- 재고 관리
    inventory_type VARCHAR(20) DEFAULT 'simple' CHECK (inventory_type IN ('simple', 'detailed')),
    stock_quantity INTEGER DEFAULT 0,
    is_in_stock BOOLEAN DEFAULT true,
    min_order_quantity INTEGER DEFAULT 1,
    max_order_quantity INTEGER DEFAULT NULL,
    -- 메타데이터
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 장바구니 테이블
CREATE TABLE carts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id) -- 사용자당 하나의 장바구니
);

-- 장바구니 아이템 테이블
CREATE TABLE cart_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cart_id UUID NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price DECIMAL(10,2) NOT NULL,
    added_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(cart_id, product_id) -- 장바구니에서 같은 상품은 하나만
);

-- 주문 테이블
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_number VARCHAR(50) UNIQUE NOT NULL,
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (
        status IN ('pending', 'confirmed', 'processing', 'picking', 'shipped', 'delivered', 'cancelled')
    ),
    total_amount DECIMAL(12,2) NOT NULL,
    -- 배송 정보
    shipping_address TEXT NOT NULL,
    requested_delivery_date DATE,
    notes TEXT,
    payment_method VARCHAR(50) DEFAULT 'credit',
    -- 처리 정보
    processed_at TIMESTAMP WITH TIME ZONE,
    processed_by UUID REFERENCES users(id),
    shipped_at TIMESTAMP WITH TIME ZONE,
    delivered_at TIMESTAMP WITH TIME ZONE,
    tracking_number VARCHAR(100),
    -- 메타데이터
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 주문 아이템 테이블
CREATE TABLE order_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price DECIMAL(10,2) NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 재고 변동 이력 테이블
CREATE TABLE inventory_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    type VARCHAR(20) NOT NULL CHECK (type IN ('add', 'subtract', 'set', 'order')),
    quantity_before INTEGER NOT NULL,
    quantity_after INTEGER NOT NULL,
    quantity_change INTEGER NOT NULL,
    reason VARCHAR(255),
    reference_id UUID, -- 주문 ID 등 참조
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 알림 테이블
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT false,
    metadata JSONB, -- 추가 데이터
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 권한 테이블 (메뉴/기능별 권한 정의)
CREATE TABLE permissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) UNIQUE NOT NULL, -- 권한명 (예: product.create, order.read)
    resource VARCHAR(50) NOT NULL,     -- 리소스 (예: product, order, user)
    action VARCHAR(20) NOT NULL,       -- 액션 (create, read, update, delete)
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 역할별 권한 테이블
CREATE TABLE role_permissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    role VARCHAR(20) NOT NULL CHECK (role IN ('root', 'supplier', 'staff', 'customer', 'buyer')),
    permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(role, permission_id)
);

-- 사용자별 추가 권한 테이블 (기본 역할 권한에 추가로 부여되는 권한)
CREATE TABLE user_permissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    granted_by UUID REFERENCES users(id) ON DELETE SET NULL,
    granted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, permission_id)
);

-- 인덱스 생성
-- 유통업체 관련
CREATE INDEX idx_suppliers_company_name ON suppliers(company_name);
CREATE INDEX idx_suppliers_email ON suppliers(email);
CREATE INDEX idx_suppliers_is_active ON suppliers(is_active);

-- 고객사 관련
CREATE INDEX idx_customers_supplier_id ON customers(supplier_id);
CREATE INDEX idx_customers_company_name ON customers(company_name);
CREATE INDEX idx_customers_email ON customers(email);

-- 사용자 관련
CREATE INDEX idx_users_supplier_id ON users(supplier_id);
CREATE INDEX idx_users_customer_id ON users(customer_id);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_approval_status ON users(approval_status);

-- 상품 관련
CREATE INDEX idx_products_supplier_id ON products(supplier_id);
CREATE INDEX idx_products_category_id ON products(category_id);
CREATE INDEX idx_products_name ON products(name);
CREATE INDEX idx_products_is_active ON products(is_active);
CREATE INDEX idx_products_price ON products(price);

-- 카테고리 관련
CREATE INDEX idx_categories_parent_id ON categories(parent_id);
CREATE INDEX idx_categories_is_active ON categories(is_active);

-- 주문 관련
CREATE INDEX idx_orders_customer_id ON orders(customer_id);
CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created_at ON orders(created_at);
CREATE INDEX idx_orders_order_number ON orders(order_number);

-- 주문 아이템 관련
CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_order_items_product_id ON order_items(product_id);

-- 장바구니 관련
CREATE INDEX idx_cart_items_cart_id ON cart_items(cart_id);
CREATE INDEX idx_cart_items_product_id ON cart_items(product_id);

-- 재고 로그 관련
CREATE INDEX idx_inventory_logs_product_id ON inventory_logs(product_id);
CREATE INDEX idx_inventory_logs_created_at ON inventory_logs(created_at);

-- 알림 관련
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_is_read ON notifications(is_read);
CREATE INDEX idx_notifications_created_at ON notifications(created_at);

-- 권한 관련
CREATE INDEX idx_permissions_resource ON permissions(resource);
CREATE INDEX idx_permissions_action ON permissions(action);
CREATE INDEX idx_role_permissions_role ON role_permissions(role);
CREATE INDEX idx_role_permissions_permission_id ON role_permissions(permission_id);
CREATE INDEX idx_user_permissions_user_id ON user_permissions(user_id);
CREATE INDEX idx_user_permissions_permission_id ON user_permissions(permission_id);

-- 트리거 함수: updated_at 자동 업데이트
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 트리거 적용
CREATE TRIGGER update_suppliers_updated_at BEFORE UPDATE ON suppliers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_customers_updated_at BEFORE UPDATE ON customers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_categories_updated_at BEFORE UPDATE ON categories FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_carts_updated_at BEFORE UPDATE ON carts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 주문 번호 자동 생성 함수
CREATE OR REPLACE FUNCTION generate_order_number()
RETURNS TRIGGER AS $$
BEGIN
    NEW.order_number = 'ORD-' || TO_CHAR(CURRENT_DATE, 'YYYYMMDD') || '-' || LPAD(NEXTVAL('order_number_seq')::TEXT, 4, '0');
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 주문 번호 시퀀스 생성
CREATE SEQUENCE IF NOT EXISTS order_number_seq;

-- 주문 번호 트리거 적용
CREATE TRIGGER generate_order_number_trigger BEFORE INSERT ON orders FOR EACH ROW EXECUTE FUNCTION generate_order_number();

-- =============================================================================
-- 기본 권한 데이터 초기화
-- =============================================================================

-- 기본 권한 등록
INSERT INTO permissions (name, resource, action, description) VALUES
-- 시스템 관리
('system.admin', 'system', 'admin', '시스템 전체 관리'),
('system.monitor', 'system', 'read', '시스템 모니터링'),

-- 유통업체 관리
('supplier.create', 'supplier', 'create', '유통업체 생성'),
('supplier.read', 'supplier', 'read', '유통업체 조회'),
('supplier.update', 'supplier', 'update', '유통업체 수정'),
('supplier.delete', 'supplier', 'delete', '유통업체 삭제'),

-- 사용자 관리
('user.create', 'user', 'create', '사용자 생성'),
('user.read', 'user', 'read', '사용자 조회'),
('user.update', 'user', 'update', '사용자 수정'),
('user.delete', 'user', 'delete', '사용자 삭제'),
('user.approve', 'user', 'update', '사용자 승인/거부'),

-- 고객사 관리
('customer.create', 'customer', 'create', '고객사 생성'),
('customer.read', 'customer', 'read', '고객사 조회'),
('customer.update', 'customer', 'update', '고객사 수정'),
('customer.delete', 'customer', 'delete', '고객사 삭제'),

-- 상품 관리
('product.create', 'product', 'create', '상품 생성'),
('product.read', 'product', 'read', '상품 조회'),
('product.update', 'product', 'update', '상품 수정'),
('product.delete', 'product', 'delete', '상품 삭제'),

-- 카테고리 관리
('category.create', 'category', 'create', '카테고리 생성'),
('category.read', 'category', 'read', '카테고리 조회'),
('category.update', 'category', 'update', '카테고리 수정'),
('category.delete', 'category', 'delete', '카테고리 삭제'),

-- 주문 관리
('order.create', 'order', 'create', '주문 생성'),
('order.read', 'order', 'read', '주문 조회'),
('order.update', 'order', 'update', '주문 수정'),
('order.delete', 'order', 'delete', '주문 삭제'),
('order.process', 'order', 'update', '주문 처리'),

-- 장바구니 관리
('cart.create', 'cart', 'create', '장바구니 추가'),
('cart.read', 'cart', 'read', '장바구니 조회'),
('cart.update', 'cart', 'update', '장바구니 수정'),
('cart.delete', 'cart', 'delete', '장바구니 삭제'),

-- 재고 관리
('inventory.read', 'inventory', 'read', '재고 조회'),
('inventory.update', 'inventory', 'update', '재고 수정'),

-- 대시보드
('dashboard.read', 'dashboard', 'read', '대시보드 조회'),

-- 프로필 관리
('profile.read', 'profile', 'read', '프로필 조회'),
('profile.update', 'profile', 'update', '프로필 수정');

-- Root 역할 권한 (모든 권한)
INSERT INTO role_permissions (role, permission_id)
SELECT 'root', id FROM permissions;

-- Supplier 역할 권한
INSERT INTO role_permissions (role, permission_id)
SELECT 'supplier', id FROM permissions 
WHERE name IN (
    'user.create', 'user.read', 'user.update', 'user.approve',
    'customer.create', 'customer.read', 'customer.update', 'customer.delete',
    'product.create', 'product.read', 'product.update', 'product.delete',
    'category.create', 'category.read', 'category.update', 'category.delete',
    'order.read', 'order.update', 'order.process',
    'inventory.read', 'inventory.update',
    'dashboard.read', 'profile.read', 'profile.update'
);

-- Staff 역할 권한
INSERT INTO role_permissions (role, permission_id)
SELECT 'staff', id FROM permissions 
WHERE name IN (
    'customer.read',
    'product.create', 'product.read', 'product.update',
    'category.read',
    'order.read', 'order.update', 'order.process',
    'inventory.read', 'inventory.update',
    'dashboard.read', 'profile.read', 'profile.update'
);

-- Customer 역할 권한
INSERT INTO role_permissions (role, permission_id)
SELECT 'customer', id FROM permissions 
WHERE name IN (
    'user.create', 'user.read', 'user.update',
    'order.read',
    'dashboard.read', 'profile.read', 'profile.update'
);

-- Buyer 역할 권한
INSERT INTO role_permissions (role, permission_id)
SELECT 'buyer', id FROM permissions 
WHERE name IN (
    'product.read',
    'cart.create', 'cart.read', 'cart.update', 'cart.delete',
    'order.create', 'order.read',
    'profile.read', 'profile.update'
);
