# OrderHub - 온라인 식자재 발주 시스템

OrderHub는 식자재 유통 기업을 위한 온라인 발주 시스템입니다.

## 🎯 주요 기능

### 고객 기능
- 로그인 → 카탈로그 탐색 → 장바구니 → 주문 제출 → 상태 추적

### 내부 직원 기능  
- 주문 접수 → 피킹 → 배송 → 완료

### 재고 관리
- "재고 있음" 또는 "남은수량" 표시 (선택 가능)

## 🛠️ 기술 스택

### Frontend
- React 18 + TypeScript
- Tailwind CSS
- Redux Toolkit
- React Router

### Backend
- Node.js + Express + TypeScript
- PostgreSQL
- JWT Authentication
- bcrypt

### 개발 도구
- ESLint + Prettier
- Husky (Git hooks)

## 📁 프로젝트 구조

```
OrderHub/
├── 🎨 frontend/                    # React 애플리케이션
│   ├── public/                    # 정적 파일
│   ├── src/
│   │   ├── components/            # 재사용 가능한 컴포넌트
│   │   │   ├── Layout/           # 레이아웃 컴포넌트
│   │   │   └── Auth/             # 인증 관련 컴포넌트
│   │   ├── pages/                # 페이지 컴포넌트
│   │   │   ├── Auth/             # 로그인 페이지
│   │   │   ├── Home/             # 홈페이지
│   │   │   ├── Catalog/          # 상품 카탈로그
│   │   │   ├── Cart/             # 장바구니
│   │   │   ├── Order/            # 주문 관련
│   │   │   ├── Dashboard/        # 대시보드
│   │   │   └── Admin/            # 관리자 페이지
│   │   ├── store/                # Redux 상태 관리
│   │   │   └── slices/           # Redux Toolkit 슬라이스
│   │   ├── services/             # API 서비스
│   │   ├── types/                # TypeScript 타입 정의
│   │   └── utils/                # 유틸리티 함수
│   ├── package.json
│   └── tsconfig.json
├── ⚙️ backend/                     # Node.js API 서버
│   ├── src/
│   │   ├── controllers/          # 요청 처리 컨트롤러
│   │   ├── routes/               # API 라우트 정의
│   │   ├── middleware/           # 미들웨어 (인증, 검증 등)
│   │   ├── database/             # 데이터베이스 연결
│   │   ├── utils/                # 유틸리티 함수
│   │   └── server.ts             # 메인 서버 파일
│   ├── package.json
│   └── tsconfig.json
├── 🗄️ database/                   # 데이터베이스
│   ├── schema.sql                # 테이블 스키마
│   └── seed.sql                  # 초기 데이터
├── 📚 docs/                       # 프로젝트 문서
│   ├── database-erd.md           # ERD 문서
│   └── development-setup.md      # 개발 환경 설정 가이드
├── 🛠️ scripts/                    # 설치/배포 스크립트
│   └── setup.sh                 # 자동 설정 스크립트
└── 📋 README.md
```

## 🚀 빠른 시작

### 🐳 Docker 방식 (권장)
```batch
# Docker로 전체 시스템 실행
docker-dev.bat

# 또는 직접 명령어
docker-compose up --build -d
```

### 📦 로컬 개발 방식
```batch
# 1. 의존성 설치
install-dependencies.bat

# 2. 전체 서버 시작
start-all.bat

# 3. 서버 중지 (필요시)
stop-all.bat
```

### 개별 서버 실행
```batch
# 백엔드만 시작
start-backend.bat

# 프론트엔드만 시작  
start-frontend.bat
```

### 자동 설치 (Linux/macOS)
```bash
# 설치 스크립트 실행
chmod +x scripts/setup.sh
./scripts/setup.sh
```

### 수동 설치

#### 필수 요구사항
- Node.js 18+
- PostgreSQL 14+
- npm 또는 yarn

#### 1단계: 의존성 설치
```bash
# Frontend 설치
cd frontend
npm install

# Backend 설치  
cd ../backend
npm install
```

#### 2단계: 환경 변수 설정
```bash
# backend/.env 파일 생성
cd backend
cp env.example .env
# .env 파일을 편집하여 데이터베이스 설정
```

#### 3단계: 데이터베이스 설정
```bash
# PostgreSQL 콘솔 접속
sudo -u postgres psql

# 데이터베이스 및 사용자 생성
CREATE DATABASE orderhub_dev;
CREATE USER orderhub_user WITH ENCRYPTED PASSWORD 'password';
GRANT ALL PRIVILEGES ON DATABASE orderhub_dev TO orderhub_user;
\q

# 스키마 및 시드 데이터 적용
psql -h localhost -U orderhub_user -d orderhub_dev -f database/schema.sql
psql -h localhost -U orderhub_user -d orderhub_dev -f database/seed.sql
```

#### 4단계: 개발 서버 실행
```bash
# Backend 서버 (포트 3002)
cd backend
npm run dev

# Frontend 서버 (포트 3003) - 새 터미널에서
cd frontend
npm start
```

### 🧪 테스트 계정
- **관리자**: admin / password123
- **직원**: staff1 / password123  
- **고객**: kim_restaurant / password123

## 📚 API 문서

- 개발 서버: http://localhost:3002/api
- API 문서: http://localhost:3002/api/docs

## 🛠️ 개발 도구 가이드

### 📦 로컬 개발용 배치파일

| 파일명 | 설명 | 용도 |
|--------|------|------|
| `install-dependencies.bat` | 백엔드/프론트엔드 의존성 설치 | 최초 설치 시 |
| `start-all.bat` | 전체 시스템 시작 | 개발 시 가장 많이 사용 |
| `start-backend.bat` | 백엔드 서버만 시작 | API 개발 시 |
| `start-frontend.bat` | 프론트엔드 서버만 시작 | UI 개발 시 |
| `stop-all.bat` | 모든 서버 중지 | 개발 완료 후 |

### 🐳 Docker 개발용 배치파일

| 파일명 | 설명 | 용도 |
|--------|------|------|
| `docker-dev.bat` | Docker 개발 환경 관리 | 컨테이너 기반 개발 |
| `docker-push.bat` | Docker Hub에 이미지 푸시 | 이미지 배포 |

### 💡 개발 워크플로우
1. **처음 사용**: `docker-dev.bat` → "1. Start all services (with build)" 선택
2. **일반 개발**: `docker-dev.bat` → "2. Start all services" 선택
3. **로컬 개발**: `install-dependencies.bat` → `start-all.bat`

## 🚀 배포 워크플로우

### 🔄 CI/CD 파이프라인
- **GitHub Actions**: 자동화된 테스트, 빌드, 배포
- **Docker Hub**: 컨테이너 이미지 저장소 (`minsub.lee@gmail.com`)
- **Railway**: 프로덕션 배포 플랫폼

### 📋 배포 단계
1. **코드 푸시** → GitHub 저장소
2. **자동 테스트** → GitHub Actions에서 실행
3. **Docker 빌드** → 이미지 생성 및 Docker Hub 푸시
4. **Railway 배포** → 프로덕션 환경 자동 배포

### 🔑 필요한 시크릿 설정 (GitHub Repository)
```
DOCKER_PASSWORD: Docker Hub 패스워드
RAILWAY_TOKEN: Railway 배포 토큰
```

### 🌐 프로덕션 URL
- **Frontend**: Railway에서 자동 생성된 URL
- **Backend API**: Railway에서 자동 생성된 URL + `/api`

## 🔗 주요 링크

- [프로젝트 문서](./docs/)
- [데이터베이스 ERD](./docs/database-erd.md)
- [API 명세서](./docs/api-specification.md)
- [Docker Hub](https://hub.docker.com/u/minsub.lee)

## 👥 프로젝트 팀

- 개발자: OrderHub Team

---

Created with ❤️ for efficient food supply chain management
