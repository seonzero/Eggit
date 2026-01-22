# EGGIT 프로젝트 가이드

## 1. 프로젝트 개요
**EGGIT**은 개발자를 위한 성장형 블로그 플랫폼입니다. 개발자의 활동(커밋, 포스팅, 퀘스트)을 시각화하여 "알에서 깨어나는" 성장의 재미를 제공합니다.

### 핵심 가치
- **Gamification**: 퀘스트와 경험치 시스템으로 개발 동기 부여 (다마고치 컨셉)
- **Visualization**: GitHub 커밋 내역과 블로그 활동의 시각적 분석
- **Interactivity**: 친구들과의 실시간 소통 및 경쟁, 살아있는 UI 경험

---

## 2. 기술 스택
- **Frontend**: React (Vite), JavaScript
- **State Management**: Zustand (전역 상태), React Context (테마 등)
- **Data Fetching**: Axios
- **Styling**: Tailwind CSS, Vanilla CSS (애니메이션)
- **Markdown**: react-markdown, remark-gfm, react-syntax-highlighter
- **Icons**: Lucide React

---

## 3. 프로젝트 구조 (v1.1)

```
src/
├── assets/             # 정적 자원 (이미지, 폰트 등)
│   └── images/         # 로고(TitleLogo.png) 및 아이콘
├── components/         # 재사용 가능한 UI 컴포넌트
│   ├── blog/           # 블로그 관련 (Editor, Preview, Settings)
│   ├── CommonUI.jsx    # 공통 패널, 버튼 컴포넌트
│   ├── FloatingBackButton.jsx # 네비게이션 버튼
│   ├── LeftSidePanel.jsx   # 프로필, 채팅, 네비게이션
│   ├── MainCenterPanel.jsx # 메인 캐릭터, 성장 상태
│   └── RightSidePanel.jsx  # 퀘스트, 통계, 알림/설정
├── pages/              # 라우트 페이지
│   ├── MainPage.jsx        # 메인 대시보드
│   ├── BlogCreationPage.jsx # 초기 블로그 생성
│   ├── BlogPostingPage.jsx  # 글 작성 (Markdown Editor)
│   └── DeveloperTest.jsx    # 개발자 성향 테스트
├── store/              # Zustand 스토어 (useUserStore 등)
├── data/               # 목업 데이터 및 상수
├── App.jsx             # 라우팅 설정
└── index.css           # Tailwind 및 커스텀 애니메이션(Toast, Bounce)
```

---

## 4. 페이지 및 컴포넌트 상세 기능

### 🏠 Main Page (대시보드)
3단 레이아웃 구조로 개발자의 모든 정보를 한눈에 파악합니다.

1.  **Left Panel (Navigation & Social)**:
    - **Logo**: 인터랙티브 이미지 로고 (클릭 시 홈 이동).
    - **My Profile**: 프로필 요약, 블로그 생성/글쓰기/이동 버튼.
    - **Chat Panel**:
        - 친구 목록 및 실시간 채팅 UI.
        - **스마트 최소화**: 부드러운 Flex 애니메이션으로 공간 최적화.
        - **자동 스크롤**: 새 메시지 수신 시 자동 스크롤 하단 이동.

2.  **Center Panel (Growth)**:
    - **Character**: 레벨과 상태에 따라 변화하는 메인 캐릭터.
    - **Status**: 현재 기분과 상태 메시지 표시.
    - **Experience**: 경험치 바(EXP)를 통한 직관적인 성장 확인.
    - **Interaction**: 캐릭터 클릭 시 반응 및 랜덤 대사.

3.  **Right Panel (Activity & Quest)**:
    - **Utility**: 알림, 설정, 피드백 토스트 알림 기능.
    - **Quest Board**:
        - 일일 미션 리스트.
        - 완료 시 초록색 하이라이트 및 체크(✓) 아이콘 표시.
    - **Analytics**: GitHub 커밋 수, 포스팅 수 통계.
    - **Activity Map**: 잔디 심기(히트맵) 스타일의 활동 로그.

### 📝 Blog Creation Page (블로그 설정)
블로그를 처음 개설할 때 사용하는 페이지입니다.
- **Settings**: 깃허브 레포지토리 연결, 닉네임, 제목 설정.
- **Live Preview**: 설정 변경 사항을 실시간으로 미리보기.
- **Theme Customization**: 드롭다운 색상 선택기로 테마 색상(Hue) 즉시 적용.
- **Validation**: 블로그 중복 생성 방지 및 경고 메시지.

### ✍️ Blog Posting Page (에디터)
Markdown 기반의 강력한 글쓰기 도구입니다.
- **Toolbar**: 볼드, 이탤릭, 코딩, 리스트, 링크, 이미지 등 서식 도구.
- **Shortcuts**: `Ctrl+B`, `Ctrl+I`, `Ctrl+E` 등 익숙한 단축키 지원. (`Ctrl+Z` undo 지원)
- **Dual View**: Code(작성) 모드와 Preview(미리보기) 모드 즉시 전환.
- **AI Assistant**: 글감 추천 및 자동 완성 (API 연동 예정).
- **Posting Settings**: 커밋 메시지 작성 및 발행 설정.

---

## 5. 최신 업데이트 내역 (2026-01-21)
- **UI/UX 개선**: 채팅 패널의 유동적인 높이 조절 및 애니메이션 적용.
- **에디터 고도화**: `textarea` 이벤트 바인딩으로 단축키 사용성 개선.
- **시각적 완성도**: 로고 이미지 적용, 토스트 알림(Toast Notification) 구현.
- **설정 편의성**: 블로그 프리뷰 페이지 내 테마 설정 드롭다운 패널화.
- **가이드 문서화**: 상세 코드 가이드 및 API 연동 문서 최신화.
