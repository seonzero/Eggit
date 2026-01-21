# EGGIT 상세 코드 가이드 (Detailed Code Guide)

이 문서는 EGGIT 프로젝트의 코드를 처음 접하는 개발자가 **바닥부터 완성까지** 이해하고 다시 만들 수 있도록 모든 핵심 로직과 구조를 설명합니다.

---

## 1. 프로젝트 구조 및 파일 역할

### `src/components/LeftSidePanel.jsx` (채팅 & 프로필)
좌측 패널은 사용자의 개인 공간과 소통 창구 역할을 합니다. 가장 복잡한 UI 인터랙션(채팅 패널 애니메이션)을 포함합니다.
- **Flex Animation Logic**:
    ```javascript
    // 핵심은 고정 높이(flex-none)와 가변 높이(flex-1)의 상태 전환입니다.
    // min-h-0는 flex 항목이 내부 콘텐츠 크기보다 작아질 수 있도록 허용하여 스크롤을 가능하게 합니다.
    <div className={`transition-all duration-500 ease-[cubic-bezier(...)] flex flex-col ${
        isMinimized ? 'h-14 flex-none' : 'flex-1 min-h-0'
    }`}>
    ```
- **Logo Transition**: 이미지 로고(`TitleLogo.png`) 사용 및 Hover 시 `scale` 효과.

### `src/components/RightSidePanel.jsx` (퀘스트 & 유틸리티)
우측 패널은 정보 전달과 피드백 위주입니다.
- **Quest Rendering**:
    - 완료된 퀘스트(`done: true`)는 `bg-green-50`과 체크 아이콘으로 차별화.
    - 리스트 렌더링 시 조건부 스타일링(`clsx` 패턴 대신 템플릿 리터럴 사용).
- **Toast Notification**:
    - `useState`로 토스트 상태(`show`, `message`, `icon`) 관리.
    - `setTimeout`을 사용하여 3초 후 자동 소멸.
    - CSS Animation (`@keyframes fade-in`)으로 등장 효과.

### `src/components/blog/MarkdownEditor.jsx` (에디터 코어)
Markdown 에디터의 핵심은 `textarea` 제어와 실시간 렌더링입니다.
- **Shortcut Handler**:
    - `document` 전체가 아닌 `textarea` 요소에 직접 `keydown` 이벤트를 바인딩해야 충돌이 없습니다.
    - `Ctrl+Z`, `Ctrl+C` 등 브라우저 기본 동작은 `return`으로 허용하고, 커스텀 단축키만 `preventDefault()` 처리합니다.
- **Markdown Insert Helper**:
    - `selectionStart`, `selectionEnd`를 사용하여 커서 위치에 정확히 문법(`**bold**`)을 삽입하고 커서를 내용물 사이로 이동시킵니다.

### `src/components/blog/BlogPreview.jsx` (프리뷰 & 테마)
- **Theme Dropdown**:
    - 모달 대신 **Dropdown Panel** 방식을 사용하여 사용자 경험 개선.
    - 배경 클릭 시 닫히도록 `fixed inset-0` 투명 오버레이 패널 사용.
- **Real-time Style**: `themeHue` (HSL 색상값) 상태를 props로 받아 즉시 스타일 객체(`style={{ color: ... }}`)에 적용.

---

## 2. 스타일링 전략 (Tailwind CSS + Custom)

### 커스텀 애니메이션 (`src/index.css`)
Tailwind의 유틸리티 클래스로 부족한 애니메이션은 커스텀 CSS로 정의했습니다.
- **`.animate-bounce-slow`**: 캐릭터의 부드러운 둥실거림.
- **`.animate-fade-in`**: 토스트 팝업의 등장 효과.

```css
@keyframes fade-in {
  from { opacity: 0; transform: translate(-50%, -50%) scale(0.9); }
  to { opacity: 1; transform: translate(-50%, -50%) scale(1); }
}
```

### 레이아웃 원칙
- **MainPage**: `h-screen overflow-hidden`을 사용하여 전체 화면 스크롤을 방지하고, 각 패널 내부에서만 스크롤이 발생하도록 설계 (`overflow-y-auto`).
- **Responsive**: 1400px 이상 권장. 높이 반응형은 Flexbox(`flex-1`)를 통해 구현.

---

## 3. 학습 및 개발 순서 추천

1.  **레이아웃 잡기**: `h-screen`, `flex`, `grid`로 3단 컬럼 구조 생성.
2.  **공통 컴포넌트**: `Panel`, `ActionButton` 등 반복되는 UI 모듈화 (`CommonUI.jsx`).
3.  **데이터 연결**: 목업 데이터(`useState`)로 UI 확인 후 `useEffect` + `axios`로 API 연결 구조 잡기.
4.  **복잡한 기능 구현**:
    - Markdown Editor (입력 핸들링)
    - Chat Panel (애니메이션, 스크롤링)
    - Theme Customizer (상태 공유)
5.  **디테일 & Polishing**: 로고, 파비콘, 토스트, 호버 효과 등 UX 개선.

---

이 문서는 프로젝트의 'Why'와 'How'를 설명합니다. 각 파일의 주석(`//`)을 함께 참고하면 더 깊이 이해할 수 있습니다.
