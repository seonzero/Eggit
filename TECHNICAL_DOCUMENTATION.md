# 📑 Project Technical Documentation (Eggit)

이 문서는 **Avatar**, **Friends**, **Chat** 기능 고도화 작업 및 **UI 리팩토링**(2026-01-26)을 포함한 프로젝트의 현재 기술 상태와 구조를 정리한 문서입니다.

---

## 🏗️ 1. 프로젝트 구조 (Directory Structure)

```text
S14P11B107/
├── backend/                    # FastAPI 기반 백엔드
│   ├── app/
│   │   ├── api/v1/
│   │   │   ├── endpoints/      
│   │   │   │   ├── avatar.py   # 아바타 생성, 조회, 성장 로직
│   │   │   │   ├── chat.py     # WebSocket 채팅 및 히스토리
│   │   │   │   └── friend.py   # 친구 요청, 수락, 삭제 로직
│   │   │   └── api.py          # 엔드포인트 라우터 통합
│   │   ├── models/             # SQLAlchemy DB 모델
│   │   └── schemas/            # Pydantic 데이터 검증 스키마
│   ├── AI_generated_seed_avatar_metas.py # 아바타 메타 데이터 시딩 스크립트
│   └── docker-compose.yml      # 통합 인프라 설정
├── frontend/                   # Vite + React 기반 프론트엔드
│   ├── src/
│   │   ├── components/
│   │   │   ├── LeftSidePanel.jsx   # 프로필 + Analytics (2026-01-26 리팩토링)
│   │   │   ├── RightSidePanel.jsx  # Quest + BlogCalendar (2026-01-26 리팩토링)
│   │   │   ├── MainCenterPanel.jsx # 아바타 룸 + 메이플 스타일 채팅 (2026-01-26 리팩토링)
│   │   │   ├── ChatSidebar.jsx     # 슬라이딩 친구 채팅 서랍 (신규)
│   │   │   ├── BlogCalendar.jsx    # 블로그 포스팅 달력 (신규)
│   │   │   ├── CommonUI.jsx        # Panel, ActionButton 공통 컴포넌트
│   │   │   └── ProtectedRoute.jsx  # 인증 기반 라우트 보호
│   │   ├── pages/
│   │   │   ├── DeveloperTest.jsx   # 성향 테스트 및 클릭형 알 깨기 연출
│   │   │   ├── MainPage.jsx        # 메인 대시보드
│   │   │   └── AuthCallback.jsx    # OAuth 로그인 처리
│   │   └── store/                  # Zustand 상태 관리
│   └── vite.config.js
├── docs/                       # 프로젝트 문서 (2026-01-26 추가)
│   ├── UI_REFACTORING_SUMMARY.md
│   ├── DETAILED_CODE_GUIDE_LeftPanel.md
│   ├── DETAILED_CODE_GUIDE_CenterPanel.md
│   └── DETAILED_CODE_GUIDE_NewComponents.md
└── .env                        # 환경 변수 (VITE_API_URL 등)
```

---

## 🚀 2. 핵심 기능 상세

### 🥚 아바타 시스템 (Avatar & Developer Test)
- **성향 테스트**: 20개의 문항을 통해 8가지 개발자 성향(match_type) 결정.
- **인터랙티브 알 깨기**: 신규 유저가 테스트 완료 시, 화면의 알을 **직접 클릭**해야 아바타가 부화하도록 UX 개선.
- **실시간 렌더링**: `growth_stage`(EGG -> CHILD -> ADULT)와 `match_type`을 조합하여 동적으로 이미지 로드.
- **자동 시딩**: 백엔드 시작 시 `AvatarMeta` 테이블에 8종의 성향 데이터 자동 주입.
- **아바타 이름 시스템**: 성장 단계별 접두사 (EGG: 기본, CHILD: "귀여운", ADULT: "멋진") + 동물 이름 (토끼, 고양이 등)

### 👥 친구 관리 (Friend Management)
- **편집 모드 (Edit Mode)**: 실수 방지를 위해 '편집' 버튼 클릭 시에만 삭제/추가 버튼 활성화.
- **친구 요청**: 사용자 이름 기반 친구 요청 발송 및 받은 요청 수락/거절.
- **친구 삭제**: 친구 목록에서 개별 친구 삭제 지원 (friendship_id 기반).
- **보낸 요청 관리**: 내가 보낸 요청 목록 확인 및 취소 기능.

### 💬 실시간 채팅 (Real-time Chat)
- **WebSocket 프로토콜**: `ws://` 연결을 통해 지연 없는 실시간 메시지 송수신.
- **채팅 히스토리**: 대화방 진입 시 이전 메시지 내역 자동 로드.
- **자동 스크롤**: 새 메시지 수신 시 최하단으로 부드러운 스크롤 이동.
- **슬라이딩 서랍 UI**: 우측에서 슬라이드되는 ChatSidebar 컴포넌트로 구현

---

## 🎨 3. UI 리팩토링 (2026-01-26)

### 패널 재배치
- **LeftSidePanel**: 채팅 제거 → 프로필 + Analytics (커밋/포스트 통계, 활동 히트맵)
- **RightSidePanel**: Analytics 제거 → Quest Board + BlogCalendar
- **MainCenterPanel**: 2단 분할 제거 → 전체 아바타 룸 + 메이플스토리 스타일 채팅 오버레이

### 신규 컴포넌트
1. **ChatSidebar**: 
   - 서랍식 슬라이딩 UI (우측에서 열림)
   - 배경 블러 없음 (뒤 화면 선명)
   - 강한 그림자 효과
   
2. **BlogCalendar**: 
   - 블로그 포스팅 날짜 달력 표시
   - 연속 포스팅 시 점→선 연결
   - 여러 블로그는 색상별 구분
   - 호버 시 URL 툴팁

### 메이플스토리 스타일 채팅
- 반투명 검은색 배경 (`bg-black/70 backdrop-blur-sm`)
- 최소화/최대화 토글 버튼
- 최소화 시: 최신 메시지 1개만 표시
- Quest 기반 활동 로그 (완료/미완료/인사 메시지)

---

## 🛠️ 4. 기술 스택 (Tech Stack)

| 구분 | 기술 | 비고 |
| :--- | :--- | :--- |
| **Backend** | Python, FastAPI | 비동기 처리 및 WebSocket 지원 |
| **Frontend** | React, Vite, TailwindCSS | 빠른 빌드 및 모던 UI 구현 |
| **Database** | PostgreSQL, SQLAlchemy | 관계형 데이터 저장 및 ORM |
| **Real-time** | WebSocket | 실시간 채팅 구현 |
| **DevOps** | Docker, Docker-compose | 컨테이너 기반 일관된 개발 환경 |
| **Auth** | JWT (Bearer Token) | `access_token` 키 명칭 통일 |

---

## 🔗 5. API 엔드포인트 요약 (v1)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/avatar/me` | 내 아바타 정보 및 성향 조회 |
| `POST` | `/avatar/` | 신규 아바타 생성 (match_type 포함) |
| `GET` | `/friends` | 내 친구 목록 조회 |
| `POST` | `/friends/request` | 친구 요청 보내기 |
| `PUT` | `/friends/{id}/accept` | 친구 요청 수락 |
| `DELETE` | `/friends/{id}/reject` | 친구 요청 거절 |
| `DELETE` | `/friends/{user_id}` | 친구 삭제 (목록에서 제거) |
| `GET` | `/chat/history/{id}` | 특정 친구와의 대화 내역 조회 |
| `WS` | `/chat/ws/{id}` | 실시간 채팅 WebSocket 연결 |
| `GET` | `/analytics` | 커밋/포스트 통계 (더미 데이터) |
| `GET` | `/activity` | 활동 히트맵 데이터 (더미 데이터) |

---

## 📝 6. 향후 작업 권장 사항

1. **백엔드 API 구현**: Analytics, Activity, Blog Posts API 실제 구현
2. **아바타 애니메이션**: CSS Keyframes로 아바타 자동 이동 구현
3. **GitHub 프로필 합성**: 프로필 사진 + 아바타 이미지 Canvas 합성
4. **알림 시스템**: 친구 요청 수락 시 실시간 알림
5. **Zustand 연동**: 친구/채팅 정보를 Global Store로 최적화

---

## 📚 참고 문서

- [UI Refactoring Summary](docs/UI_REFACTORING_SUMMARY.md)
- [LeftPanel 상세 가이드](docs/DETAILED_CODE_GUIDE_LeftPanel.md)
- [CenterPanel 상세 가이드](docs/DETAILED_CODE_GUIDE_CenterPanel.md)
- [신규 컴포넌트 가이드](docs/DETAILED_CODE_GUIDE_NewComponents.md)

---

*마지막 업데이트: 2026-01-26*
