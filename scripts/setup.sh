#!/bin/bash

# OrderHub 개발 환경 설정 스크립트
echo "🚀 OrderHub 개발 환경을 설정합니다..."

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 에러 핸들링
set -e

print_step() {
    echo -e "${BLUE}📋 $1${NC}"
}

print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Node.js 버전 확인
print_step "Node.js 버전 확인 중..."
if ! command -v node &> /dev/null; then
    print_error "Node.js가 설치되지 않았습니다. https://nodejs.org에서 설치해주세요."
    exit 1
fi

node_version=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ $node_version -lt 18 ]; then
    print_error "Node.js 18 이상이 필요합니다. 현재 버전: $(node -v)"
    exit 1
fi
print_success "Node.js $(node -v) 확인됨"

# PostgreSQL 확인
print_step "PostgreSQL 설치 확인 중..."
if ! command -v psql &> /dev/null; then
    print_warning "PostgreSQL이 설치되지 않았습니다."
    echo "Ubuntu/Debian: sudo apt install postgresql postgresql-contrib"
    echo "macOS: brew install postgresql"
    echo "Windows: https://www.postgresql.org/download/windows/"
    read -p "PostgreSQL을 설치한 후 계속하려면 Enter를 누르세요..."
fi

# 프로젝트 루트 디렉토리 확인
if [ ! -f "package.json" ] && [ ! -d "frontend" ] && [ ! -d "backend" ]; then
    print_error "OrderHub 프로젝트 루트 디렉토리에서 실행해주세요."
    exit 1
fi

# Frontend 의존성 설치
print_step "Frontend 의존성 설치 중..."
cd frontend
if [ ! -f "package.json" ]; then
    print_error "frontend/package.json을 찾을 수 없습니다."
    exit 1
fi
npm install
print_success "Frontend 의존성 설치 완료"
cd ..

# Backend 의존성 설치
print_step "Backend 의존성 설치 중..."
cd backend
if [ ! -f "package.json" ]; then
    print_error "backend/package.json을 찾을 수 없습니다."
    exit 1
fi
npm install
print_success "Backend 의존성 설치 완료"
cd ..

# 환경 변수 파일 생성
print_step "환경 변수 파일 설정 중..."
if [ ! -f "backend/.env" ]; then
    if [ -f "backend/env.example" ]; then
        cp backend/env.example backend/.env
        print_success ".env 파일이 생성되었습니다."
        print_warning "backend/.env 파일을 편집하여 데이터베이스 설정을 확인해주세요."
    else
        print_error "backend/env.example 파일을 찾을 수 없습니다."
    fi
else
    print_success ".env 파일이 이미 존재합니다."
fi

# 데이터베이스 설정 가이드
print_step "데이터베이스 설정 가이드"
echo "PostgreSQL 데이터베이스를 설정하려면 다음 명령어를 실행하세요:"
echo ""
echo "1. PostgreSQL 콘솔 접속:"
echo "   sudo -u postgres psql"
echo ""
echo "2. 데이터베이스 및 사용자 생성:"
echo "   CREATE DATABASE orderhub_dev;"
echo "   CREATE USER orderhub_user WITH ENCRYPTED PASSWORD 'password';"
echo "   GRANT ALL PRIVILEGES ON DATABASE orderhub_dev TO orderhub_user;"
echo "   \\q"
echo ""
echo "3. 스키마 적용:"
echo "   psql -h localhost -U orderhub_user -d orderhub_dev -f database/schema.sql"
echo ""
echo "4. 시드 데이터 적용:"
echo "   psql -h localhost -U orderhub_user -d orderhub_dev -f database/seed.sql"
echo ""

# 실행 가이드
print_step "개발 서버 실행 가이드"
echo "모든 설정이 완료되면 다음 명령어로 개발 서버를 실행하세요:"
echo ""
echo "Backend 서버 (터미널 1):"
echo "   cd backend && npm run dev"
echo ""
echo "Frontend 서버 (터미널 2):"
echo "   cd frontend && npm start"
echo ""
echo "접속 주소:"
echo "   Frontend: http://localhost:3000"
echo "   Backend API: http://localhost:3001/api"
echo ""

# 테스트 계정 안내
print_step "테스트 계정 정보"
echo "로그인 테스트를 위한 계정:"
echo "   관리자: admin / password123"
echo "   직원: staff1 / password123"  
echo "   고객: kim_restaurant / password123"
echo ""

print_success "🎉 OrderHub 개발 환경 설정이 완료되었습니다!"
print_warning "데이터베이스 설정을 완료한 후 개발 서버를 실행해주세요."

echo ""
echo "📚 자세한 설정 가이드: docs/development-setup.md"
echo "🐛 문제가 발생하면 GitHub Issues에 문의해주세요."
