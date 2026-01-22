# EGGIT 상세 코드 가이드 (COMPREHENSIVE EDITION)

이 문서는 EGGIT 프로젝트를 구성하는 **모든 코드, 파일, 라이브러리, 그리고 설계 철학**을 아주 상세하게 설명합니다. 개발자가 이 문서만 보고도 프로젝트를 처음부터 끝까지 이해하고 재구현할 수 있도록 돕는 것이 목표입니다.

---

## 1. 기술 스택 & 라이브러리 (Why & How)

이 프로젝트에서 사용된 주요 기술들과 선택 이유입니다.

### 1-1. Core (핵심)
*   **React (v18)**: 사용자 인터페이스를 만들기 위한 라이브러리입니다. 컴포넌트 기반으로 UI를 재사용 가능하게 쪼개서 개발합니다.
*   **Vite**: 매우 빠른 빌드 도구입니다. CRA(Create React App)보다 훨씬 가볍고 빠르며, 개발 서버 구동 속도가 획기적입니다.

### 1-2. Styling (스타일링)
*   **Tailwind CSS**: 유틸리티 퍼스트 CSS 프레임워크입니다.
    *   **장점**: 클래스 이름 짓기 고민(`wrapper-div` 같은..)을 안 해도 되고, CSS 파일 왔다 갔다 할 필요 없이 JSX 안에서 스타일링이 끝납니다.
    *   **예시**: `flex flex-col h-full bg-white` -> 플렉스 박스 적용, 세로 정렬, 높이 꽉 채움, 배경 흰색.
*   **Lucide React**: 깔끔하고 가벼운 아이콘 라이브러리입니다 (`icon={User}`, `size={20}` 등으로 쉽게 사용).
*   **Vanilla CSS Animation**: Tailwind로 부족한 세밀한 애니메이션(`@keyframes`)은 `index.css`에 직접 작성했습니다.

### 1-3. State Management (상태 관리)
*   **Zustand**: Redux보다 훨씬 간단하고 가벼운 전역 상태 관리 라이브러리입니다.
    *   `useUserStore` 등을 만들어 사용자 정보, 로그인 상태 등을 어디서든 쉽게 꺼내 쓸 수 있습니다.
    *   **사용법**: `const { user } = useUserStore();` 한 줄이면 끝!

### 1-4. Data Fetching (데이터 통신)
*   **Axios**: `fetch` API보다 더 강력한 HTTP 클라이언트입니다.
    *   자동으로 JSON 변환을 해주며, 요청 취소나 타임아웃 설정, 인터셉터(요청 가로채기) 등의 기능이 있습니다.

### 1-5. Markdown (마크다운)
*   **react-markdown**: 마크다운 텍스트를 HTML로 변환해줍니다.
*   **remark-gfm**: GitHub Flavored Markdown(표, 체크박스 등)을 지원하기 위한 플러그인입니다.
*   **react-syntax-highlighter**: 코드 블럭(` ```js ... ``` `)에 예쁜 색상(구문 강조)을 입혀줍니다.

---

## 2. 프로젝트 파일 구조 상세

```
src/
├── assets/images/      # 정적 이미지 파일 (TitleLogo.png 등)
├── components/         # 재사용 가능한 UI 조각들
│   ├── blog/           # 블로그 기능과 관련된 컴포넌트 폴더
│   ├── CommonUI.jsx    # 버튼, 패널 등 앱 전반에 쓰이는 공통 UI
│   ├── FloatingBackButton.jsx # 둥둥 떠다니는 뒤로가기 버튼
│   ├── LeftSidePanel.jsx   # 왼쪽: 프로필, 네비게이션, 채팅
│   ├── MainCenterPanel.jsx # 중앙: 캐릭터, 경험치바
│   └── RightSidePanel.jsx  # 오른쪽: 퀘스트, 통계, 알림
├── pages/              # 실제 라우팅되는 페이지들
│   ├── MainPage.jsx        # 메인 대시보드 (3단 레이아웃)
│   ├── BlogCreationPage.jsx # 블로그 생성 화면
│   ├── BlogPostingPage.jsx  # 글쓰기/에디터 화면
│   └── DeveloperTest.jsx    # 성향 테스트 화면
├── store/              # Zustand 스토어 파일 (데이터 저장소)
├── data/               # 더미 데이터나 상수값
├── App.jsx             # 라우팅(경로) 설정의 중심
└── index.css           # 전역 스타일 및 애니메이션 정의
```

---

## 3. 핵심 컴포넌트 코드 분석 (Deep Dive)

### 3-1. `src/components/LeftSidePanel.jsx` (채팅 패널의 비밀)
이 컴포넌트는 **애니메이션과 레이아웃**이 가장 중요합니다.

*   **로고 섹션**:
    *   텍스트 대신 `TitleLogo.png` 이미지를 사용합니다.
    *   `transition-transform hover:scale-105`: 마우스를 올리면 1.05배 커지는 효과로 "클릭 가능함"을 암시합니다.
    *   `navigate('/')`: 로고 클릭 시 항상 메인으로 돌아갑니다.

*   **채팅 패널 애니메이션 (Flex Layout)**:
    이 부분이 기술적으로 가장 흥미롭습니다.
    ```javascript
    // isMinimized 상태에 따라 className이 바뀝니다.
    // 1. 최소화됨: 'h-14 flex-none' -> 높이가 56px로 고정되고 늘어나지 않음.
    // 2. 펼쳐짐: 'flex-1 min-h-0' -> 남은 공간을 모두 차지(flex-1)하고,
    //    내부 컨텐츠가 많아도 부모를 뚫고 나가지 않게 축소 허용(min-h-0).
    <div className={`transition-all duration-500 ... ${
        isMinimized ? 'h-14 flex-none' : 'flex-1 min-h-0'
    }`}>
    ```
    *   `messagesEndRef.current?.scrollIntoView()`: 새 메시지가 오면 자동으로 스크롤을 맨 아래로 내리는 훅(`useEffect`)이 있습니다.

### 3-2. `src/components/RightSidePanel.jsx` (토스트와 조건부 렌더링)
*   **퀘스트(Quest) 렌더링**:
    *   배열 `map` 함수를 사용하여 퀘스트 목록을 뿌려줍니다.
    *   **조건부 스타일링**: `${q.done ? 'bg-green-50 ...' : 'bg-white ...'}`
        *   완료된 퀘스트는 초록색 배경과 체크 아이콘이 렌더링됩니다.
        *   아직 안 된 퀘스트는 기본 흰색 배경입니다.
*   **토스트 알림 (Toast Notification)**:
    *   `alert()` 창은 너무 못생기고 사용자 흐름을 끊습니다. 대신 화면 중앙에 "스르륵" 뜨는 토스트를 만들었습니다.
    *   `showToast` 함수: 상태를 `true`로 바꾸고 3초 뒤에 다시 `false`로 바꾸는 타이머(`setTimeout`)를 실행합니다.
    *   애니메이션: `index.css`에 정의된 `.animate-fade-in`을 사용합니다.

### 3-3. `src/components/blog/MarkdownEditor.jsx` (에디터 구현 원리)
*   **단축키 (Shortcuts)**:
    *   `Ctrl+B`(볼드) 등을 구현할 때 `document`에 이벤트를 걸면 다른 곳에서도 작동할 수 있어 위험합니다.
    *   **해결책**: `textareaRef.current.addEventListener`를 사용하여 오직 **입력창 내부에서만** 단축키가 먹히도록 했습니다.
    *   **Undo/Redo**: `Ctrl+Z`, `Ctrl+Y` 같은 기본 브라우저 기능은 `e.preventDefault()`를 하지 않음으로써 살려두었습니다.
*   **텍스트 삽입 로직**:
    *   단순히 뒤에 붙이는 게 아니라, 현재 커서(`selectionStart`) 위치를 찾아서 그 사이에 문자열을 끼워 넣습니다.
    *   **미리보기(Preview)**: 왼쪽 입력창(`textarea`)의 내용이 바뀌면 `ReactMarkdown` 컴포넌트가 즉시 오른쪽에서 HTML로 렌더링합니다.

### 3-4. `src/components/blog/BlogPreview.jsx` (드롭다운 패널)
*   **테마 설정**:
    *   처음에는 모달(화면 덮는 팝업)이었으나, 프리뷰를 보면서 수정하기 불편하여 **드롭다운 패널**로 변경했습니다.
    *   `Theme` 버튼 바로 아래에 `absolute` 포지션으로 패널을 띄웁니다.
    *   배경 클릭 시 닫히도록 투명한 `div`(`fixed inset-0`)를 뒤에 깔아두는 트릭을 사용했습니다.

---

## 4. 페이지별 상세 설명

### 4-1. `pages/MainPage.jsx`
*   가장 상위 레이아웃입니다. 화면을 3등분(`Left`, `Center`, `Right`)합니다.
*   `h-screen overflow-hidden`: 페이지 전체에는 스크롤이 안 생기게 막습니다. 대신 각 패널 내부에서 스크롤(`overflow-y-auto`)이 생기도록 하여, 마치 앱(App) 같은 느낌을 줍니다.
*   반응형: 화면이 좁아지면 레이아웃이 깨질 수 있으므로 "브라우저 배율 80% 권장" 안내를 넣는 방법을 고려했습니다.

### 4-2. `pages/BlogCreationPage.jsx`
*   **상태 끌어올리기 (Lifting State Up)**:
    *   `Setting` 패널에서 입력한 값(제목, 설명 등)이 `Preview` 패널에도 보여야 합니다.
    *   따라서 `state`(제목 등)를 부모 페이지인 `BlogCreationPage`가 가지고 있고, 두 자식 컴포넌트에게 각각 `props`로 내려줍니다.

### 4-3. `pages/BlogPostingPage.jsx`
*   글을 쓰는 페이지입니다. `MarkdownEditor` 컴포넌트를 전체 화면(`flex-1`)으로 사용합니다.
*   **FloatingBackButton**: 어디서든 뒤로 갈 수 있게 우측 상단에 떠 있는 버튼을 배치했습니다.

---

## 5. 공통 컴포넌트 (`src/components/CommonUI.jsx`)

반복되는 디자인(흰색 박스, 테두리, 그림자 등)을 미리 만들어둔 것입니다.
*   **Panel**: 제목과 내용, 헤더의 버튼 등을 표준화한 컨테이너입니다.
*   **ActionButton**: 아이콘과 텍스트가 같이 있는 큰 버튼입니다. `primary`(검은색) 옵션을 줄 수 있습니다.

---

## 6. 개발자가 알아야 할 팁 (Tips for Developers)

1.  **새로운 페이지를 만들 때**:
    *   `src/pages/` 안에 파일을 만드세요.
    *   `App.jsx`에 라우트(`<Route path="..." element={...} />`)를 추가하세요.
2.  **API 연동할 때**:
    *   `// TODO: 백엔드 API 연동` 주석이 있는 곳을 찾으세요. (`useEffect` 내부)
    *   `axios.get(...)` 형태로 코드를 작성하고, 데이터를 `setState`에 넣으면 됩니다.
    *   자세한 API 목록은 `API_INTEGRATION_GUIDE.md`를 참고하세요.
3.  **스타일 수정할 때**:
    *   CSS 파일 수정 대신 `className`에 Tailwind 클래스를 추가/삭제하세요.
    *   예: 버튼 색을 파란색으로 바꾸고 싶으면 `bg-gray-800` -> `bg-blue-600`으로 변경.

---

이 가이드는 프로젝트의 **모든 것**을 담고 있습니다. 코드를 보다가 이해가 안 가는 부분이 있다면 이 문서의 해당 컴포넌트 설명을 다시 읽어보세요. EGGIT과 함께 성장하시길 바랍니다! 🚀
