-- OrderHub 운영용 기초 데이터
-- 최소한의 필수 데이터만 포함

-- =============================================================================
-- 기본 권한 데이터 초기화 (schema.sql에서 이미 생성됨)
-- =============================================================================

-- Root 계정만 생성 (비밀번호: root)
-- 환경변수를 통해 변경 가능하도록 설정
INSERT INTO users (id, username, email, password_hash, name, role, supplier_id, customer_id, approval_status, approved_by, approved_at, is_active) VALUES
('00000000-0000-0000-0000-000000000000', 
 COALESCE(NULLIF(current_setting('app.admin_username', true), ''), 'root'),
 COALESCE(NULLIF(current_setting('app.admin_email', true), ''), 'root@orderhub.com'), 
 COALESCE(NULLIF(current_setting('app.admin_password_hash', true), ''), '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'), 
 COALESCE(NULLIF(current_setting('app.admin_name', true), ''), '시스템 관리자'),
 'root', null, null, 'approved', null, CURRENT_TIMESTAMP, true)
ON CONFLICT (username) DO NOTHING;

-- 기본 카테고리 생성 (선택사항)
INSERT INTO categories (id, name, parent_id, description, is_active, sort_order) VALUES
(uuid_generate_v4(), '기타', null, '분류되지 않은 상품들', true, 999)
ON CONFLICT DO NOTHING;

-- 운영 환경 확인 메시지
DO $$
BEGIN
    RAISE NOTICE '=== OrderHub 기초 데이터 초기화 완료 ===';
    RAISE NOTICE '관리자 계정: %', COALESCE(NULLIF(current_setting('app.admin_username', true), ''), 'root');
    RAISE NOTICE '관리자 이메일: %', COALESCE(NULLIF(current_setting('app.admin_email', true), ''), 'root@orderhub.com');
    RAISE NOTICE '기본 비밀번호를 반드시 변경하시기 바랍니다.';
    RAISE NOTICE '=======================================';
END $$;
