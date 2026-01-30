# 🎁 데일리 블로그 챌린지 - 프론트엔드 통합 가이드

## 📌 개요
백엔드에서 **"데일리 블로그 챌린지"** 기능을 완성했습니다.  
이 문서는 프론트엔드 팀원이 백엔드 변경사항을 받아서 **동일한 기능을 구현**하기 위한 상세 가이드입니다.

---

## 🔧 필수 패키지 설치

프론트엔드 프로젝트에서 다음 패키지를 설치해야 합니다:

```bash
cd frontend
npm install canvas-confetti
```

**이유**: 퀘스트 완료 시 축하 효과(confetti)를 표시하기 위해 필요합니다.

---

## 📂 수정된 파일 목록

### 1. `frontend/src/components/MainCenterPanel.jsx`
### 2. `frontend/src/pages/BlogPostingPage.jsx`
### 3. `frontend/src/components/blog/MarkdownEditor.jsx`

---

## 📝 상세 수정 내용

---

### ✅ 1. `MainCenterPanel.jsx` - 선물 상자 기능 구현

#### **변경 사항**
- 선물 상자 버튼 클릭 시 백엔드 API 호출
- AI 추천 주제를 모달로 표시
- "지금 쓰러 가기" 버튼으로 블로그 작성 페이지 이동

#### **추가할 State**
```javascript
// 🎁 선물 상자 관련 state
const [giftModalOpen, setGiftModalOpen] = useState(false);
const [giftData, setGiftData] = useState(null);
const [giftLoading, setGiftLoading] = useState(false);
```

#### **추가할 함수**
```javascript
// 🎁 선물 상자 클릭 핸들러
const handleGiftBoxClick = async () => {
    setGiftLoading(true);
    const token = localStorage.getItem('access_token');
    
    try {
        const response = await axios.get(
            `${import.meta.env.VITE_API_URL}/quests/daily-blog-challenge`,
            { headers: { Authorization: `Bearer ${token}` } }
        );
        
        setGiftData(response.data);
        setGiftModalOpen(true);
        
        // 로그 추가
        const newLog = {
            id: `gift-${Date.now()}`,
            type: 'complete',
            text: response.data.status === 'COMPLETED' 
                ? '🎁 오늘의 챌린지를 이미 완료했어요!'
                : '🎁 새로운 블로그 주제를 받았어요!',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setChatLogs(prev => [...prev.slice(-19), newLog]);
    } catch (error) {
        console.error('Gift box error:', error);
        alert('선물 상자를 여는 중 오류가 발생했습니다.');
    } finally {
        setGiftLoading(false);
    }
};
```

#### **선물 상자 버튼 수정**
기존:
```javascript
<button
    onClick={() => alert("🎉 선물이 도착했습니다! (기능 준비 중)")}
    className="..."
>
    🎁
</button>
```

변경 후:
```javascript
<button
    onClick={handleGiftBoxClick}
    disabled={giftLoading}
    className="absolute right-8 bottom-[36%] w-14 h-14 bg-white border-4 border-yellow-400 rounded-2xl shadow-xl flex items-center justify-center text-3xl cursor-pointer hover:scale-110 active:scale-90 transition-transform z-30 disabled:opacity-50"
    title="데일리 블로그 챌린지"
>
    {giftLoading ? '⏳' : '🎁'}
</button>
```

#### **모달 UI 추가**
컴포넌트 return 문 마지막 `</div>` 직전에 추가:

```javascript
{/* 🎁 선물 상자 모달 */}
{giftModalOpen && giftData && (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50" onClick={() => setGiftModalOpen(false)}>
        <div className="bg-gradient-to-br from-yellow-50 to-orange-50 rounded-3xl p-8 max-w-md w-full mx-4 shadow-2xl border-4 border-yellow-400" onClick={(e) => e.stopPropagation()}>
            {giftData.status === 'COMPLETED' ? (
                // 이미 완료한 경우
                <>
                    <div className="text-center">
                        <div className="text-6xl mb-4 animate-bounce">💝</div>
                        <h2 className="text-2xl font-bold text-gray-800 mb-4">오늘의 챌린지 완료!</h2>
                        <p className="text-gray-700 text-lg mb-6">{giftData.message}</p>
                        <div className="bg-yellow-100 border-2 border-yellow-400 rounded-xl p-4">
                            <p className="text-sm text-gray-600">획득한 경험치</p>
                            <p className="text-3xl font-bold text-yellow-600">+{giftData.exp_reward} EXP</p>
                        </div>
                    </div>
                    <button
                        onClick={() => setGiftModalOpen(false)}
                        className="mt-6 w-full bg-yellow-400 hover:bg-yellow-500 text-gray-800 font-bold py-3 px-6 rounded-xl transition-colors"
                    >
                        닫기
                    </button>
                </>
            ) : (
                // 새로운 주제 추천
                <>
                    <div className="text-center mb-6">
                        <div className="text-5xl mb-3">🎁✨</div>
                        <h2 className="text-2xl font-bold text-gray-800">오늘의 블로그 챌린지</h2>
                    </div>
                    
                    {giftData.suggestion && (
                        <div className="space-y-4">
                            <div className="bg-white rounded-xl p-5 border-2 border-yellow-300">
                                <p className="text-sm text-gray-500 mb-2">AI 추천 메시지</p>
                                <p className="text-gray-800 font-medium leading-relaxed">{giftData.suggestion.message}</p>
                            </div>
                            
                            <div className="bg-gradient-to-r from-yellow-100 to-orange-100 rounded-xl p-5 border-2 border-yellow-400">
                                <p className="text-sm text-gray-600 mb-2">📝 추천 제목</p>
                                <p className="text-lg font-bold text-gray-900">{giftData.suggestion.title}</p>
                            </div>
                            
                            <div className="bg-white rounded-xl p-5 border-2 border-yellow-300">
                                <p className="text-sm text-gray-600 mb-3">🔑 핵심 키워드</p>
                                <div className="flex flex-wrap gap-2">
                                    {giftData.suggestion.keywords?.map((keyword, idx) => (
                                        <span key={idx} className="bg-yellow-200 text-gray-800 px-3 py-1 rounded-full text-sm font-medium">
                                            {keyword}
                                        </span>
                                    ))}
                                </div>
                            </div>
                            
                            <div className="bg-green-50 border-2 border-green-300 rounded-xl p-4 text-center">
                                <p className="text-sm text-gray-600">완료 시 획득 경험치</p>
                                <p className="text-2xl font-bold text-green-600">+{giftData.exp_reward} EXP</p>
                            </div>
                        </div>
                    )}
                    
                    <div className="mt-6 flex gap-3">
                        <button
                            onClick={() => setGiftModalOpen(false)}
                            className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-3 px-6 rounded-xl transition-colors"
                        >
                            나중에
                        </button>
                        <button
                            onClick={() => {
                                setGiftModalOpen(false);
                                navigate('/blog/post', { 
                                    state: { 
                                        suggestion: giftData.suggestion,
                                        isDailyChallenge: true
                                    } 
                                });
                            }}
                            className="flex-1 bg-yellow-400 hover:bg-yellow-500 text-gray-800 font-bold py-3 px-6 rounded-xl transition-colors"
                        >
                            지금 쓰러 가기 ✍️
                        </button>
                    </div>
                </>
            )}
        </div>
    </div>
)}
```

---

### ✅ 2. `BlogPostingPage.jsx` - 블로그 작성 페이지 통합

#### **Import 추가**
```javascript
import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import confetti from "canvas-confetti"; // 축하 효과용
```

#### **추가할 State 및 Hook**
```javascript
// 🎁 데일리 퀘스트 연동
const location = useLocation();
const navigate = useNavigate();
const [dailyQuestInfo, setDailyQuestInfo] = useState(null);
```

#### **초기 데이터 로드 (useEffect 추가)**
```javascript
// 초기 데이터 로드 (AI 추천 주제 등)
useEffect(() => {
    if (location.state?.suggestion) {
        const { title, topic, keywords } = location.state.suggestion;
        setPostTitle(title);
        
        // 마크다운 초기 템플릿 생성
        const initialContent = `
> 💡 Recommended Topic: **${topic}**

## Introduction
(여기에 소개를 작성하세요)

## Keywords
${keywords.map(k => `- ${k}`).join('\n')}

## Main Content
(본문을 작성하세요)
`;
        setMarkdownContent(initialContent.trim());
        setDailyQuestInfo(location.state);
    }
}, [location.state]);
```

#### **블로그 저장 핸들러 추가**
```javascript
// 블로그 포스팅 저장 핸들러
const handleSavePost = async () => {
    if (!postTitle || !markdownContent) {
        alert("제목과 내용을 모두 입력해주세요!");
        return;
    }

    const token = localStorage.getItem('access_token');
    try {
        // 1. 블로그 포스트 저장 (현재는 더미 API 호출)
        await axios.post(
            `${import.meta.env.VITE_API_URL}/blog/post`,
            {
                title: postTitle,
                content: markdownContent,
                repository: repository,
                path: savePath
            },
            { headers: { Authorization: `Bearer ${token}` } }
        );

        // 2. 데일리 퀘스트 완료 처리 (조건부)
        if (dailyQuestInfo?.isDailyChallenge) {
            try {
                const questRes = await axios.post(
                    `${import.meta.env.VITE_API_URL}/quests/complete`,
                    { title: "Daily Blog Challenge" }, // 백엔드 Enum: QuestTitle.DAILY_BLOG_CHALLENGE
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                
                // 축하 효과 🎉
                confetti({
                    particleCount: 150,
                    spread: 70,
                    origin: { y: 0.6 }
                });
                
                alert(`🎉 퀘스트 완료! +${questRes.data.exp_gained || 30} EXP 획득!`);
            } catch (questErr) {
                console.error("Quest completion failed", questErr);
                // 퀘스트 실패해도 글은 저장된 것이므로 넘어감
            }
        } else {
            alert("블로그 포스트가 저장되었습니다!");
        }

        // 메인 페이지로 이동
        navigate('/');

    } catch (error) {
        console.error("Post save failed", error);
        alert("포스팅 저장 중 오류가 발생했습니다.");
    }
};
```

#### **MarkdownEditor에 onSave prop 전달**
```javascript
<MarkdownEditor
    category={category}
    setCategory={setCategory}
    postTitle={postTitle}
    setPostTitle={setPostTitle}
    markdownContent={markdownContent}
    setMarkdownContent={setMarkdownContent}
    onSave={handleSavePost} // 저장 핸들러 전달
/>
```

---

### ✅ 3. `MarkdownEditor.jsx` - 저장 버튼 추가

#### **Import 추가**
```javascript
import {
    Bold,
    Italic,
    Code,
    List,
    ListOrdered,
    Heading1,
    Heading2,
    Quote,
    Link as LinkIcon,
    Image,
    Eye,
    FileCode,
    Save, // 🆕 추가
} from "lucide-react";
```

#### **Props에 onSave 추가**
```javascript
export default function MarkdownEditor({
    category,
    setCategory,
    postTitle,
    setPostTitle,
    markdownContent,
    setMarkdownContent,
    onSave // 🆕 추가
}) {
```

#### **헤더에 Post 버튼 추가**
기존 헤더 부분을 다음과 같이 수정:

```javascript
{/* Header */}
<div className="px-4 py-3 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
    <h3 className="font-bold text-lg text-gray-800">Markdown Editor</h3>

    <div className="flex gap-2">
        <div className="flex gap-1 bg-gray-200 rounded-lg p-1">
            <button
                onClick={() => setViewMode('code')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${viewMode === 'code'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-800'
                    }`}
            >
                <FileCode size={16} />
                Code
            </button>
            <button
                onClick={() => setViewMode('preview')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${viewMode === 'preview'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-800'
                    }`}
            >
                <Eye size={16} />
                Preview
            </button>
        </div>
        
        <button
            onClick={onSave}
            className="flex items-center gap-1 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-bold shadow-sm transition-colors"
        >
            <Save size={16} />
            Post
        </button>
    </div>
</div>
```

---

## 🔗 백엔드 API 명세

### 1. **선물 상자 API (AI 주제 추천)**
```
GET /api/v1/quests/daily-blog-challenge
Headers: Authorization: Bearer {token}
```

**응답 (새로운 주제):**
```json
{
  "status": "IN_PROGRESS",
  "suggestion": {
    "topic": "FastAPI 비동기 처리 최적화",
    "title": "FastAPI에서 asyncio 활용하기",
    "keywords": ["asyncio", "FastAPI", "performance"],
    "message": "최근에 Python과 FastAPI를 많이 사용하셨네요! 🐍 방금 커밋하신 비동기 처리 코드를 바탕으로 이런 글을 써보면 어떨까요?"
  },
  "exp_reward": 30
}
```

**응답 (이미 완료):**
```json
{
  "status": "COMPLETED",
  "message": "오늘의 챌린지를 이미 완료했습니다! 내일 봐요! 💝",
  "exp_reward": 30
}
```

### 2. **퀘스트 완료 API**
```
POST /api/v1/quests/complete
Headers: Authorization: Bearer {token}
Body: { "title": "Daily Blog Challenge" }
```

**응답:**
```json
{
  "message": "Quest completed successfully!",
  "exp_gained": 30
}
```

---

## 🧪 테스트 시나리오

### 1. **선물 상자 클릭**
- 메인 페이지에서 우측 하단 🎁 아이콘 클릭
- AI 추천 주제가 모달로 표시되는지 확인
- "지금 쓰러 가기" 버튼 클릭

### 2. **블로그 작성 페이지**
- 제목과 내용이 AI 추천 데이터로 자동 채워져 있는지 확인
- 내용 수정 후 우상단 "Post" 버튼 클릭

### 3. **퀘스트 완료**
- Confetti 효과가 터지는지 확인
- "🎉 퀘스트 완료! +30 EXP 획득!" 알림 확인
- 메인 페이지로 자동 이동 확인
- 우측 퀘스트 목록에 "Daily Blog Challenge"가 체크 표시되어 있는지 확인

### 4. **재클릭 테스트**
- 같은 날 선물 상자를 다시 클릭하면 "오늘의 챌린지를 이미 완료했습니다!" 메시지 확인

---

## ⚠️ 주의사항

1. **환경 변수 확인**
   - `VITE_API_URL`이 올바르게 설정되어 있는지 확인하세요.

2. **토큰 관리**
   - `localStorage.getItem('access_token')`으로 토큰을 가져옵니다.
   - 토큰이 없으면 API 호출이 실패합니다.

3. **블로그 저장 API**
   - 현재 `/api/v1/blog/post` API는 더미입니다.
   - 실제 블로그 저장 API가 구현되면 해당 엔드포인트로 변경하세요.

4. **패키지 설치 필수**
   - `canvas-confetti` 패키지를 반드시 설치해야 합니다.
   - 설치하지 않으면 빌드 오류가 발생합니다.

---

## 📦 커밋 가이드

프론트엔드 변경사항을 커밋할 때 다음 메시지를 사용하세요:

```bash
git add frontend/
git commit -m "feat: 데일리 블로그 챌린지 프론트엔드 통합

- 선물 상자 클릭 시 AI 주제 추천 모달 표시
- 블로그 작성 페이지에 AI 추천 데이터 자동 채우기
- 포스트 저장 시 퀘스트 완료 API 자동 호출
- Confetti 축하 효과 추가
- canvas-confetti 패키지 추가"
```

---

## 🎯 완성 체크리스트

- [ ] `canvas-confetti` 패키지 설치 완료
- [ ] `MainCenterPanel.jsx` 수정 완료
- [ ] `BlogPostingPage.jsx` 수정 완료
- [ ] `MarkdownEditor.jsx` 수정 완료
- [ ] 로컬 테스트 완료 (선물 상자 → 블로그 작성 → 퀘스트 완료)
- [ ] Confetti 효과 정상 작동 확인
- [ ] 퀘스트 목록에 완료 표시 확인
- [ ] 커밋 및 푸시 완료

---

## 💬 문의사항

구현 중 문제가 발생하면 백엔드 팀원에게 문의하세요!

**백엔드 API 테스트 방법:**
```bash
# 선물 상자 API 테스트
curl -H "Authorization: Bearer {your_token}" \
  http://localhost:8000/api/v1/quests/daily-blog-challenge

# 퀘스트 완료 API 테스트
curl -X POST -H "Authorization: Bearer {your_token}" \
  -H "Content-Type: application/json" \
  -d '{"title": "Daily Blog Challenge"}' \
  http://localhost:8000/api/v1/quests/complete
```

---

**작성자**: 백엔드 팀  
**작성일**: 2026-01-29  
**버전**: 1.0
