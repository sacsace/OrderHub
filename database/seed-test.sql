-- OrderHub 테스트용 초기 데이터
-- 권한 시스템 테스트를 위한 샘플 데이터

-- 유통업체 생성
INSERT INTO suppliers (id, company_name, business_number, contact_person, email, phone, address, website, description, is_active) VALUES
('11111111-1111-1111-1111-111111111111', '신선마트 유통', '123-45-67890', '김유통', 'admin@sinsan.com', '02-1234-5678', '서울시 강남구 테헤란로 123', 'https://sinsan.com', '신선한 식자재 전문 유통업체', true),
('22222222-2222-2222-2222-222222222222', '프리미엄 푸드', '987-65-43210', '이푸드', 'contact@premium.com', '02-9876-5432', '서울시 서초구 서초대로 456', 'https://premium.com', '고급 식자재 전문 유통', true);

-- 고객사 생성 (각 유통업체별로)
INSERT INTO customers (id, supplier_id, company_name, business_number, contact_person, email, phone, address, payment_term, credit_limit, is_active) VALUES
-- 신선마트 유통의 고객사들
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', '맛있는 레스토랑', '111-11-11111', '박셰프', 'chef@tasty.com', '02-111-1111', '서울시 홍대 맛집거리 1번지', 'NET_30', 5000000, true),
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', '건강한 카페', '222-22-22222', '최바리스타', 'manager@healthy.com', '02-222-2222', '서울시 강남구 건강로 2번지', 'NET_15', 3000000, true),

-- 프리미엄 푸드의 고객사들
('cccccccc-cccc-cccc-cccc-cccccccccccc', '22222222-2222-2222-2222-222222222222', '럭셔리 호텔', '333-33-33333', '김총주방장', 'kitchen@luxury.com', '02-333-3333', '서울시 중구 명동길 3번지', 'NET_30', 10000000, true),
('dddddddd-dddd-dddd-dddd-dddddddddddd', '22222222-2222-2222-2222-222222222222', '파인다이닝', '444-44-44444', '정요리사', 'chef@finedining.com', '02-444-4444', '서울시 강남구 압구정로 4번지', 'PREPAID', 2000000, true);

-- 사용자 생성
INSERT INTO users (id, username, email, password_hash, name, role, supplier_id, customer_id, approval_status, approved_by, approved_at, is_active) VALUES
-- Root 계정 (비밀번호: root)
('00000000-0000-0000-0000-000000000000', 'root', 'root@orderhub.com', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '시스템 관리자', 'root', null, null, 'approved', null, CURRENT_TIMESTAMP, true),

-- 신선마트 유통 계정들 (비밀번호: password123)
('11111111-1111-1111-1111-111111111112', 'sinsan_admin', 'admin@sinsan.com', '$2b$10$YYcJAEVj3Ifu8LoN/c5F1.vqQOgH5dJ1i.QRLM3P.R9.i4H2TgGie', '김유통', 'supplier', '11111111-1111-1111-1111-111111111111', null, 'approved', '00000000-0000-0000-0000-000000000000', CURRENT_TIMESTAMP, true),
('11111111-1111-1111-1111-111111111113', 'sinsan_staff', 'staff@sinsan.com', '$2b$10$YYcJAEVj3Ifu8LoN/c5F1.vqQOgH5dJ1i.QRLM3P.R9.i4H2TgGie', '이직원', 'staff', '11111111-1111-1111-1111-111111111111', null, 'approved', '11111111-1111-1111-1111-111111111112', CURRENT_TIMESTAMP, true),

-- 프리미엄 푸드 계정들
('22222222-2222-2222-2222-222222222223', 'premium_admin', 'contact@premium.com', '$2b$10$YYcJAEVj3Ifu8LoN/c5F1.vqQOgH5dJ1i.QRLM3P.R9.i4H2TgGie', '이푸드', 'supplier', '22222222-2222-2222-2222-222222222222', null, 'approved', '00000000-0000-0000-0000-000000000000', CURRENT_TIMESTAMP, true),
('22222222-2222-2222-2222-222222222224', 'premium_staff', 'staff@premium.com', '$2b$10$YYcJAEVj3Ifu8LoN/c5F1.vqQOgH5dJ1i.QRLM3P.R9.i4H2TgGie', '박직원', 'staff', '22222222-2222-2222-2222-222222222222', null, 'approved', '22222222-2222-2222-2222-222222222223', CURRENT_TIMESTAMP, true),

-- 고객사 계정들
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaab1', 'tasty_manager', 'chef@tasty.com', '$2b$10$YYcJAEVj3Ifu8LoN/c5F1.vqQOgH5dJ1i.QRLM3P.R9.i4H2TgGie', '박셰프', 'customer', null, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'approved', '11111111-1111-1111-1111-111111111112', CURRENT_TIMESTAMP, true),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaab2', 'tasty_buyer', 'buyer@tasty.com', '$2b$10$YYcJAEVj3Ifu8LoN/c5F1.vqQOgH5dJ1i.QRLM3P.R9.i4H2TgGie', '최구매', 'buyer', null, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'approved', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaab1', CURRENT_TIMESTAMP, true),

('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', 'healthy_manager', 'manager@healthy.com', '$2b$10$YYcJAEVj3Ifu8LoN/c5F1.vqQOgH5dJ1i.QRLM3P.R9.i4H2TgGie', '최바리스타', 'customer', null, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'approved', '11111111-1111-1111-1111-111111111112', CURRENT_TIMESTAMP, true),

('cccccccc-cccc-cccc-cccc-ccccccccccc1', 'luxury_manager', 'kitchen@luxury.com', '$2b$10$YYcJAEVj3Ifu8LoN/c5F1.vqQOgH5dJ1i.QRLM3P.R9.i4H2TgGie', '김총주방장', 'customer', null, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'approved', '22222222-2222-2222-2222-222222222223', CURRENT_TIMESTAMP, true),
('cccccccc-cccc-cccc-cccc-ccccccccccc2', 'luxury_buyer', 'buyer@luxury.com', '$2b$10$YYcJAEVj3Ifu8LoN/c5F1.vqQOgH5dJ1i.QRLM3P.R9.i4H2TgGie', '이구매팀장', 'buyer', null, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'approved', 'cccccccc-cccc-cccc-cccc-ccccccccccc1', CURRENT_TIMESTAMP, true);

-- 카테고리 생성
INSERT INTO categories (id, name, parent_id, description, is_active, sort_order) VALUES
('cat00001-0001-0001-0001-000000000001', '채소류', null, '신선한 채소 카테고리', true, 1),
('cat00001-0001-0001-0001-000000000002', '육류', null, '신선한 육류 카테고리', true, 2),
('cat00001-0001-0001-0001-000000000003', '해산물', null, '신선한 해산물 카테고리', true, 3),
('cat00001-0001-0001-0001-000000000004', '유제품', null, '신선한 유제품 카테고리', true, 4),
('cat00001-0001-0001-0001-000000000005', '베이커리', null, '빵류 및 제과제빵 재료', true, 5),

-- 서브 카테고리
('cat00001-0001-0001-0001-000000000011', '엽채류', 'cat00001-0001-0001-0001-000000000001', '상추, 배추, 시금치 등', true, 1),
('cat00001-0001-0001-0001-000000000012', '근채류', 'cat00001-0001-0001-0001-000000000001', '당근, 무, 감자 등', true, 2),
('cat00001-0001-0001-0001-000000000021', '소고기', 'cat00001-0001-0001-0001-000000000002', '각종 소고기 부위', true, 1),
('cat00001-0001-0001-0001-000000000022', '돼지고기', 'cat00001-0001-0001-0001-000000000002', '각종 돼지고기 부위', true, 2),
('cat00001-0001-0001-0001-000000000023', '닭고기', 'cat00001-0001-0001-0001-000000000002', '닭고기 및 가금류', true, 3);

-- 상품 생성 (신선마트 유통 상품들)
INSERT INTO products (id, supplier_id, name, category_id, description, unit, specification, price, cost_price, image_url, is_active, inventory_type, stock_quantity, is_in_stock, min_order_quantity, max_order_quantity) VALUES
-- 신선마트 유통 상품들
('prod0001-0001-0001-0001-000000000001', '11111111-1111-1111-1111-111111111111', '유기농 상추', 'cat00001-0001-0001-0001-000000000011', '신선한 유기농 상추', '포', '200g', 3500, 2800, null, true, 'detailed', 100, true, 5, 50),
('prod0001-0001-0001-0001-000000000002', '11111111-1111-1111-1111-111111111111', '친환경 당근', 'cat00001-0001-0001-0001-000000000012', '친환경 인증 당근', 'kg', '1kg 포장', 4200, 3400, null, true, 'detailed', 80, true, 3, 30),
('prod0001-0001-0001-0001-000000000003', '11111111-1111-1111-1111-111111111111', '한우 등심', 'cat00001-0001-0001-0001-000000000021', '1등급 한우 등심', 'kg', '냉장 진공포장', 45000, 38000, null, true, 'simple', 0, true, 1, 10),
('prod0001-0001-0001-0001-000000000004', '11111111-1111-1111-1111-111111111111', '제주 고등어', 'cat00001-0001-0001-0001-000000000003', '제주산 신선 고등어', '마리', '500g 내외', 8500, 6800, null, true, 'detailed', 25, true, 2, 20),
('prod0001-0001-0001-0001-000000000005', '11111111-1111-1111-1111-111111111111', '유기농 우유', 'cat00001-0001-0001-0001-000000000004', '유기농 인증 우유', '리터', '1L 팩', 3800, 3200, null, true, 'detailed', 50, true, 5, 50),

-- 프리미엄 푸드 상품들
('prod0002-0002-0002-0002-000000000001', '22222222-2222-2222-2222-222222222222', '프리미엄 트러플', 'cat00001-0001-0001-0001-000000000001', '이탈리아산 화이트 트러플', 'g', '10g 단위', 150000, 120000, null, true, 'simple', 0, true, 1, 5),
('prod0002-0002-0002-0002-000000000002', '22222222-2222-2222-2222-222222222222', '와규 스테이크', 'cat00001-0001-0001-0001-000000000021', '일본산 A5등급 와규', 'kg', '냉장 보관', 180000, 150000, null, true, 'simple', 0, true, 1, 3),
('prod0002-0002-0002-0002-000000000003', '22222222-2222-2222-2222-222222222222', '노르웨이 연어', 'cat00001-0001-0001-0001-000000000003', '노르웨이산 연어 필렛', 'kg', '냉장 진공포장', 35000, 28000, null, true, 'detailed', 15, true, 1, 10),
('prod0002-0002-0002-0002-000000000004', '22222222-2222-2222-2222-222222222222', '프랑스 치즈', 'cat00001-0001-0001-0001-000000000004', '프랑스산 브리 치즈', '개', '200g', 25000, 20000, null, true, 'detailed', 8, true, 1, 15),
('prod0002-0002-0002-0002-000000000005', '22222222-2222-2222-2222-222222222222', '프리미엄 밀가루', 'cat00001-0001-0001-0001-000000000005', '이탈리아산 듀럼밀 100%', 'kg', '1kg 포장', 12000, 9500, null, true, 'detailed', 30, true, 5, 25);

-- 장바구니 생성 (고객들용)
INSERT INTO carts (user_id) VALUES
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaab2'), -- tasty_buyer
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1'), -- healthy_manager  
('cccccccc-cccc-cccc-cccc-ccccccccccc2'); -- luxury_buyer

-- 테스트용 주문 생성
INSERT INTO orders (id, order_number, customer_id, user_id, status, total_amount, shipping_address, requested_delivery_date, notes, payment_method) VALUES
('order001-0001-0001-0001-000000000001', 'ORD-20241201-0001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaab2', 'pending', 24100, '서울시 홍대 맛집거리 1번지', '2024-12-02', '신선도 중요합니다', 'credit'),
('order001-0001-0001-0001-000000000002', 'ORD-20241201-0002', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'cccccccc-cccc-cccc-cccc-ccccccccccc2', 'confirmed', 215000, '서울시 중구 명동길 3번지', '2024-12-03', '최고급 품질로 부탁드립니다', 'credit');

-- 주문 아이템
INSERT INTO order_items (order_id, product_id, quantity, unit_price, total_price) VALUES
-- 첫 번째 주문 (맛있는 레스토랑)
('order001-0001-0001-0001-000000000001', 'prod0001-0001-0001-0001-000000000001', 5, 3500, 17500),
('order001-0001-0001-0001-000000000001', 'prod0001-0001-0001-0001-000000000002', 2, 4200, 8400),
('order001-0001-0001-0001-000000000001', 'prod0001-0001-0001-0001-000000000004', 2, 8500, 17000),

-- 두 번째 주문 (럭셔리 호텔)
('order001-0001-0001-0001-000000000002', 'prod0002-0002-0002-0002-000000000002', 1, 180000, 180000),
('order001-0001-0001-0001-000000000002', 'prod0002-0002-0002-0002-000000000003', 1, 35000, 35000);

-- 일부 장바구니 아이템 추가
INSERT INTO cart_items (cart_id, product_id, quantity, unit_price) VALUES
-- tasty_buyer의 장바구니
((SELECT id FROM carts WHERE user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaab2'), 'prod0001-0001-0001-0001-000000000001', 3, 3500),
((SELECT id FROM carts WHERE user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaab2'), 'prod0001-0001-0001-0001-000000000005', 2, 3800),

-- luxury_buyer의 장바구니
((SELECT id FROM carts WHERE user_id = 'cccccccc-cccc-cccc-cccc-ccccccccccc2'), 'prod0002-0002-0002-0002-000000000001', 1, 150000),
((SELECT id FROM carts WHERE user_id = 'cccccccc-cccc-cccc-cccc-ccccccccccc2'), 'prod0002-0002-0002-0002-000000000004', 2, 25000);

-- 알림 생성
INSERT INTO notifications (user_id, type, title, message, is_read) VALUES
('11111111-1111-1111-1111-111111111112', 'order_received', '새로운 주문 접수', '맛있는 레스토랑에서 새로운 주문이 접수되었습니다.', false),
('22222222-2222-2222-2222-222222222223', 'order_received', '새로운 주문 접수', '럭셔리 호텔에서 새로운 주문이 접수되었습니다.', false),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaab2', 'order_shipped', '주문 배송 시작', '주문하신 상품이 배송을 시작했습니다.', false);
