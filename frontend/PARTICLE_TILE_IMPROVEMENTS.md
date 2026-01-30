# 파티클 & 타일 디자인 개선

## ✅ 완료된 작업

### 1. ✨ **파티클 가시성 대폭 개선**

**문제:**
- 파티클이 너무 작고 색이 연해서 안 보임
- 애니메이션이 너무 빠름

**해결:**
```css
.particle {
  font-size: 32px;  /* 기존: 12-20px → 32px로 증가 */
  filter: drop-shadow(0 0 8px rgba(255, 215, 0, 0.8));  /* 황금빛 글로우 효과 */
  animation: particle-fly 1.5s;  /* 기존: 1.2s → 1.5s로 증가 */
}

@keyframes particle-fly {
  0% { transform: scale(1.5); }  /* 시작 크기 증가 */
  50% { transform: scale(1.2); opacity: 1; }  /* 중간에도 선명하게 */
  100% { transform: scale(0.5); opacity: 0; }
}
```

**개선 사항:**
- ✅ 파티클 크기 **2.5배 증가** (12-20px → 32px)
- ✅ **황금빛 글로우 효과** 추가 (drop-shadow)
- ✅ 애니메이션 시간 **25% 증가** (1.2s → 1.5s)
- ✅ 중간 단계에서 opacity 유지 (0.8 → 1.0)
- ✅ 최소 **3개 이상** 파티클 보장

---

### 2. 🎨 **타일 기반 보더 디자인**

**참고 이미지:**
- 레트로 게임 스타일의 패널 디자인
- 128x128 타일 이미지 사용
- 9-slice 방식으로 늘려서 사용

**구현:**
```css
.panel-border {
  border-style: solid;
  border-width: 16px;
  border-image-source: url('/src/assets/images/Tile.png');
  border-image-slice: 32 fill;  /* 128px의 1/4 = 32px */
  border-image-width: 16px;
  border-image-repeat: round;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.panel-border-alt {
  /* Tile2.png 사용 (대체 스타일) */
  border-image-source: url('/src/assets/images/Tile2.png');
  /* 나머지 동일 */
}
```

**사용 방법:**
```javascript
// 기본: Tile.png 사용
<Panel>내용</Panel>

// Tile 사용 안 함 (기존 스타일)
<Panel useTile={false}>내용</Panel>
```

**적용 위치:**
- ✅ LeftSidePanel
- ✅ RightSidePanel
- ✅ MainCenterPanel
- ✅ 모든 Panel 컴포넌트

---

## 📋 수정된 파일

1. ✅ `frontend/src/index.css`
   - 파티클 크기 및 효과 개선
   - 타일 보더 스타일 추가

2. ✅ `frontend/src/components/CommonUI.jsx`
   - Panel 컴포넌트에 `useTile` prop 추가
   - 기본값: `useTile={true}`

3. ✅ `frontend/src/components/RightSidePanel.jsx`
   - 파티클 생성 시 인라인 font-size 제거
   - 애니메이션 시간 1.5초로 증가

---

## 🎯 테스트 체크리스트

### 파티클 효과
- [ ] 퀘스트 완료 클릭
- [ ] **큰 파티클(32px)** 확인
- [ ] **황금빛 글로우** 확인
- [ ] **부드러운 애니메이션** 확인 (1.5초)
- [ ] 최소 3개 이상 생성 확인
- [ ] EXP 바로 정확히 날아가는지 확인

### 타일 보더
- [ ] 모든 패널에 타일 보더 적용 확인
- [ ] 코너 부분이 잘 늘어나는지 확인
- [ ] 그림자 효과 확인
- [ ] 다양한 패널 크기에서 테스트

---

## 🎨 디자인 상세

### 파티클 효과
```
크기: 32px (이모지 크기)
색상: ✨ (기본 이모지 색상)
효과: 황금빛 글로우 (8px blur, 80% opacity)
애니메이션:
  - 시작: 1.5배 크기
  - 중간: 1.2배 크기, 완전 불투명
  - 끝: 0.5배 크기, 투명
```

### 타일 보더
```
타일 크기: 128x128px
보더 두께: 16px
슬라이스: 32px (128/4)
반복: round (균등 분배)
그림자: 0 4px 6px rgba(0,0,0,0.1)
```

---

## 🔧 커스터마이징

### 다른 타일 사용하기
```javascript
// CSS에서 직접 클래스 사용
<div className="panel-border-alt">
  {/* Tile2.png 사용 */}
</div>
```

### 파티클 색상 변경
```css
/* index.css에서 */
.particle {
  filter: drop-shadow(0 0 8px rgba(59, 130, 246, 0.8));  /* 파란색 글로우 */
}
```

### 파티클 크기 조정
```css
.particle {
  font-size: 40px;  /* 더 크게 */
}
```

---

## 📊 성능 최적화

- ✅ 파티클 자동 제거 (1.5초 후)
- ✅ 최대 15개로 제한
- ✅ CSS 애니메이션 사용 (GPU 가속)
- ✅ pointer-events: none (이벤트 차단 안 함)

---

모든 수정은 **프론트엔드에서만** 완료되었습니다! 🎉
