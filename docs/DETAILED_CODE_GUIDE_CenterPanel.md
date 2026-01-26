# MainCenterPanel 상세 코드 가이드

## 📌 개요
중앙 패널은 아바타가 있는 방과 메이플스토리 스타일 채팅창으로 구성됩니다.

---

## 🎮 메이플스토리 스타일 채팅창

### 특징
- **반투명 검은색 배경** (`bg-black/70 backdrop-blur-sm`)
- **절대 위치** (`absolute bottom-4 left-4 right-4`)
- **z-index: 10** (아바타보다 위에 표시)
- **최소화/최대화** 토글 기능

### 코드 구조
```javascript
<div className={`absolute bottom-4 left-4 right-4 transition-all duration-300 ${
    chatMinimized ? 'h-12' : 'h-[40%]'
}`} style={{ zIndex: 10 }}>
    <div className="h-full bg-black/70 backdrop-blur-sm rounded-lg border-2 border-gray-600/50">
        {/* Header */}
        <div className="px-4 py-2 bg-gradient-to-r from-gray-800/80 to-gray-700/80">
            <button onClick={() => setChatMinimized(!chatMinimized)}>
                {/* 최소화/최대화 아이콘 */}
            </button>
        </div>
        
        {/* Content */}
        {chatMinimized ? (
            // 최소화: 최신 메시지 1개만
            <div>{chatLogs[chatLogs.length - 1].text}</div>
        ) : (
            // 최대화: 전체 로그
            <div className="overflow-y-auto">
                {chatLogs.map((log) => (...))}
            </div>
        )}
    </div>
</div>
```

---

## 📝 채팅 로그 생성

### Quest 기반 로그
```javascript
const logs = res.data.map((quest, idx) => ({
    id: idx,
    type: quest.done ? 'complete' : 'todo',
    text: quest.done ? `✅ ${quest.text} 완료했어!` : `📝 ${quest.text}`,
    timestamp: new Date(...).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}));
```

### 로그 타입별 색상
- `complete`: 초록색 (`text-green-400`)
- `greeting`: 파란색 (`text-blue-400`)
- `todo`: 주황색 (`text-orange-400`)

---

## 🎨 아바타 영역

### z-index 구조
```
채팅창 (z-index: 10)
  ↑
아바타 (z-index: 1)
  ↑
배경 그리드 (opacity: 0.03)
```

이 구조로 **아바타가 채팅창 뒤로** 지나갈 수 있습니다 (추후 애니메이션용).

---

## 🔄 추후 확장 가능한 기능

1. **아바타 자동 이동**: CSS `@keyframes`로 좌우상하 랜덤 이동
2. **상태 메시지**: "고양이가 돌아다니고 있다" 같은 텍스트 추가
3. **인터랙션**: 클릭 시 반응 애니메이션
