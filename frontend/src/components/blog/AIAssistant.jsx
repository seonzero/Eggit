export default function AIAssistant({
    aiPromptTemplate,
    setAiPromptTemplate,
    userPrompt,
    setUserPrompt,
    isEditMode,
    setIsEditMode,
    onGenerateContent
}) {
    // TODO: 백엔드 API 연동
    // POST /ai/suggest - AI 제안 받기
    // POST /blog/post - 블로그 포스팅
    // PUT /blog/post/{id} - 블로그 수정

    return (
        <div className="w-80 bg-gray-50 p-4 flex flex-col gap-4 overflow-hidden relative">

            {/* AI Template Card */}
            <div className="bg-white rounded-xl p-4 shadow-md border border-gray-200">
                <h3 className="font-bold text-base mb-3 text-gray-700">AI Template</h3>
                <div className="space-y-2">
                    {[
                        { value: "tech-blog", label: "Tech Blog" },
                        { value: "project-doc", label: "Project Doc" },
                        { value: "custom", label: "Custom" }
                    ].map((template) => (
                        <label key={template.value} className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-gray-50">
                            <input
                                type="radio"
                                name="ai-template"
                                value={template.value}
                                checked={aiPromptTemplate === template.value}
                                onChange={(e) => setAiPromptTemplate(e.target.value)}
                                className="w-4 h-4 text-blue-600"
                            />
                            <span className="text-sm">{template.label}</span>
                        </label>
                    ))}
                </div>
            </div>

            {/* User Prompt Card */}
            <div className="bg-white rounded-xl p-4 shadow-md border border-gray-200">
                <label className="block text-sm font-medium mb-2 text-gray-700">User Prompt</label>
                <textarea
                    value={userPrompt}
                    onChange={(e) => setUserPrompt(e.target.value)}
                    placeholder="Ask AI for help..."
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none text-sm"
                />
                <button
                    onClick={onGenerateContent}
                    className="w-full mt-2 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-all shadow-sm hover:shadow-md font-medium text-sm"
                >
                    Generate with AI
                </button>
            </div>

            {/* AI Suggestions Card */}
            <div className="flex-1 bg-white rounded-xl p-4 shadow-md border border-gray-200 flex flex-col min-h-0">
                <label className="block text-sm font-medium mb-2 text-gray-700">AI Suggestions</label>
                <div className="flex-1 border border-gray-300 rounded-lg p-3 overflow-y-auto bg-gray-50">
                    <div className="text-sm space-y-2 text-gray-700">
                        <div>- Recommended Topics</div>
                        <div>- Code Examples</div>
                        <div>- Structure Frame</div>
                    </div>
                </div>
            </div>

            {/* Floating Action Button */}
            <button
                onClick={() => setIsEditMode(!isEditMode)}
                className="w-full py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all shadow-lg hover:shadow-xl hover:scale-105 font-semibold text-sm"
            >
                {isEditMode ? "수정 (Update)" : "게시 (Post)"}
            </button>

        </div>
    );
}
