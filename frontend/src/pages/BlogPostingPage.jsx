import { useState } from "react";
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
