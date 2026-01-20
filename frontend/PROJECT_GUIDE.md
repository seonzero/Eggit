# 🥚 EGGIT 프로젝트 개발 가이드

이 문서는 eggit 프로젝트의 프론트엔드 구조, 기술 스택, 그리고 컴포넌트 설계 방식을 설명하여 개발자가 독립적으로 프로젝트를 파악하고 개발할 수 있도록 돕습니다.

---

## 1. 📂 프로젝트 구조 (Project Structure)

현재 구현된 최신 파일 구조입니다.

```bash
frontend/
├── index.html                 # 웹페이지 진입점
├── .env                       # 환경 변수 (API URL, GitHub Client ID 등)
├── vite.config.js             # Vite 설정
├── src/
│   ├── main.jsx               # React 앱의 시작점
│   ├── App.jsx                # 라우팅(Routing) 설정
│   ├── index.css              # 전역 스타일 (Tailwind CSS)
│   │
│   ├── pages/                 # 페이지 단위 컴포넌트
│   │   ├── MainPage.jsx       # 메인 대시보드 (인증 보호)
│   │   ├── LoginPage.jsx      # GitHub OAuth 로그인
│   │   ├── AuthCallback.jsx   # 로그인 콜백 처리
│   │   ├── DeveloperTest.jsx  # 개발자 성향 테스트 (9문항)
│   │   ├── BlogCreateGuide.jsx # 블로그 생성 가이드
│   │   └── BlogPostEditor.jsx  # 블로그 포스팅 에디터
│   │
│   ├── components/            # UI 컴포넌트 모음
│   │   ├── CommonUI.jsx       # 공통 UI (Panel, ActionButton)
│   │   ├── LeftSidePanel.jsx  # 좌측 패널 (로고 + 프로필 + 채팅)
│   │   ├── MainCenterPanel.jsx # 중앙 패널 (캐릭터 룸)
│   │   └── RightSidePanel.jsx # 우측 패널 (유틸 버튼 + 퀘스트 + 통계)
│   │
│   ├── store/                 # 상태 관리
│   │   └── useUserStore.js    # Zustand 스토어 (전역 유저 데이터)
│   │
│   └── data/                  # Mock 데이터
│       └── mockData.js        # 초기 개발용 더미 데이터
```

---

## 2. 🔑 인증 시스템 (Authentication)

현재 **프로토타입 모드**로 동작 중입니다.

### 1) 현재 동작 방식 (백엔드 없을 때)
1. 사용자가 `LoginPage`에서 "GitHub로 로그인" 클릭
2. GitHub 인증 페이지 승인 후 `AuthCallback`으로 복귀
3. **백엔드 API 호출이 실패하더라도 임시 토큰 발급**
4. `hasCompletedTest` 확인:
   - ❌ 안 했으면 → `/test` (개발자 성향 테스트)
   - ✅ 했으면 → `/` (메인 대시보드)

### 2) 백엔드 연동 시 수정할 점
- **`src/pages/AuthCallback.jsx`**: `catch` 블록의 강제 통과 로직 제거
- **`src/pages/MainPage.jsx`**: `catch` 블록의 더미 데이터 설정 로직 제거

---

## 3. 🎯 라우팅 설계 (Routes)

| 경로 | 페이지 | 설명 |
|------|--------|------|
| `/` | MainPage | 메인 대시보드 (인증 필요) |
| `/login` | LoginPage | GitHub 로그인 |
| `/auth/callback` | AuthCallback | OAuth 콜백 처리 |
| `/test` | DeveloperTest | 성향 테스트 (최초 1회) |
| `/blog/create-guide` | BlogCreateGuide | 블로그 생성 가이드 |
| `/blog/post` | BlogPostEditor | 블로그 포스팅 작성 |

---

## 4. 🧩 컴포넌트 설계

### MainPage.jsx (3분할 Grid 레이아웃)
```jsx
<div className="grid grid-cols-12 gap-4 h-full">
  {/* 좌측 (25%): 로고 + 프로필 + 채팅 */}
  <div className="col-span-3"> <LeftSidePanel /> </div>

  {/* 중앙 (50%): 캐릭터 룸 */}
  <div className="col-span-6"> <MainCenterPanel /> </div>

  {/* 우측 (25%): 유틸 + 퀘스트 + 통계 */}
  <div className="col-span-3"> <RightSidePanel /> </div>
</div>
```

### LeftSidePanel 주요 기능
1. **로고**: 상단에 EGGIT 로고 표시
2. **프로필**: GitHub 정보 + 레벨 표시
3. **블로그 액션**:
   - "생성" → `/blog/create-guide` 이동
   - "글쓰기" → `/blog/post` 이동
   - "내 블로그" → `username.github.io` 새 탭에서 열기
4. **채팅**: 친구 목록 + 채팅방 (최소화 가능)

### RightSidePanel 주요 기능
1. **유틸 버튼** (상단):
   - 알림, 설정, 피드백
   - **성향 테스트** → `/test` 이동
2. **퀘스트 보드**: 일일 미션 목록
3. **통계**: 커밋 수, 포스트 수, 활동 그래프

---

## 5. 🚀 개발 팁

### 프로토타입 테스트 방법
**신규 유저 시나리오**:
```javascript
localStorage.clear(); // 브라우저 콘솔
// 그리고 /login 접속
```

**기존 유저 시나리오**:
```javascript
localStorage.setItem('hasCompletedTest', 'true');
localStorage.setItem('token', 'prototype-temp-token');
// 그리고 / 접속
```

### 추후 작업 예정
- 블로그 생성/포스팅 페이지 디자인 적용
- 패널 크기 조절 기능 (CSS resize 또는 다른 라이브러리)
- 백엔드 API 연동
- 실제 캐릭터 에셋 적용
