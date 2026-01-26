# 신규 컴포넌트 상세 가이드

## 1️⃣ ChatSidebar.jsx

### 개요
오른쪽에서 슬라이드되는 서랍식 친구 채팅 UI

### 주요 특징
- **슬라이딩 애니메이션**: `transform: translateX(100%)` → `translateX(0)`
- **배경 블러 제거**: 뒤 화면이 선명하게 보임
- **강한 그림자**: `shadow-[0_0_40px_rgba(0,0,0,0.3)]`

### 코드 예시
```javascript
<div className={`fixed top-0 right-0 h-full w-96 bg-white border-l-4 border-gray-300 
    shadow-[0_0_40px_rgba(0,0,0,0.3)] z-50 
    transform transition-transform duration-500 ease-[cubic-bezier(0.4,0,0.2,1)]
    ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>
```

### WebSocket 연결
1. **Presence WS**: 친구 온라인 상태 실시간 추적
2. **Chat WS**: 1:1 채팅 메시지 송수신

---

## 2️⃣ BlogCalendar.jsx

### 개요
블로그 포스팅 날짜를 달력에 표시하고, 연속 포스팅은 선으로 연결

### 주요 기능

#### 1. 연속 포스팅 감지
```javascript
const isConsecutive = (dateStr) => {
    const currentPosts = getPostsForDate(dateStr);
    if (currentPosts.length === 0) return { hasConsecutive: false };

    const prevDate = new Date(date);
    prevDate.setDate(prevDate.getDate() - 1);
    const nextDate = new Date(date);
    nextDate.setDate(nextDate.getDate() + 1);

    const hasPrev = getPostsForDate(prevDateStr).length > 0;
    const hasNext = getPostsForDate(nextDateStr).length > 0;

    return { hasConsecutive: hasPrev || hasNext, hasPrev, hasNext };
};
```

#### 2. 점 vs 선 렌더링
```javascript
{hasConsecutive ? (
    // 선으로 표시
    <div className="w-4 h-[2px]" style={{ backgroundColor: post.color }} />
) : (
    // 점으로 표시
    <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: post.color }} />
)}
```

#### 3. 호버 툴팁
```javascript
{hoveredDate === dateStr && posts.length > 0 && (
    <div className="absolute top-full mt-2 bg-gray-900 text-white px-3 py-2 rounded-lg">
        {posts.map((post) => (
            <div onClick={() => window.open(post.url, '_blank')}>
                포스트 {idx + 1}
            </div>
        ))}
    </div>
)}
```

### 색상 범례
- 블로그 A: 파란색 (`#3b82f6`)
- 블로그 B: 초록색 (`#10b981`)

---

## 🔗 백엔드 연동 (추후)

### 필요한 API
```
GET /blog/posts
Response: [
    { date: "2026-01-20", url: "https://...", blog_id: 1 },
    { date: "2026-01-21", url: "https://...", blog_id: 1 }
]
```

블로그별 색상은 `blog_id % colorPalette.length`로 자동 할당.
