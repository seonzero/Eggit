# 🔥 긴급: 배포 로그인 오류 수정 가이드

## 문제 진단
**증상:** HTTPS 페이지에서 HTTP API 호출 시도로 인한 Mixed Content 차단

```
Mixed Content: The page at 'https://i14b107.p.ssafy.io/auth/callback?code=...' 
was loaded over HTTPS, but requested an insecure XMLHttpRequest endpoint 
'http://i14b107.p.ssafy.io/api/v1/auth/login/github?code=...'. 
This request has been blocked; the content must be served over HTTPS.
```

## 해결 방법

### 1단계: `.env.prod` 파일 확인 및 수정

EC2 서버의 프로젝트 루트 디렉토리에서:

```bash
# .env.prod 파일 생성 또는 수정
nano .env.prod
```

**중요:** `VITE_API_URL`을 **HTTPS**로 설정해야 합니다:

```bash
# ❌ 틀린 설정
VITE_API_URL=http://i14b107.p.ssafy.io/api/v1

# ✅ 올바른 설정
VITE_API_URL=https://i14b107.p.ssafy.io/api/v1
VITE_REDIRECT_URI=https://i14b107.p.ssafy.io/auth/callback
VITE_GITHUB_CLIENT_ID=your_github_client_id

# 기타 필수 환경변수들도 설정
MYSQL_ROOT_PASSWORD=your_secure_password
MYSQL_DATABASE=eggit_db
MYSQL_USER=eggit_user
MYSQL_PASSWORD=your_secure_password
DATABASE_URL=mysql+pymysql://eggit_user:your_secure_password@db:3306/eggit_db
SECRET_KEY=your_production_secret_key
ALGORITHM=HS256
GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret
REDIS_HOST=redis
REDIS_PORT=6379
```

### 2단계: 프론트엔드 재빌드

환경변수를 수정한 후에는 **반드시 프론트엔드를 다시 빌드**해야 합니다:

```bash
# 기존 컨테이너 중지 및 제거
docker-compose -f docker-compose.prod.yml down

# 프론트엔드 이미지 재빌드 (캐시 무시)
docker-compose -f docker-compose.prod.yml build --no-cache frontend

# 전체 서비스 재시작
docker-compose -f docker-compose.prod.yml up -d
```

### 3단계: 빌드 확인

빌드가 제대로 되었는지 확인:

```bash
# 빌드 로그 확인
docker-compose -f docker-compose.prod.yml logs frontend

# 프론트엔드 컨테이너 내부의 빌드 결과 확인
docker exec -it my-frontend-build-prod ls -la /dist
```

### 4단계: 브라우저에서 테스트

1. 브라우저 캐시 완전 삭제:
   - Chrome: `Ctrl + Shift + Delete` → 캐시된 이미지 및 파일 삭제
   - 또는 시크릿 모드로 테스트

2. `https://i14b107.p.ssafy.io`에 접속하여 로그인 테스트

3. 개발자 도구(F12) → Network 탭에서:
   - `/api/v1/auth/login/github` 요청이 **HTTPS**로 가는지 확인
   - Mixed Content 에러가 사라졌는지 확인

## 추가 디버깅

### 빌드된 파일에서 API URL 확인

```bash
# nginx 컨테이너에서 빌드된 JS 파일 확인
docker exec -it my-nginx-prod sh
cd /usr/share/nginx/html/assets
grep -r "i14b107.p.ssafy.io" *.js

# http:// 가 있으면 안됨, https:// 만 있어야 함
```

### nginx 로그 확인

```bash
docker-compose -f docker-compose.prod.yml logs nginx
```

### 백엔드 로그 확인

```bash
docker-compose -f docker-compose.prod.yml logs backend
```

## 왜 이 문제가 발생했나?

1. **Mixed Content 정책**: 최신 브라우저는 보안을 위해 HTTPS 페이지에서 HTTP 리소스 로드를 차단합니다.
2. **Vite 빌드 시점 환경변수**: `import.meta.env.VITE_API_URL`은 **빌드 시점**에 값이 결정되어 JS 파일에 하드코딩됩니다.
3. **잘못된 환경변수**: 빌드 시 `VITE_API_URL=http://...`로 설정되어 있었음

## 체크리스트

- [ ] `.env.prod` 파일에 `VITE_API_URL=https://...` 설정 확인
- [ ] `.env.prod` 파일에 모든 필수 환경변수 설정 확인
- [ ] `docker-compose down` 실행
- [ ] `docker-compose build --no-cache frontend` 실행
- [ ] `docker-compose up -d` 실행
- [ ] 브라우저 캐시 삭제
- [ ] 로그인 테스트 성공

## 참고 자료

- `.env.prod.example` 파일 참조
- nginx.conf는 이미 올바르게 설정되어 있음 (HTTPS 리다이렉트 포함)
