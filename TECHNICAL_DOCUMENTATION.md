# 📑 Project Technical Documentation (Eggit)

이 문서는 **Avatar**, **Friends**, **Chat** 기능 고도화 작업 및 **UI/UX 정교화**(2026-01-27)를 포함한 프로젝트의 현재 기술 상태와 구조를 정리한 문서입니다.

---

## 🏗️ 1. 프로젝트 구조 (Directory Structure)

```text
S14P11B107/
├── backend/                    # FastAPI 기반 백엔드
├── frontend/                   # Vite + React 기반 프론트엔드
│   ├── src/
│   │   ├── components/
│   │   │   ├── LeftSidePanel.jsx   # 프로필 + Analytics
│   │   │   ├── RightSidePanel.jsx  # 인텍스 탭 시스템 + Quest (2026-01-27 업데이트)
│   │   │   ├── MainCenterPanel.jsx # 아바타 룸 + 최적화된 로그 (2026-01-27 업데이트)
│   │   │   ├── ChatSidebar.jsx     # 통합된 실시간 채팅 서랍 (2026-01-27 업데이트)
│   │   │   ├── BlogCalendar.jsx    # 블로그 포스팅 날짜 달력
│   │   │   └── CommonUI.jsx        # 공통 UI 컴포넌트
│   │   └── pages/
│   │       ├── DeveloperTest.jsx   # 성향 테스트
│   │       ├── MainPage.jsx        # 메인 대시보드
│   │       └── AuthCallback.jsx    # 로딩 연출 개선 (2026-01-27 업데이트)
├── DETAILED_CODE_GUIDE.md      # 상세 구현 가이드 (2026-01-27 업데이트)
├── TECHNICAL_DOCUMENTATION.md  # 기술 문서 메인 (2026-01-27 업데이트)
└── .env                        # 환경 변수
```

---

## 🚀 2. 핵심 기능 상세

### 🥚 아바타 시스템 & 로딩 연출
- **AuthCallback 개선**: GitHub 로그인 로딩 시 아바타가 회전하는 애니메이션과 'GitHub로 로그인 중이에요' 문구로 브랜드 정체성 강화.
- **실시간 성장**: `growth_stage`에 따른 이미지 동적 로드 및 아바타 중심의 센터 패널 구성.

### 👥 친구 관리 & 블로그 점프
- **블로그 연동**: 친구 이름 옆에 상시 노출되는 **[BLOG ->]** 버튼을 통해 친구의 GitHub 블로그로 즉시 페이지 점프 지원.
- **채팅 진입**: 친구 행 전체가 클릭 영역으로 작동하여 채팅방 접근성 대폭 향상.

### 💬 실시간 채팅 (Real-time Chat)
- **메이플 스타일 인덱스**: 채팅창이 독립적으로 열리는 것이 아니라, 우측 사이드바 인덱스 시스템의 'Chat' 탭으로 통합됨.
- **WebSocket**: 실시간 메시징 유지 및 접속 상태 확인.

---

## 🎨 3. UI/UX 고도화 (2026-01-27)

### 메이플 인덱스 시스템 (RightSidePanel)
- 우측 화면 가장자리에 물리적으로 밀착된 인덱스 버튼 바 구현.
- 버튼 클릭 시 사이드바가 왼쪽으로 밀려 나오며, 버튼들도 함께 이동하는 일체형 애니메이션 적용.
- 활성 탭에 따른 버튼 배경색 하이라이트 (시각적 피드백).

### 센터 패널 최적화 (MainCenterPanel)
- **로고 고정**: 상단 중앙에 로고를 고정하여 화면의 중심축 형성.
- **로그 정돈**: `NEST_LOGGER`의 헤더 영역을 제거하고 최소화 버튼만 남겨 텍스트 가독성 극대화.
- **컴포넌트 배치**: 선물 상자와 말풍선 위치를 조정하여 요소 간 중첩 방지.

### 디자인 통일 (Rounded Design)
- 모든 패널에 `rounded-2xl` 및 `border-2`를 적용하여 부드럽고 완성도 높은 일관된 디자인 시스템 구축.

---

## 🛠️ 4. 기술 스택 (Tech Stack)

| 구분 | 기술 | 비고 |
| :--- | :--- | :--- |
| **Backend** | Python, FastAPI | 비동기 처리 및 WebSocket 지원 |
| **Frontend** | React, Vite, TailwindCSS | 빠른 빌드 및 모던 UI 구현 |
| **Animation** | CSS Keyframes, Tailwind Animate | Float, Rotate, Slide 연출 |
| **Database** | PostgreSQL, SQLAlchemy | 관계형 데이터 저장 |
| **Real-time** | WebSocket | 실시간 채팅 및 Presence |

---

## 🔗 5. 주요 API (v1) 기여

- `GET /avatar/me`: 내 아바타 및 레벨 정보 동기화
- `GET /friends`: 실시간 온라인 상태를 포함한 친구 목록 로드
- `WS /chat/ws/{id}`: 특정 친구와의 1:1 채팅 세션

---

*마지막 업데이트: 2026-01-27 (UI/UX 정교화 및 인덱스 시스템 도입 완료)*
