# LeftSidePanel 상세 코드 가이드

## 📌 개요
왼쪽 패널은 사용자 프로필, 블로그 액션 버튼, Analytics를 표시합니다.

---

## 🔧 주요 기능

### 1. 아바타 이름 시스템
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

### 2. 동적 아바타 이미지 로드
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

### 3. 데이터 폴링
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

## 🎨 UI 구성

### 프로필 섹션
- 아바타 이미지 (원형, 14x14)
- 유저네임 + 레벨 배지
- **아바타 이름** (예: "귀여운 고양이")
- EXP 프로그레스 바

### Analytics 섹션
- Commits / Posts 통계
- Activity 히트맵 (GitHub 스타일)

---

## 🔗 API 엔드포인트

| 엔드포인트 | 설명 |
|-----------|------|
| `/avatar/me` | 아바타 정보 (level, exp, match_type, growth_stage) |
| `/blog/check` | 블로그 존재 여부 |
| `/analytics` | 커밋/포스트 통계 |
| `/activity` | 활동 히트맵 데이터 |
