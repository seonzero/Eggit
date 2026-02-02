import { useState, useRef, useEffect } from "react";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import {
    Bold, Italic, Code, List, ListOrdered, Heading1, Heading2, Quote, Link as LinkIcon, Image, Eye, FileCode, UploadCloud, Save,
    RotateCcw, User, Bot, FileSearch
} from "lucide-react";

export default function MarkdownEditor({
    category, setCategory,
    postTitle, setPostTitle,
    markdownContent, setMarkdownContent,
    onUpload, isUploadLoading, onAddImage,
    
    // [New Props] 독립적 데이터 스왑을 위한 props
    uploadPath,
    onRestoreUser, // 사용자 작업 복원 핸들러
    onRestoreAI,   // AI 결과 복원 핸들러
    hasUserWorkspace, // 사용자 저장 데이터 존재 여부
    hasAIHistory      // AI 데이터 존재 여부
}) {
    const [viewMode, setViewMode] = useState('code'); // code | preview
    const [sourceMode, setSourceMode] = useState('user'); // user | ai
    const textareaRef = useRef(null);

    // [Mode Switch Handler] 탭 변경 시 데이터 스왑
    const handleModeSwitch = (mode) => {
        if (mode === sourceMode) return;
        
        // 1. 모드 변경 전 현재 상태를 User Workspace에 저장 (Auto-Save 개념)
        if (sourceMode === 'user') {
             // 여기서 부모 컴포넌트의 상태 저장 로직을 트리거할 수 있다면 좋음.
             // 현재는 onUpload가 서버 통신까지 하므로 생략하거나, 
             // 별도의 handleSaveWorkspace prop을 받아서 호출하는 것이 이상적임.
        }

        if (mode === 'user') {
            onRestoreUser();
        } else {
            onRestoreAI();
        }
        setSourceMode(mode);
    };

    // --- 1. 마크다운 문법 삽입 헬퍼 함수 ---
    const insertMarkdown = (before, after = '', placeholder = '') => {
        const textarea = textareaRef.current;
        if (!textarea) return;

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const selectedText = markdownContent.substring(start, end);
        const textToInsert = selectedText || placeholder;

        const newText =
            markdownContent.substring(0, start) +
            before + textToInsert + after +
            markdownContent.substring(end);

        setMarkdownContent(newText);

        setTimeout(() => {
            textarea.focus();
            const newCursorPos = start + before.length + textToInsert.length;
            textarea.setSelectionRange(newCursorPos, newCursorPos);
        }, 0);
    };

    const insertLineMarkdown = (prefix) => {
        const textarea = textareaRef.current;
        if (!textarea) return;

        const start = textarea.selectionStart;
        const beforeCursor = markdownContent.substring(0, start);
        const lineStart = beforeCursor.lastIndexOf('\n') + 1;

        const newText =
            markdownContent.substring(0, lineStart) +
            prefix +
            markdownContent.substring(lineStart);

        setMarkdownContent(newText);

        setTimeout(() => {
            textarea.focus();
            const newCursorPos = start + prefix.length;
            textarea.setSelectionRange(newCursorPos, newCursorPos);
        }, 0);
    };

    // --- Drag & Drop ---
    const handleDrop = (e) => {
        e.preventDefault();
        const files = e.dataTransfer.files;
        if (files && files.length > 0) {
            const file = files[0];
            if (!file.type.startsWith('image/')) return;
            const blobUrl = onAddImage(file);
            insertMarkdown(`\n\n![${file.name}](${blobUrl})\n\n`, '', '');
        }
    };

    // --- Keyboard Shortcuts ---
    useEffect(() => {
        const textarea = textareaRef.current;
        if (!textarea) return;
        const handleKeyDown = (e) => {
            if (e.ctrlKey || e.metaKey) {
                const key = e.key.toLowerCase();
                if (key === 's') {
                    e.preventDefault();
                    if (onUpload && !isUploadLoading) onUpload();
                    return;
                }
                if (viewMode !== 'code') return;
                switch (key) {
                    case 'b': e.preventDefault(); insertMarkdown('**', '**', 'bold text'); break;
                    case 'i': e.preventDefault(); insertMarkdown('*', '*', 'italic text'); break;
                    case 'k': e.preventDefault(); insertMarkdown('[', '](url)', 'link text'); break;
                    case 'e': e.preventDefault(); insertMarkdown('`', '`', 'code'); break;
                    case '1': e.preventDefault(); insertLineMarkdown('# '); break;
                    case '2': e.preventDefault(); insertLineMarkdown('## '); break;
                    case 'l': e.preventDefault(); insertLineMarkdown('- '); break;
                    case 'o': e.preventDefault(); insertLineMarkdown('1. '); break;
                }
            }
        };
        textarea.addEventListener('keydown', handleKeyDown);
        return () => textarea.removeEventListener('keydown', handleKeyDown);
    }, [viewMode, markdownContent, onUpload, isUploadLoading]);

    const toolbarButtons = [
        { Icon: Heading1, title: "Heading 1 (Ctrl+1)", action: () => insertLineMarkdown('# ') },
        { Icon: Heading2, title: "Heading 2 (Ctrl+2)", action: () => insertLineMarkdown('## ') },
        { Icon: Bold, title: "Bold (Ctrl+B)", action: () => insertMarkdown('**', '**', 'bold text') },
        { Icon: Italic, title: "Italic (Ctrl+I)", action: () => insertMarkdown('*', '*', 'italic text') },
        { Icon: Code, title: "Inline Code (Ctrl+E)", action: () => insertMarkdown('`', '`', 'code') },
        { Icon: Quote, title: "Quote", action: () => insertLineMarkdown('> ') },
        { Icon: List, title: "Bullet List (Ctrl+L)", action: () => insertLineMarkdown('- ') },
        { Icon: ListOrdered, title: "Numbered List (Ctrl+O)", action: () => insertLineMarkdown('1. ') },
        { Icon: LinkIcon, title: "Link (Ctrl+K)", action: () => insertMarkdown('[', '](url)', 'link text') },
        { Icon: Image, title: "Image", action: () => insertMarkdown('\n\n![alt text](', ')\n\n', 'image.jpg') },
    ];

    return (
        <div className="flex-1 bg-gray-50 p-4 flex flex-col h-full overflow-hidden">
            
            {/* Top Info & Mode Switcher */}
            <div className="flex justify-between items-end mb-2 px-1">
                <div className="text-xs text-gray-500 flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-700 bg-white px-2 py-1 rounded border shadow-sm">Save Path:</span>
                        <code className="text-blue-600 bg-blue-50 px-2 py-1 rounded border border-blue-100 font-mono text-[11px]">
                            {uploadPath || "Unsaved"}
                        </code>
                    </div>
                </div>

                {/* Mode Tabs (User vs AI) */}
                <div className="flex bg-gray-200 p-1 rounded-lg">
                    <button
                        onClick={() => handleModeSwitch('user')}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
                            sourceMode === 'user' 
                                ? 'bg-white text-gray-800 shadow-sm' 
                                : 'text-gray-500 hover:text-gray-700'
                        }`}
                        title="내가 작성하거나 저장한 내용"
                    >
                        <User size={12}/> 내 작업
                        {hasUserWorkspace && <span className="w-1.5 h-1.5 rounded-full bg-green-500"/>}
                    </button>
                    <button
                        onClick={() => handleModeSwitch('ai')}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
                            sourceMode === 'ai' 
                                ? 'bg-white text-purple-700 shadow-sm' 
                                : 'text-gray-500 hover:text-gray-700'
                        }`}
                        title="AI가 생성한 최신 초안"
                    >
                        <Bot size={12}/> AI 초안
                        {hasAIHistory && <span className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-pulse"/>}
                    </button>
                </div>
            </div>

            <div className="flex-1 bg-white rounded-xl shadow-md border border-gray-200 flex flex-col overflow-hidden">

                {/* Header */}
                <div className="px-4 py-3 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
                    <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2">
                        Markdown Editor
                        {isUploadLoading && <span className="text-xs font-normal text-blue-500 animate-pulse">Saving...</span>}
                    </h3>

                    <div className="flex items-center gap-3">
                        <button
                            onClick={onUpload}
                            disabled={isUploadLoading}
                            className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-sm font-bold transition-all ${
                                isUploadLoading 
                                ? 'bg-gray-200 text-gray-400 cursor-not-allowed' 
                                : 'bg-teal-500 text-white hover:bg-teal-600 shadow-sm'
                            }`}
                            title="Save Workspace & Upload (Ctrl+S)"
                        >
                            <Save size={16} /> Save
                        </button>

                        <div className="w-px h-5 bg-gray-300 mx-1" />

                        <div className="flex gap-1 bg-gray-200 rounded-lg p-1">
                            <button onClick={() => setViewMode('code')} className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${viewMode === 'code' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600'}`}>
                                <FileCode size={16} /> Code
                            </button>
                            <button onClick={() => setViewMode('preview')} className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${viewMode === 'preview' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600'}`}>
                                <Eye size={16} /> Preview
                            </button>
                        </div>
                    </div>
                </div>

                {/* Toolbar */}
                {viewMode === 'code' && (
                    <div className="px-4 py-2 flex items-center gap-1 border-b border-gray-200 bg-gray-50 flex-wrap">
                        {toolbarButtons.map(({ Icon, title, action }, idx) => (
                            <button key={idx} onClick={action} className="p-1.5 hover:bg-gray-200 rounded-lg transition-colors text-gray-600" title={title}>
                                <Icon size={18} />
                            </button>
                        ))}
                        <div className="w-px h-6 bg-gray-300 mx-2" />
                        <button onClick={() => insertMarkdown('\n```javascript\n', '\n```\n', 'code here')} className="px-2 py-1 hover:bg-gray-200 rounded-lg transition-colors text-xs font-medium border border-gray-300 text-gray-600">Code Block</button>
                        <button onClick={() => insertMarkdown('$$ ', ' $$', 'math equation')} className="px-2 py-1 hover:bg-gray-200 rounded-lg transition-colors text-xs font-medium border border-gray-300 text-gray-600 ml-1">Math</button>
                    </div>
                )}

                {/* Meta Inputs */}
                <div className="px-4 py-3 border-b border-gray-200 bg-white">
                    <div className="flex gap-4">
                        <div className="flex-1">
                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Category</label>
                            <input type="text" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g., Python, React" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-gray-50 focus:bg-white"/>
                        </div>
                        <div className="flex-[3]">
                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Title</label>
                            <input type="text" value={postTitle} onChange={(e) => setPostTitle(e.target.value)} placeholder="Post Title" className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-bold bg-gray-50 focus:bg-white"/>
                        </div>
                    </div>
                </div>

                {/* Editor Body */}
                <div className="flex-1 overflow-hidden bg-white flex flex-col">
                    {viewMode === 'code' ? (
                        <div className="flex-1 p-0 overflow-hidden relative">
                            <textarea
                                ref={textareaRef}
                                value={markdownContent}
                                onChange={(e) => setMarkdownContent(e.target.value)}
                                onDrop={handleDrop}
                                onDragOver={(e) => e.preventDefault()}
                                className="w-full h-full p-4 border-none focus:ring-0 font-mono text-sm resize-none leading-relaxed custom-scrollbar outline-none"
                                placeholder="Start writing here... (Drag & Drop images supported)"
                                spellCheck={false}
                            />
                        </div>
                    ) : (
                        <div className="flex-1 p-6 overflow-y-auto custom-scrollbar bg-white">
                            {/* [FIX] Markdown Preview Style & Code Highlight */}
                            <div className="prose prose-sm sm:prose lg:prose-lg max-w-none text-gray-800">
                                <ReactMarkdown 
                                    remarkPlugins={[remarkGfm]} 
                                    components={{
                                        code({node, inline, className, children, ...props}) {
                                            const match = /language-(\w+)/.exec(className || '')
                                            return !inline && match ? (
                                                <SyntaxHighlighter
                                                    style={vscDarkPlus}
                                                    language={match[1]}
                                                    PreTag="div"
                                                    {...props}
                                                >
                                                    {String(children).replace(/\n$/, '')}
                                                </SyntaxHighlighter>
                                            ) : (
                                                <code className="bg-gray-100 text-red-500 px-1 py-0.5 rounded font-mono text-sm" {...props}>
                                                    {children}
                                                </code>
                                            )
                                        },
                                        // 기본 스타일링 강화 (Tailwind Typography 플러그인이 없을 경우를 대비)
                                        h1: ({node, ...props}) => <h1 className="text-3xl font-bold border-b pb-2 mb-4 mt-6" {...props} />,
                                        h2: ({node, ...props}) => <h2 className="text-2xl font-bold border-b pb-1 mb-3 mt-5" {...props} />,
                                        h3: ({node, ...props}) => <h3 className="text-xl font-bold mb-2 mt-4" {...props} />,
                                        ul: ({node, ...props}) => <ul className="list-disc pl-5 mb-4 space-y-1" {...props} />,
                                        ol: ({node, ...props}) => <ol className="list-decimal pl-5 mb-4 space-y-1" {...props} />,
                                        li: ({node, ...props}) => <li className="mb-1" {...props} />,
                                        blockquote: ({node, ...props}) => <blockquote className="border-l-4 border-gray-300 pl-4 italic my-4 text-gray-600 bg-gray-50 py-2 rounded-r" {...props} />,
                                        a: ({node, ...props}) => <a className="text-blue-600 hover:underline" {...props} />,
                                        img: ({node, ...props}) => <img className="max-w-full h-auto rounded-lg shadow-sm my-4 mx-auto" {...props} />,
                                        p: ({node, ...props}) => <p className="mb-4 leading-relaxed" {...props} />,
                                    }}
                                >
                                    {markdownContent || '*No content to preview*'}
                                </ReactMarkdown>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="px-4 py-1.5 bg-gray-50 border-t border-gray-200 text-[10px] text-gray-500 flex justify-between">
                    <div>Lines: {markdownContent ? markdownContent.split('\n').length : 0}</div>
                    <div className="flex gap-2">
                        <span>Status: {sourceMode === 'user' ? 'User Draft' : 'AI Draft'}</span>
                        <span>•</span>
                        <span>Ctrl+S to Save</span>
                    </div>
                </div>
            </div>
        </div>
    );
}