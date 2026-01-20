# 🥚 EGGIT 프로젝트 개발 가이드

이 문서는 eggit 프로젝트의 프론트엔드 구조, 기술 스택, 그리고 컴포넌트 설계 방식을 설명하여 개발자가 독립적으로 프로젝트를 파악하고 개발할 수 있도록 돕습니다.

---

## 1. 📂 프로젝트 구조 (Project Structure)

리팩토링된 현재의 파일 구조입니다.

```bash
frontend/
├── index.html                 # 웹페이지 진입점 (폰트 로드 설정 포함)
├── src/
│   ├── main.jsx               # React 앱의 시작점 (Root 렌더링)
│   ├── App.jsx                # 라우팅(Routing) 설정
│   ├── index.css              # 전역 스타일 (Tailwind CSS 설정)
│   │
│   ├── pages/                 # 페이지 단위 컴포넌트
│   │   ├── MainPage.jsx       # 메인 대시보드 (전체 레이아웃 조립)
│   │   └── DeveloperTest.jsx  # 개발자 성향 테스트 페이지
│   │
│   ├── components/            # UI 컴포넌트 모음
│   │   ├── CommonUI.jsx       # 공통 UI (패널, 버튼 등 재사용 컴포넌트)
│   │   ├── Header.jsx         # 상단 네비게이션 헤더
│   │   ├── LeftSidePanel.jsx  # 좌측 패널 (프로필 + 채팅)
│   │   ├── MainCenterPanel.jsx# 중앙 패널 (캐릭터 룸)
│   │   └── RightSidePanel.jsx # 우측 패널 (퀘스트 + 통계)
│   │
│   ├── store/                 # 상태 관리
│   │   └── useUserStore.js    # Zustand 스토어 (전역 데이터)
│   │
│   └── data/                  # Mock 데이터
│       └── mockData.js        # 테스트용 가짜 데이터
```

---

## 2. 🛠 핵심 기술 스택

### 1) React (Library)
- **Component Based**: UI를 독립적인 부품(컴포넌트)으로 나누어 개발합니다.
- **Hooks**: `useState`(상태 관리), `useEffect`(부수 효과) 등을 사용합니다.

### 2) Tailwind CSS (Styling)
- **Utility-First**: 별도의 CSS 파일 없이 HTML 클래스 속성(`class="..."`)에 스타일을 직접 작성합니다.
- **주요 클래스 예시**:
    - `flex`: Flexbox 레이아웃 시작
    - `flex-col`: 세로 방향 정렬
    - `items-center`: 가로축 중앙 정렬
    - `justify-between`: 양끝 정렬
    - `p-4`: Padding 1rem (16px)
    - `gap-4`: 요소 사이 간격 1rem

### 3) Lucide React (Icons)
- 가볍고 일관성 있는 SVG 아이콘 라이브러리입니다.
- 사용법: `import { Github } from 'lucide-react';` -> `<Github size={24} />`

### 4) Zustand (State Management)
- 전역 상태(User 정보, 테마 등)를 관리하는 라이브러리입니다.
- Redux보다 훨씬 간단하고 직관적입니다.

---

## 3. 🧩 컴포넌트 설계 및 레이아웃 (Layout System)

이 프로젝트는 **"3분할 그리드 레이아웃"**을 기반으로 합니다.

### MainPage.jsx (레이아웃의 뼈대)
화면을 `Grid` 시스템을 사용하여 12등분하고, 좌:중:우 = 3:6:3 비율로 나눕니다.

```jsx
<div className="grid grid-cols-12 gap-6 h-full">
  {/* 좌측 (3칸) */}
  <div className="col-span-3"> <LeftSidePanel /> </div>

  {/* 중앙 (6칸) */}
  <div className="col-span-6"> <MainCenterPanel /> </div>

  {/* 우측 (3칸) */}
  <div className="col-span-3"> <RightSidePanel /> </div>
</div>
```

### Panel (공통 컴포넌트)
모든 패널은 일관된 디자인(흰 배경, 테두리, 그림자)을 가지므로 `CommonUI.jsx`에 `Panel` 컴포넌트를 만들어 재사용합니다.

```jsx
// 사용 예시
<Panel title="나의 패널">
  <p>내용이 들어갑니다.</p>
</Panel>
```

---

## 4. 📝 주요 파일 상세 설명

### 1. `src/components/CommonUI.jsx`
- **Panel**: 제목과 내용을 담는 기본 박스 디자인입니다.
- **ActionButton**: 버튼 스타일(아이콘 + 텍스트)을 통일하기 위한 컴포넌트입니다. `primary` 속성으로 색상을 다르게 줄 수 있습니다.

### 2. `src/components/LeftSidePanel.jsx`
- **구조**: 세로 2단 분리 (`flex-col`).
- **상단**: `Developer Profile` - 프로필 사진과 액션 버튼들.
- **하단**: `Live Friends` - 실시간 채팅창. `flex-1`을 사용하여 남은 공간을 모두 차지하도록 설계되었습니다.

### 3. `src/components/MainCenterPanel.jsx`
- **핵심**: 가장 넓은 영역을 차지하며, 시각적인 요소(캐릭터, 방 꾸미기)가 들어갑니다.
- **특징**: `overflow-hidden`을 사용하여 내부 요소가 밖으로 튀어나가지 않도록 합니다.

### 4. `src/components/RightSidePanel.jsx`
- **구조**: 세로 2단 분리.
- **상단**: `Quest Board` - 퀘스트 목록 (남는 공간 차지 `flex-1`).
- **하단**: `My Analytics` - 통계 차트 및 활동 그래프 (내용만큼 높이 차지 `flex-shrink-0`).

---

## 5. 🚀 혼자서 개발을 이어가는 팁

1. **새로운 기능을 넣고 싶다면?**
    - `src/components/` 폴더에 새 파일을 만드세요.
    - `MainPage.jsx`의 적절한 위치(좌/중/우)에 import 해서 배치하세요.

2. **디자인이 어긋난다면?**
    - 부모 컨테이너에 `h-full` (높이 꽉 채우기)와 `overflow-hidden` (넘침 방지)이 있는지 확인하세요.
    - 자식 요소가 너무 크다면 `flex-1`, `min-h-0` 등을 활용해 유동적인 크기를 갖도록 조정하세요.

3. **데이터를 연동하려면?**
    - 지금은 `useState`로 가짜 데이터(Mock Data)를 쓰고 있습니다.
    - 실제 API를 연동할 때는 `useEffect`에서 데이터를 불러와 `useUserStore`(Zustand)에 저장하고, 컴포넌트에서 그 스토어 값을 구독해서 쓰면 됩니다.
