import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import confetti from "canvas-confetti"; // 축하 효과용
import PostingSettings from "../components/blog/PostingSettings";
import MarkdownEditor from "../components/blog/MarkdownEditor";
import AIAssistant from "../components/blog/AIAssistant";
import FloatingBackButton from "../components/FloatingBackButton";

export default function BlogPostingPage() {
    const [postTitle, setPostTitle] = useState("");
    const [markdownContent, setMarkdownContent] = useState("");
    const [repository, setRepository] = useState("");
    const [category, setCategory] = useState("");
    const [savePath, setSavePath] = useState("");
    const [aiPromptTemplate, setAiPromptTemplate] = useState("tech-blog");
    const [filterPeriod, setFilterPeriod] = useState("1w");
    const [userPrompt, setUserPrompt] = useState("");
    const [isEditMode, setIsEditMode] = useState(false);

    // 🎁 데일리 퀘스트 연동
    const location = useLocation();
    const navigate = useNavigate();
    const [dailyQuestInfo, setDailyQuestInfo] = useState(null);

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

    const handleGenerateContent = (prompt) => {
        // 백엔드 AI API 호출
        const token = localStorage.getItem('access_token');
        // axios.post(`${import.meta.env.VITE_API_URL}/ai/generate`, { ... })
        console.log('Generating content with AI...', { aiPromptTemplate, userPrompt: prompt || userPrompt });
        // NOTE: 실제 AI API는 비용 문제로 구현이 지연될 수 있음. 일단은 로그만 남김.
    };

    return (
        <>
            <FloatingBackButton />
            <div className="h-screen bg-gray-50 flex overflow-hidden">
                <PostingSettings
                    repository={repository}
                    setRepository={setRepository}
                    filterPeriod={filterPeriod}
                    setFilterPeriod={setFilterPeriod}
                    savePath={savePath}
                    setSavePath={setSavePath}
                />

                <MarkdownEditor
                    category={category}
                    setCategory={setCategory}
                    postTitle={postTitle}
                    setPostTitle={setPostTitle}
                    markdownContent={markdownContent}
                    setMarkdownContent={setMarkdownContent}
                    onSave={handleSavePost} // 저장 핸들러 전달
                />

                <AIAssistant
                    aiPromptTemplate={aiPromptTemplate}
                    setAiPromptTemplate={setAiPromptTemplate}
                    userPrompt={userPrompt}
                    setUserPrompt={setUserPrompt}
                    isEditMode={isEditMode}
                    setIsEditMode={setIsEditMode}
                    onGenerateContent={handleGenerateContent}
                />
            </div>
        </>
    );
}
