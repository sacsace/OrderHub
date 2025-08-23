// 애플리케이션 설정 상수
export const APP_CONFIG = {
  // 기본 비밀번호 설정
  DEFAULT_PASSWORD: {
    MIN_LENGTH: 6,
    MAX_LENGTH: 100
  },
  
  // 사용자명 설정
  USERNAME: {
    MIN_LENGTH: 3,
    MAX_LENGTH: 50
  },
  
  // 이름 설정
  NAME: {
    MIN_LENGTH: 2,
    MAX_LENGTH: 100
  },
  
  // 회사명 설정
  COMPANY_NAME: {
    MIN_LENGTH: 2,
    MAX_LENGTH: 255
  },
  
  // 이메일 설정
  EMAIL: {
    MAX_LENGTH: 255
  },
  
  // 전화번호 설정
  PHONE: {
    MAX_LENGTH: 20
  },
  
  // 주소 설정
  ADDRESS: {
    MAX_LENGTH: 500
  },
  
  // 사업자번호 설정
  BUSINESS_NUMBER: {
    MAX_LENGTH: 20
  },
  
  // 상품 설정
  PRODUCT: {
    NAME_MAX_LENGTH: 255,
    UNIT_MAX_LENGTH: 50,
    SPECIFICATION_MAX_LENGTH: 255,
    SUPPLIER_MAX_LENGTH: 255,
    IMAGE_URL_MAX_LENGTH: 500,
    MIN_ORDER_QUANTITY: 1
  },
  
  // 카테고리 설정
  CATEGORY: {
    NAME_MAX_LENGTH: 100,
    DESCRIPTION_MAX_LENGTH: 1000
  },
  
  // 주문 설정
  ORDER: {
    SHIPPING_ADDRESS_MIN_LENGTH: 10,
    SHIPPING_ADDRESS_MAX_LENGTH: 500,
    NOTES_MAX_LENGTH: 1000,
    TRACKING_NUMBER_MAX_LENGTH: 100,
    PAYMENT_METHOD_MAX_LENGTH: 50
  },
  
  // 알림 설정
  NOTIFICATION: {
    TITLE_MAX_LENGTH: 255,
    MESSAGE_MAX_LENGTH: 1000,
    TYPE_MAX_LENGTH: 50
  },
  
  // 재고 로그 설정
  INVENTORY_LOG: {
    REASON_MAX_LENGTH: 255
  },
  
  // JWT 설정
  JWT: {
    EXPIRES_IN: process.env.JWT_EXPIRES_IN || '24h'
  },
  
  // 데이터베이스 설정
  DATABASE: {
    HOST: process.env.DB_HOST || 'localhost',
    PORT: parseInt(process.env.DB_PORT || '5432'),
    NAME: process.env.DB_NAME || 'orderhub',
    USER: process.env.DB_USER || 'postgres',
    PASSWORD: process.env.DB_PASSWORD || 'password',
    MAX_CONNECTIONS: parseInt(process.env.DB_MAX_CONNECTIONS || '20')
  },
  
  // 서버 설정
  SERVER: {
    PORT: parseInt(process.env.PORT || '3000'),
    NODE_ENV: process.env.NODE_ENV || 'development',
    CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:3001'
  },
  
  // 페이지네이션 설정
  PAGINATION: {
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 20,
    MAX_LIMIT: 100
  },
  
  // 기본 시스템 사용자 설정
  DEFAULT_ADMIN: {
    USERNAME: process.env.DEFAULT_ADMIN_USERNAME || 'root',
    PASSWORD: process.env.DEFAULT_ADMIN_PASSWORD || 'root',
    EMAIL: process.env.DEFAULT_ADMIN_EMAIL || 'root@orderhub.com',
    NAME: process.env.DEFAULT_ADMIN_NAME || '시스템 관리자'
  }
} as const;

// 환경별 설정
export const ENV_CONFIG = {
  DEVELOPMENT: {
    LOG_LEVEL: 'debug',
    ENABLE_CORS: true,
    ENABLE_LOGS: true
  },
  PRODUCTION: {
    LOG_LEVEL: 'error',
    ENABLE_CORS: false,
    ENABLE_LOGS: false
  },
  TEST: {
    LOG_LEVEL: 'silent',
    ENABLE_CORS: true,
    ENABLE_LOGS: false
  }
} as const;

// 현재 환경 설정 가져오기
export const getCurrentEnvConfig = () => {
  const env = APP_CONFIG.SERVER.NODE_ENV;
  switch (env) {
    case 'production':
      return ENV_CONFIG.PRODUCTION;
    case 'test':
      return ENV_CONFIG.TEST;
    default:
      return ENV_CONFIG.DEVELOPMENT;
  }
};

// 필수 환경변수 검증
export const validateRequiredEnvVars = () => {
  const required = ['JWT_SECRET'];
  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
};
