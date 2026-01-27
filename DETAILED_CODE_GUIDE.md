# EGGIT Detailed Code Guide

이 문서는 Eggit 서비스의 핵심 프론트엔드 컴포넌트들의 상세 구현 방식과 설계 결정을 정리한 종합 가이드입니다.

---

## 📂 목차
1. [LeftSidePanel: 프로필 & 분석](#1-leftsidepanel-프로필--분석)
2. [MainCenterPanel: 아바타 룸 & 채팅](#2-maincenterpanel-아바타-룸--채팅)
3. [RightSidePanel: 퀘스트 & 유틸리티](#3-rightsidepanel-퀘스트--유틸리티)
4. [New Components: 채팅 사이드바 & 캘린더](#4-new-components-채팅-사이드바--캘린더)

---

## 1. LeftSidePanel: 프로필 & 분석

### 📌 개요
왼쪽 패널은 사용자 프로필, 블로그 액션 버튼, Analytics를 표시합니다.

### 🔧 주요 기능

#### 1-1. 아바타 이름 시스템
```javascript
const animalNames = {
    "LAG": "토끼", "LAS": "햄스터", "LBG": "고양이", "LBS": "다람쥐",
    "VAG": "강아지", "VAS": "여우", "VBG": "펭귄", "VBS": "라쿤"
};

const getAnimalNameWithPrefix = (matchType, growthStage) => {
    const baseName = animalNames[matchType] || "동물";
    if (growthStage === "ADULT") return `멋진 ${baseName}`;
    else if (growthStage === "CHILD") return `귀여운 ${baseName}`;
    else return baseName;
};
```
- `matchType`: 개발자 테스트 결과 (LAG, LAS 등)
- `growthStage`: 아바타 성장 단계 (EGG/CHILD/ADULT)

#### 1-2. 동적 아바타 이미지 로드
```javascript
const avatarImages = import.meta.glob('../assets/images/**/*.png', { eager: true });

const getAvatarImageSrc = (data) => {
    let stage = data.growth_stage ? data.growth_stage.toUpperCase() : 'EGG';
    const code = data.match_type || 'LAG';
    
    let pathKey = '';
    if (stage === 'EGG') pathKey = '../assets/images/egg/egg.png';
    else if (stage === 'MASTER') pathKey = '../assets/images/master/master.png';
    else if (stage === 'BABY' || stage === 'CHILD') pathKey = `../assets/images/child/${code}.png`;
    else if (stage === 'ADULT') pathKey = `../assets/images/adult/${code}.png`;
    
    const mod = avatarImages[pathKey];
    return mod ? mod.default : null;
};
```
- Vite의 `import.meta.glob`으로 이미지 동적 임포트
- 성장 단계와 매치 타입에 따라 경로 결정

#### 1-3. 데이터 폴링
```javascript
useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 10000); // 10초마다
    return () => clearInterval(interval);
}, []);
```
- 10초마다 백엔드에서 최신 데이터 가져옴
- 아바타 정보, Analytics, Activity 동시 로드

---

## 2. MainCenterPanel: 아바타 룸 & 채팅 (2026-01-27 업데이트)

### 📌 개요
중앙 패널은 아바타가 있는 방과 메이플스토리 스타일 채팅창으로 구성됩니다. 서비스의 아이덴티티를 위해 **메인 로고**가 상단 중앙에 배치되어 있습니다.

### 🎨 레이아웃 구성

#### 1. 메인 로고 (Centralized Logo)
- **위치**: 상단 중앙 밀착 (`absolute top-2 left-1/2 -translate-x-1/2`)
- **디자인**: `TitleLogo.png` 사용, `drop-shadow-md` 적용. 과도한 애니메이션을 제거하여 중심을 잡음.

#### 2. 아바타 & 말풍선 (Avatar & Bubble)
- **아바타**: 중앙에서 `animate-float`로 부드럽게 움직임.
- **말풍선**: 아바타 머리 위(`bottom-[65%]`)에 배치. 텍스트가 잘리지 않도록 `max-w-[300px]`로 확장.
- **가시성**: 채팅창(`NEST_LOGGER`)을 최소화해도 말풍선은 계속 유지되도록 설계.

#### 3. 선물 상자 (Gift Box)
- **위치**: 채팅창 바로 위(`bottom-[36%]`)로 재배치하여 시각적 연동성 강화.

### 🎮 메이플스토리 스타일 채팅창 (NEST_LOGGER)

#### 특징
- **디자인**: 헤더 텍스트와 배경을 제거하여 투명하고 깔끔한 로그 뷰 구현.
- **최소화 버튼**: 우측 상단 모서리에 작게 배치하여 공간 효율화.
- **라운드 디자인**: `rounded-2xl` 적용으로 다른 패널과 디자인 통일.

---

## 3. RightSidePanel: 퀘스트 & 유틸리티 (2026-01-27 대대적 개편)

### 📌 개요
오른쪽 패널은 **고정 대시보드/퀘스트** 영역과 **슬라이딩 인덱스 탭** 시스템으로 구성됩니다.

### 🔧 주요 기능

#### 3-1. 메이플 인덱스 탭 시스템 (Attached Index Bar)
- **구조**: 인덱스 버튼 바가 사이드바 왼쪽 끝에 물리적으로 붙어 있으며, 사이드바가 열릴 때 함께 슬라이드됨.
- **인덱스 버튼**: 
  - `ALARM` (노란색), `SETTINGS` (보라색), `CHAT` (파란색)
  - 활성화된 탭은 배경색이 채워져 상태 표기.
- **슬라이딩**: 우측 가장자리에 딱 붙어 있다가 클릭 시 왼쪽으로 384px(w-96) 튀어나오는 연출.

#### 3-2. 퀘스트 보드 (Quest Board)
- **2분할 구조**: `Daily Quests`와 `Weekly Challenges`를 나누어 항상 노출.
- **디자인**: `rounded-2xl` 모서리와 `border-gray-200` 테두리로 시각적 일관성 확보.

#### 3-3. My Page (Settings)
- **블로그 설정**: 유저의 대표 블로그 URL을 입력하고 저장하는 기능 추가.
- **로그아웃/탈퇴**: 하단에 깔끔한 버튼 그룹으로 배치.

---

## 4. New Components: 채팅 사이드바 & 캘린더 (2026-01-27 업데이트)

### 4-1. ChatSidebar.jsx (친구 채팅)
- **인터랙션 개편**: 
  - 리스트의 **행 전체 클릭** 시 즉시 채팅창 진입.
  - 이름 옆의 **[BLOG ->]** 아이콘 버튼을 통해 즉시 해당 블로그 방문.
- **디자인**: 배경 블러를 제거하고 고딕(sans-serif) 폰트를 적용하여 가독성 최적화.

---

## 🛠️ 기술 스택 요약
- **Framework**: Vite + React
- **Styling**: Tailwind CSS (Glassmorphism, Index Tabs UI)
- **Icons**: Lucide React
- **State**: Zustand (Global Store)
- **Communication**: Axios (REST), WebSocket (Real-time)
