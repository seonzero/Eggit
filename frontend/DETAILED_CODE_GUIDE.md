# 📘 EGGIT 코드 상세 가이드

이 문서는 eggit 프로젝트의 **모든 파일**을 하나씩 설명하며, 사용된 언어, 문법, 함수, 예약어의 의미를 구체적으로 설명합니다.

---

## 🗂️ 목차

1. [설정 파일](#1-설정-파일)
2. [페이지 컴포넌트](#2-페이지-컴포넌트)
3. [UI 컴포넌트](#3-ui-컴포넌트)
4. [상태 관리](#4-상태-관리)
5. [데이터](#5-데이터)

---

## 1. 설정 파일

### 📄 `index.html`

**언어**: HTML5  
**역할**: 웹 애플리케이션의 진입점. 브라우저가 가장 먼저 읽는 파일.

```html
<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>eggit</title>
</head>
<body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
</body>
</html>
```

**핵심 코드 설명**:
- `<!DOCTYPE html>`: HTML5 문서임을 선언
- `<meta charset="UTF-8">`: 문자 인코딩을 UTF-8로 설정 (한글 지원)
- `<meta name="viewport" ...>`: 모바일 반응형을 위한 설정
- `<div id="root">`: React 앱이 렌더링될 컨테이너
- `<script type="module">`: ES6 모듈 방식으로 JavaScript 로드

---

### 📄 `vite.config.js`

**언어**: JavaScript (Node.js 환경)  
**역할**: Vite 빌드 도구의 설정 파일

```javascript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
})
```

**핵심 코드 설명**:
- `import`: ES6 모듈 가져오기 문법
- `defineConfig`: Vite가 제공하는 설정 함수 (TypeScript 자동완성 지원)
- `plugins`: 사용할 플러그인 배열
  - `react()`: JSX를 JavaScript로 변환
  - `tailwindcss()`: Tailwind CSS 컴파일

---

### 📄 `src/main.jsx`

**언어**: JavaScript + JSX  
**역할**: React 애플리케이션의 시작점

```javascript
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

**핵심 코드 설명**:
- `import { StrictMode } from 'react'`: React 핵심 기능 가져오기
  - `StrictMode`: 개발 모드에서 잠재적 문제를 경고해주는 도구
- `createRoot`: React 18의 새로운 렌더링 API
- `document.getElementById('root')`: HTML의 `<div id="root">`를 찾음
- `.render(...)`: React 컴포넌트를 실제 DOM에 그림
- `<App />`: JSX 문법 (JavaScript 안에서 HTML처럼 쓰는 React 문법)

---

### 📄 `src/App.jsx`

**언어**: JavaScript + JSX  
**역할**: 라우팅(페이지 전환) 설정

```javascript
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import MainPage from './pages/MainPage';
// ... 다른 페이지들

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MainPage />} />
        <Route path="/login" element={<LoginPage />} />
        {/* ... */}
      </Routes>
    </BrowserRouter>
  );
}

export default App;
```

**핵심 코드 설명**:
- `BrowserRouter`: URL을 관리하는 최상위 컴포넌트
- `Routes`: 여러 `Route`를 감싸는 컨테이너
- `Route`: 특정 경로(`path`)와 컴포넌트(`element`)를 연결
  - 예: `path="/"` → 메인 페이지 (`MainPage`)
- `function App() {}`: JavaScript 함수 선언
- `export default`: 이 파일의 기본 내보내기 (다른 파일에서 `import App`으로 사용)

---

### 📄 `src/index.css`

**언어**: CSS (with Tailwind)  
**역할**: 전역 스타일 설정

```css
@import "tailwindcss";

:root {
  font-family: 'Noto Sans KR', system-ui, sans-serif;
}

body {
  min-height: 100vh;
}
```

**핵심 코드 설명**:
- `@import "tailwindcss"`: Tailwind CSS의 모든 유틸리티 클래스를 가져옴
- `:root`: HTML 문서의 최상위 요소 (CSS 변수 정의에 주로 사용)
- `font-family`: 폰트 우선순위 지정
- `min-height: 100vh`: 최소 높이를 화면 높이(viewport height)로 설정

---

## 2. 페이지 컴포넌트

### 📄 `src/pages/MainPage.jsx`

**언어**: JavaScript + JSX  
**역할**: 메인 대시보드 (인증 확인 + 레이아웃)

```javascript
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const MainPage = () => {
  const navigate = useNavigate();
  const { setUser } = useUserStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login", { replace: true });
      return;
    }
    // ... API 호출
  }, [navigate, setUser]);

  // ...
}
```

**핵심 개념 설명**:

#### 1. **React Hooks**
- `useState(초기값)`: 컴포넌트 상태를 관리
  - 반환: `[현재값, 업데이트함수]`
  - 예: `const [loading, setLoading] = useState(true)`
- `useEffect(함수, 의존성배열)`: 컴포넌트가 그려진 후 실행
  - 빈 배열 `[]`: 최초 1회만 실행
  - `[변수]`: 변수가 바뀔 때마다 실행

#### 2. **구조 분해 할당 (Destructuring)**
```javascript
const { setUser } = useUserStore(); 
// useUserStore()가 반환한 객체에서 setUser만 꺼내옴
```

#### 3. **화살표 함수**
```javascript
const MainPage = () => { ... }
// function MainPage() { ... }와 동일하지만 더 간결
```

#### 4. **조건부 렌더링**
```javascript
if (loading) {
  return <div>Loading...</div>
}
return <div>메인 화면</div>
```

#### 5. **localStorage**
- 브라우저에 데이터를 영구 저장
- `getItem("key")`: 값 가져오기
- `setItem("key", "value")`: 값 저장

#### 6. **axios**
- HTTP 요청을 보내는 라이브러리
- `axios.get(url, config)`: GET 요청
- `.then(res => ...)`: 성공 시 실행
- `.catch(err => ...)`: 실패 시 실행

---

### 📄 `src/pages/LoginPage.jsx`

**언어**: JavaScript + JSX  
**역할**: GitHub OAuth 로그인 버튼 제공

```javascript
const handleLogin = () => {
  window.location.href = `https://github.com/login/oauth/authorize?client_id=${CLIENT_ID}`;
};
```

**핵심 코드 설명**:
- `window.location.href`: 브라우저의 현재 주소를 변경 (페이지 이동)
- **템플릿 리터럴**: `` `문자열 ${변수}` `` (백틱 안에서 변수 삽입 가능)

---

### 📄 `src/pages/AuthCallback.jsx`

**언어**: JavaScript + JSX  
**역할**: GitHub 로그인 후 돌아왔을 때 처리

```javascript
const [searchParams] = useSearchParams();
const code = searchParams.get("code");

axios.post(url, null, { params: { code } })
  .then(res => {
    localStorage.setItem("token", res.data.access_token);
    navigate("/");
  })
```

**핵심 코드 설명**:
- `useSearchParams()`: URL의 쿼리 파라미터(?code=...)를 읽음
- `axios.post(url, body, config)`: POST 요청
- `res.data`: 서버 응답의 데이터 부분

---

### 📄 `src/pages/DeveloperTest.jsx`

**언어**: JavaScript + JSX  
**역할**: 9문항 성향 테스트

```javascript
const [step, setStep] = useState(0);
const [scores, setScores] = useState({ V: 0, L: 0, ... });

const handleAnswer = (type, selected) => {
  const newScores = { ...scores, [selected]: scores[selected] + 1 };
  setScores(newScores);
  setStep(step + 1);
};
```

**핵심 문법 설명**:

#### 1. **Spread 연산자 (`...`)**
```javascript
const newScores = { ...scores, V: 5 }
// scores 객체를 복사한 후 V 값만 5로 변경
```

#### 2. **계산된 속성 이름**
```javascript
{ [selected]: scores[selected] + 1 }
// selected가 "V"라면 { V: 이전값 + 1 }
```

#### 3. **조건부 렌더링 (if문)**
```javascript
if (step === 0) return <시작화면 />;
if (step > 9) return <결과화면 />;
return <질문화면 />;
```

---

### 📄 `src/pages/BlogCreateGuide.jsx` & `BlogPostEditor.jsx`

**언어**: JavaScript + JSX  
**역할**: 블로그 가이드 & 포스팅 에디터 (와이어프레임)

```javascript
<input 
  type="text"
  value={title}
  onChange={(e) => setTitle(e.target.value)}
/>
```

**핵심 개념**:
- **제어 컴포넌트 (Controlled Component)**
  - `value={title}`: React 상태로 값 관리
  - `onChange`: 사용자 입력 시 상태 업데이트
  - `e.target.value`: input 태그의 현재 값

---

## 3. UI 컴포넌트

### 📄 `src/components/CommonUI.jsx`

**언어**: JavaScript + JSX  
**역할**: 재사용 가능한 공통 UI

```javascript
export const Panel = ({ title, children, className = "", headerAction }) => (
  <div className={`bg-white border-2 ${className}`}>
    {title && <div>{title}</div>}
    <div>{children}</div>
  </div>
);
```

**핵심 개념**:

#### 1. **Props (속성)**
- `{ title, children, className }`: 부모에서 받은 데이터
- `className = ""`: 기본값 (전달 안 되면 빈 문자열)

#### 2. **`children`**
- 컴포넌트 사이에 넣은 내용
- `<Panel>이 내용이 children</Panel>`

#### 3. **조건부 렌더링 (`&&`)**
```javascript
{title && <div>{title}</div>}
// title이 있을 때만 렌더링
```

#### 4. **템플릿 리터럴 (className 결합)**
```javascript
className={`bg-white border-2 ${className}`}
// 기본 클래스 + 추가 클래스 결합
```

---

### 📄 `src/components/LeftSidePanel.jsx`

**언어**: JavaScript + JSX  
**역할**: 좌측 패널 (로고 + 프로필 + 채팅)

```javascript
const [activeChat, setActiveChat] = useState(null);

const handleStartChat = (friend) => {
  setActiveChat(friend);
};

{!activeChat ? <친구목록 /> : <채팅방 />}
```

**핵심 패턴**:
- **조건부 렌더링 (삼항 연산자)**
  ```javascript
  조건 ? 참일때 : 거짓일때
  ```

- **이벤트 핸들러**
  ```javascript
  onClick={() => handleStartChat(friend)}
  // 클릭 시 함수 실행
  ```

---

## 4. 상태 관리

### 📄 `src/store/useUserStore.js`

**언어**: JavaScript  
**역할**: Zustand를 사용한 전역 상태 관리

```javascript
import { create } from 'zustand';

const useUserStore = create((set) => ({
  user: null,
  setUser: (userData) => set({ user: userData }),
}));

export default useUserStore;
```

**핵심 개념**:

#### 1. **Zustand**
- Redux보다 간단한 상태 관리 라이브러리
- `create(함수)`: 스토어 생성
- `set({ ... })`: 상태 업데이트

#### 2. **사용법**
```javascript
// 컴포넌트에서
const { user, setUser } = useUserStore();
```

---

## 5. 데이터

### 📄 `src/data/mockData.js`

**언어**: JavaScript  
**역할**: 개발용 더미 데이터

```javascript
export const mockUserData = {
  userId: 1,
  username: "devUser",
  // ...
};
```

**핵심 개념**:
- `export`: 다른 파일에서 import 가능하게 내보내기
- `const`: 재할당 불가능한 상수 선언

---

## 📚 주요 용어 사전

### JavaScript 예약어
- `const`: 재할당 불가 변수
- `let`: 재할당 가능 변수
- `import/export`: 모듈 시스템
- `async/await`: 비동기 처리
- `return`: 함수 반환값

### React 개념
- **컴포넌트**: UI를 구성하는 독립적인 블록
- **JSX**: JavaScript + HTML 혼합 문법
- **Props**: 부모→자식 데이터 전달
- **State**: 컴포넌트 내부 데이터
- **Hook**: `use`로 시작하는 특수 함수

### Tailwind CSS
- `className`: HTML의 `class` 속성
- `flex`, `grid`: 레이아웃
- `p-4`, `m-2`: padding, margin (4 = 1rem = 16px)
- `text-xl`, `font-bold`: 글자 크기, 굵기
- `bg-gray-100`: 배경색

---

## 🎓 학습 순서 추천

1. **HTML/CSS 기초** → Tailwind CSS 문서
2. **JavaScript 기초** → ES6 문법 (화살표 함수, 구조분해, spread)
3. **React 기초** → 공식 문서 Tutorial
4. **React Router** → 라우팅 개념
5. **Zustand** → 상태 관리
6. **Axios** → API 통신

궁금한 부분이 있으면 언제든 질문하세요! 🚀
