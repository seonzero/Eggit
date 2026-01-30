# 🍪 HttpOnly 쿠키 인증 완전 전환

## ✅ 작업 완료 내역

### 🔧 백엔드 수정

#### 1. **auth.py** - 로그인 & 로그아웃
```python
# 로그인 시 쿠키 설정
response.set_cookie(
    key="access_token",
    value=access_token,
    httponly=True,   # JavaScript 접근 차단 (XSS 방지)
    secure=False,    # 개발: False, 프로덕션: True
    samesite="lax",  # CSRF 방지
    max_age=60 * 60 * 24 * 30  # 30일
)

# 로그아웃 엔드포인트 추가
@router.post("/logout")
async def logout(response: Response):
    response.delete_cookie(...)
```

#### 2. **deps.py** - 쿠키 인증 지원
```python
# Authorization 헤더 우선, 없으면 쿠키에서 찾기
token = None
if credentials:
    token = credentials.credentials
else:
    token = request.cookies.get("access_token")
```

#### 3. **main.py** - CORS 설정
```python
# 이미 올바르게 설정됨 ✅
allow_credentials=True
allow_origins=[정확한 URL들]  # 와일드카드 X
```

#### 4. **presence.py** - WebSocket 쿠키 지원
```python
# 쿼리 파라미터 우선, 없으면 쿠키에서
if not token:
    token = websocket.cookies.get("access_token")
```

---

### 🎨 프론트엔드 수정

#### 1. **apiClient.js** - withCredentials
```javascript
const apiClient = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    withCredentials: true,  // 쿠키 자동 전송
});
```

#### 2. **AuthCallback.jsx** - 로그인
```javascript
// 쿠키는 백엔드가 자동 설정
// 호환성을 위해 auth store에도 저장
axios.post('/auth/login/github', null, {
    withCredentials: true
});
```

#### 3. **RightSidePanel.jsx** - 로그아웃
```javascript
// 백엔드 로그아웃 API 호출 (쿠키 만료)
await axios.post('/auth/logout', {}, {
    withCredentials: true
});
useAuthStore.getState().logout();
```

---

## 🔐 보안 개선 효과

### Before (localStorage)
```javascript
// ❌ XSS 공격 취약
const token = localStorage.getItem('access_token');
```

### After (HttpOnly Cookie)
```javascript
// ✅ JavaScript로 접근 불가
// 브라우저가 자동으로 쿠키 관리
axios.get('/api/endpoint');  // 쿠키 자동 전송
```

---

## 📊 완전한 보안 계층

| 보안 요소 | 설정 | 효과 |
|---------|------|------|
| **httponly=True** | ✅ | XSS 공격 차단 (JavaScript 접근 불가) |
| **samesite="lax"** | ✅ | CSRF 공격 방지 |
| **secure=False** | 🟡 | 개발 환경용 (프로덕션: True) |
| **allow_credentials** | ✅ | CORS 쿠키 전송 허용 |
| **명시적 origins** | ✅ | 와일드카드 사용 안 함 |

---

## 🔄 인증 흐름

### 1. 로그인
```
User → GitHub OAuth → Backend
       ↓
Backend: Set-Cookie: access_token=xxx; HttpOnly
       ↓
Frontend: 쿠키 자동 저장 (브라우저)
```

### 2. API 요청
```
Frontend: axios.get('/users/me')
       ↓
Browser: 자동으로 쿠키 첨부
       ↓
Backend: 쿠키에서 토큰 추출 → 인증
```

### 3. 로그아웃
```
Frontend: axios.post('/auth/logout')
       ↓
Backend: Set-Cookie: access_token=; Max-Age=0
       ↓
Browser: 쿠키 삭제
```

---

## 🔧 개발/테스트 방법

### 백엔드 재시작
```bash
docker-compose down
docker-compose up -d
```

### 프론트엔드 재시작
```bash
cd frontend
npm run dev
```

### 쿠키 확인 (브라우저 DevTools)
```
Application → Cookies → http://localhost:5173
- access_token (HttpOnly ✓)
```

---

## ⚠️ 주의사항

### 1. **기존 토큰 정리**
```javascript
// 기존 localStorage 토큰 제거
localStorage.removeItem('access_token');
```

### 2. **프로덕션 설정**
```python
# auth.py
response.set_cookie(
    secure=True,  # HTTPS 필수
    ...
)
```

### 3. **CORS 도메인**
```python
# main.py - 프로덕션 도메인 추가
origins = [
    "https://your-production-domain.com"
]
```

---

## 🎯 다음 단계 (선택)

1. **Refresh Token 구현**
   - Access Token: 15분
   - Refresh Token: 7일

2. **토큰 자동 갱신**
   - 401 에러 시 자동 갱신

3. **CSRF 토큰 추가**
   - POST/PUT/DELETE에 CSRF 검증

---

## ✅ 체크리스트

- [x] 백엔드: 로그인 시 쿠키 설정
- [x] 백엔드: 로그아웃 엔드포인트 추가
- [x] 백엔드: 쿠키에서 토큰 읽기
- [x] 백엔드: CORS credentials 설정
- [x] 백엔드: WebSocket 쿠키 지원
- [x] 프론트: withCredentials 설정
- [x] 프론트: 로그인 쿠키 수신
- [x] 프론트: 로그아웃 API 호출
- [x] 프론트: 회원탈퇴 함수 확인

---

## 🐛 문제 해결

### "쿠키가 전송되지 않아요"
```javascript
// axios에 withCredentials 추가했는지 확인
axios.post('/api', data, { withCredentials: true });
```

### "CORS 에러 발생"
```python
# main.py
allow_credentials=True
allow_origins=["http://localhost:5173"]  # 정확한 URL
```

### "401 Unauthorized"
```
1. 쿠키 확인 (DevTools → Application)
2. 백엔드 로그 확인
3. 토큰 만료 여부 확인
```

---

## 📞 회원탈퇴 기능

**원래 있던 기능**: ❌ 아니오  
**이번에 새로 추가**: ✅ 예

```javascript
// 새로 추가된 함수
const handleDeleteAccount = async () => {
    await axios.delete('/users/me');
    useAuthStore.getState().logout();
};
```

---

완료! 🎉
