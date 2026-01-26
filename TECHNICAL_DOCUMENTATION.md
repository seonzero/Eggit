# 📑 Project Technical Documentation (Eggit)

이 문서는 **Avatar**, **Friends**, **Chat** 기능 고도화 작업을 포함한 프로젝트의 현재 기술 상태와 구조를 정리한 문서입니다.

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
│   │   │   ├── LeftSidePanel.jsx   # 친구 목록(편집 모드), WebSocket 채팅 UI
│   │   │   ├── MainCenterPanel.jsx # 아바타 실시간 렌더링
│   │   │   └── ProtectedRoute.jsx  # 인증 기반 라우트 보호
│   │   ├── pages/
│   │   │   ├── DeveloperTest.jsx   # 성향 테스트 및 클릭형 알 깨기 연출
│   │   │   ├── MainPage.jsx        # 메인 대시보드
│   │   │   └── AuthCallback.jsx    # OAuth 로그인 처리 (access_token 통일)
│   │   └── store/                  # Zustand 상태 관리
│   └── vite.config.js
└── .env                        # 환경 변수 (VITE_API_URL 등)
```

---

## 🚀 2. 핵심 기능 상세

### 🥚 아바타 시스템 (Avatar & Developer Test)
- **성향 테스트**: 20개의 문항을 통해 8가지 개발자 성향(match_type) 결정.
- **인터랙티브 알 깨기**: 신규 유저가 테스트 완료 시, 화면의 알을 **직접 클릭**해야 아바타가 부화하도록 UX 개선.
- **실시간 렌더링**: `growth_stage`(EGG -> CHILD -> ADULT)와 `match_type`을 조합하여 동적으로 이미지 로드.
- **자동 시딩**: 백엔드 시작 시 `AvatarMeta` 테이블에 8종의 성향 데이터 자동 주입.

### 👥 친구 관리 (Friend Management)
- **편집 모드 (Edit Mode)**: 실수 방지를 위해 '편집' 버튼 클릭 시에만 삭제/추가 버튼 활성화.
- **친구 요청**: 사용자 이름 기반 친구 요청 발송 및 받은 요청 수락/거절.
- **친구 삭제**: 친구 목록에서 개별 친구 삭제 지원 (friendship_id 기반).
- **보낸 요청 관리**: (UI 구현 완료) 내가 보낸 요청 목록 확인 및 취소 기능.

### 💬 실시간 채팅 (Real-time Chat)
- **WebSocket 프로토콜**: `ws://` 연결을 통해 지연 없는 실시간 메시지 송수신.
- **채팅 히스토리**: 대화방 진입 시 이전 메시지 내역 자동 로드.
- **자동 스크롤**: 새 메시지 수신 시 최하단으로 부드러운 스크롤 이동.

---

## 🛠️ 3. 기술 스택 (Tech Stack)

| 구분 | 기술 | 비고 |
| :--- | :--- | :--- |
| **Backend** | Python, FastAPI | 비동기 처리 및 WebSocket 지원 |
| **Frontend** | React, Vite, TailwindCSS | 빠른 빌드 및 모던 UI 구현 |
| **Database** | PostgreSQL, SQLAlchemy | 관계형 데이터 저장 및 ORM |
| **Real-time** | WebSocket | 실시간 채팅 구현 |
| **DevOps** | Docker, Docker-compose | 컨테이너 기반 일관된 개발 환경 |
| **Auth** | JWT (Bearer Token) | `access_token` 키 명칭 통일 |

---

## 🔗 4. API 엔드포인트 요약 (v1)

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

---

## 📝 5. 향후 작업 권장 사항
1. **백엔드 전용 API 추가**: 현재 친구 삭제 및 취소 시 `/reject`를 임시로 사용 중이므로, 명확한 `DELETE /friends/{id}` 및 `DELETE /friends/cancel` API 구현 권장.
2. **알림 시스템**: 친구 요청 수락 시 실시간 알림 기능 추가.
3. **Zustand 연동**: 현재 로컬 상태로 관리되는 친구/채팅 정보를 Global Store로 이전하여 최적화.

---
*마지막 업데이트: 2026-01-23*
