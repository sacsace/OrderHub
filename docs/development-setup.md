# OrderHub 개발 환경 설정 가이드

이 문서는 OrderHub 프로젝트의 개발 환경을 설정하는 방법을 안내합니다.

## 📋 사전 요구사항

### 필수 소프트웨어
- **Node.js 18+** (https://nodejs.org/)
- **PostgreSQL 14+** (https://www.postgresql.org/)
- **Git** (https://git-scm.com/)

### 권장 도구
- **VSCode** (IDE)
- **Postman** (API 테스트)
- **DBeaver** (데이터베이스 클라이언트)

## 🚀 설치 및 실행

### 1단계: 저장소 클론 및 의존성 설치

```bash
# 프로젝트 클론
git clone <repository-url>
cd OrderHub

# Frontend 의존성 설치
cd frontend
npm install

# Backend 의존성 설치
cd ../backend
npm install
```

### 2단계: PostgreSQL 데이터베이스 설정

```bash
# PostgreSQL 설치 (Ubuntu/Debian 예시)
sudo apt update
sudo apt install postgresql postgresql-contrib

# PostgreSQL 서비스 시작
sudo systemctl start postgresql
sudo systemctl enable postgresql

# 데이터베이스 및 사용자 생성
sudo -u postgres psql

# PostgreSQL 콘솔에서 실행:
CREATE DATABASE orderhub_dev;
CREATE USER orderhub_user WITH ENCRYPTED PASSWORD 'password';
GRANT ALL PRIVILEGES ON DATABASE orderhub_dev TO orderhub_user;
\q
```

### 3단계: 환경 변수 설정

```bash
# Backend 환경 변수 파일 생성
cd backend
cp env.example .env

# .env 파일 편집 (필요에 따라 수정)
nano .env
```

**.env 파일 예시:**
```env
NODE_ENV=development
PORT=3001
API_PREFIX=/api

DB_HOST=localhost
DB_PORT=5432
DB_NAME=orderhub_dev
DB_USER=orderhub_user
DB_PASSWORD=password

JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d

CORS_ORIGIN=http://localhost:3000
```

### 4단계: 데이터베이스 스키마 및 시드 데이터 적용

```bash
# Backend 디렉토리에서 실행
cd backend

# 스키마 적용
psql -h localhost -U orderhub_user -d orderhub_dev -f ../database/schema.sql

# 시드 데이터 적용
psql -h localhost -U orderhub_user -d orderhub_dev -f ../database/seed.sql
```

### 5단계: 개발 서버 실행

```bash
# 터미널 1: Backend 서버 실행
cd backend
npm run dev

# 터미널 2: Frontend 서버 실행
cd frontend
npm start
```

## 🌐 접속 정보

개발 서버가 정상적으로 실행되면 다음 주소로 접속할 수 있습니다:

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001/api
- **API Health Check**: http://localhost:3001/health
- **API 문서**: http://localhost:3001/api/docs

## 👤 테스트 계정

시드 데이터에 포함된 테스트 계정으로 로그인할 수 있습니다:

### 관리자 계정
- **사용자명**: admin
- **비밀번호**: password123
- **역할**: 관리자 (전체 기능 접근)

### 내부 직원 계정
- **사용자명**: staff1
- **비밀번호**: password123
- **역할**: 직원 (주문 관리, 대시보드)

### 고객 계정
- **사용자명**: kim_restaurant
- **비밀번호**: password123
- **역할**: 고객 (맛있는 식당)

## 🛠️ 개발 도구 및 명령어

### Frontend 명령어
```bash
cd frontend

# 개발 서버 시작
npm start

# 빌드
npm run build

# 테스트 실행
npm test

# 린트 검사
npm run lint

# 린트 자동 수정
npm run lint:fix

# 코드 포맷팅
npm run format
```

### Backend 명령어
```bash
cd backend

# 개발 서버 시작 (nodemon)
npm run dev

# 프로덕션 빌드
npm run build

# 프로덕션 서버 시작
npm start

# 테스트 실행
npm test

# 린트 검사
npm run lint

# 린트 자동 수정
npm run lint:fix
```

## 📊 데이터베이스 관리

### 스키마 재적용
```bash
# 주의: 기존 데이터가 삭제됩니다!
cd database
psql -h localhost -U orderhub_user -d orderhub_dev -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
psql -h localhost -U orderhub_user -d orderhub_dev -f schema.sql
psql -h localhost -U orderhub_user -d orderhub_dev -f seed.sql
```

### 데이터베이스 백업
```bash
pg_dump -h localhost -U orderhub_user orderhub_dev > backup.sql
```

### 데이터베이스 복원
```bash
psql -h localhost -U orderhub_user -d orderhub_dev < backup.sql
```

## 🐛 트러블슈팅

### 일반적인 문제들

**1. PostgreSQL 연결 오류**
```
Error: connect ECONNREFUSED 127.0.0.1:5432
```
- PostgreSQL 서비스가 실행 중인지 확인
- `.env` 파일의 데이터베이스 설정 확인

**2. JWT 관련 오류**
```
Error: JWT_SECRET이 설정되지 않았습니다.
```
- `.env` 파일에 `JWT_SECRET` 설정 확인

**3. CORS 오류**
```
Access to XMLHttpRequest at 'http://localhost:3001/api/...' from origin 'http://localhost:3000' has been blocked by CORS policy
```
- Backend `.env` 파일의 `CORS_ORIGIN` 설정 확인

**4. 포트 충돌**
```
Error: listen EADDRINUSE: address already in use :::3000
```
- 해당 포트를 사용하는 프로세스 종료
- 또는 다른 포트 사용

### 로그 확인

**Backend 로그**
```bash
cd backend
npm run dev
# 콘솔에서 실시간 로그 확인
```

**Frontend 로그**
```bash
cd frontend
npm start
# 브라우저 개발자 도구 콘솔 확인
```

## 📝 개발 가이드라인

### 코드 스타일
- TypeScript 사용
- ESLint + Prettier 설정 준수
- 함수형 컴포넌트 및 Hooks 사용
- Redux Toolkit 패턴 준수

### Git 워크플로
```bash
# 새 기능 개발
git checkout -b feature/새기능명
git add .
git commit -m "feat: 새 기능 추가"
git push origin feature/새기능명
```

### API 테스트
Postman이나 Thunder Client를 사용하여 API 엔드포인트를 테스트할 수 있습니다:
- Base URL: `http://localhost:3001/api`
- Authorization: Bearer 토큰 사용

## 🔧 추가 설정

### VSCode 권장 확장
- ES7+ React/Redux/React-Native snippets
- Prettier - Code formatter
- ESLint
- Auto Rename Tag
- Bracket Pair Colorizer 2
- Thunder Client (API 테스트)

### 디버깅 설정
VSCode에서 디버깅을 위한 `launch.json` 설정:
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Launch Backend",
      "type": "node",
      "request": "launch",
      "program": "${workspaceFolder}/backend/src/server.ts",
      "env": {
        "NODE_ENV": "development"
      },
      "runtimeArgs": ["-r", "ts-node/register"],
      "restart": true,
      "console": "integratedTerminal"
    }
  ]
}
```

---

문제가 발생하거나 추가 도움이 필요한 경우, 프로젝트 README나 팀에 문의하세요.
