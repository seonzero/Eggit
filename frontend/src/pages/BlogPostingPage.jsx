import { useState } from "react";
import PostingSettings from "../components/blog/PostingSettings";
import MarkdownEditor from "../components/blog/MarkdownEditor";
import AIAssistant from "../components/blog/AIAssistant";
import FloatingBackButton from "../components/FloatingBackButton";

export default function BlogPostingPage() {
    const [postTitle, setPostTitle] = useState("");
    const [markdownContent, setMarkdownContent] = useState(`# Introduction

\`\`\`
Sample code block
begin
  airi = "-+" czrd
  text content
\`\`\`

## suggestion block

samplex= frame

text content`);
    const [repository, setRepository] = useState("");
    const [category, setCategory] = useState("");
    const [savePath, setSavePath] = useState("");
    const [aiPromptTemplate, setAiPromptTemplate] = useState("tech-blog");
    const [filterPeriod, setFilterPeriod] = useState("1w");
    const [userPrompt, setUserPrompt] = useState("");
    const [isEditMode, setIsEditMode] = useState(false);

    const handleGenerateContent = () => {
        // TODO: 백엔드 AI API 호출
        // POST /ai/generate
        console.log('Generating content with AI...', { aiPromptTemplate, userPrompt });
        // AI 응답을 markdownContent에 추가 또는 대체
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
