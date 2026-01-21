# API 연동 가이드 (API Integration Guide)

이 문서는 프론트엔드(`React`)와 백엔드 API 간의 데이터 연동을 위한 상세 명세 및 가이드입니다. 
모든 요청에는 `Authorization: Bearer <token>` 헤더가 필요합니다.

---

## 🔒 Authentication (인증)

### 1. 사용자 로그인/정보
- **GET** `/api/user/me`: 현재 로그인한 사용자 정보 (LeftSidePanel)
- **GET** `/api/avatar`: 메인 캐릭터 상태 정보 (MainCenterPanel)
    - **응답**: `level`, `exp`, `statusMessage` ('기분 좋음' 등)

---

## 📜 Blog & Posts (블로그 및 포스팅)

### 2. 블로그 생성 확인 및 생성
- **GET** `/api/blog/check`: 사용자의 블로그 존재 여부 확인 (BlogCreationPage)
- **POST** `/api/blog/create`: 새 블로그 생성
    - **Body**: `{ repositoryUrl, themeColor, title, description }`

### 3. 마크다운 포스팅
- **POST** `/api/posts`: 글 발행 (BlogPostingPage)
    - **Body**: `{ title, content (markdown), tags, category }`
    - **Editor**: 에디터에서 작성된 `markdownContent` 상태를 그대로 전송.

### 4. AI Assistant
- **POST** `/api/ai/generate`: AI 글감 추천 및 자동 완성
    - **Body**: `{ prompt, context }`
    - **응답**: `{ generatedText }` -> 에디터 커서 위치에 삽입.

---

## 🤝 Social & Chat (소셜 및 채팅)

### 5. 친구 목록 및 상태
- **GET** `/api/friends`: 친구 목록 불러오기 (LeftSidePanel)
    - **응답**: `[{ id, username, status: 'online' | 'offline', avatarUrl }]`

### 6. 채팅 메시지
- **GET** `/api/chat/{friendId}/messages`: 특정 친구와의 채팅 내역 로드
    - **Pagination**: 무한 스크롤 구현 시 `page`, `limit` 파라미터 활용 권장.
- **POST** `/api/chat/send`: 메시지 전송
    - **Body**: `{ friendId, text }`
    - **UI**: 메시지 전송 성공 시 `setMessages`로 로컬 상태 즉시 업데이트 (Optimistic UI).

---

## 📊 Analytics & Quests (통계 및 퀘스트)

### 7. 활동 내역
- **GET** `/api/analytics`: 커밋 수, 포스팅 수 등의 통계 (RightSidePanel)
- **GET** `/api/activity`: 잔디 심기(히트맵) 데이터 (`level: 0~4`)

### 8. 퀘스트 보드
- **GET** `/api/quests`: 일일 퀘스트 목록
- **POST** `/api/quests/{questId}/complete`: 퀘스트 완료 처리 (백엔드 검증 후)
    - **참고**: 현재 UI는 완료된 퀘스트를 '체크 아이콘'과 '초록색 배경'으로 시각화합니다.

---

## ⚠️ 연동 시 주의사항 (Developer Notes)

1.  **환경 변수**: API Base URL은 반드시 `.env` 파일의 `VITE_API_URL`을 사용하세요.
2.  **CORS**: 백엔드에서 프론트엔드 도메인(`http://localhost:5173`) 허용 설정 필수.
3.  **에러 처리**: 401 (Unauthorized) 발생 시 로그인 페이지로 리다이렉트 처리 로직을 `axios` 인터셉터에 추가하는 것을 권장합니다.
4.  **이미지 처리**: 로고(`src/assets/images/TitleLogo.png`) 외의 사용자 업로드 이미지(프로필, 포스팅 내 이미지)는 AWS S3 또는 별도 CDN URL을 반환받아 렌더링해야 합니다.
