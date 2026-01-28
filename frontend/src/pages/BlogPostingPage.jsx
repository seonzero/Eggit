import { useState } from "react";
import axios from "axios";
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
        console.log('Generating content with AI...', { aiPromptTemplate, userPrompt: prompt || userPrompt });
    };

    const handleBlogPost = async () => {
        if (!postTitle || !markdownContent) {
            alert("제목과 내용을 입력해주세요.");
            return;
        }

        const token = localStorage.getItem('access_token');
        if (!token) {
            alert("로그인이 필요합니다.");
            return;
        }

        try {
            const response = await axios.post(`${import.meta.env.VITE_API_URL}/blog/post`, {
                repository_name: repository, // 현재는 repo ID나 이름이 들어옴
                title: postTitle
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            console.log("Post success:", response.data);
            alert("블로그 게시 기록이 저장되었습니다! (달력에서 확인 가능)");
            // 추가적으로 실제 GitHub API로 파일을 Push하는 로직이 여기에 올 수 있음
        } catch (error) {
            console.error("Post failed:", error);
            alert("게시 기록 저장에 실패했습니다.");
        }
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
                    onBlogPost={handleBlogPost}
                />
            </div>
        </>
    );
}
