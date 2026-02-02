import { useState, useRef, useEffect } from "react";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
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
    UploadCloud,
    Save
} from "lucide-react";

export default function MarkdownEditor({
    category,
    setCategory,
    postTitle,
    setPostTitle,
    markdownContent,
    setMarkdownContent,
    onUpload,
    isUploadLoading,
    onAddImage // 부모로부터 전달받은 이미지 추가 핸들러
}) {
    const [viewMode, setViewMode] = useState('code');
    const textareaRef = useRef(null);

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

    // --- [Updated] Drag & Drop 핸들러 ---
    const handleDrop = (e) => {
        e.preventDefault();
        const files = e.dataTransfer.files;

        if (files && files.length > 0) {
            const file = files[0];
            
            // 이미지 파일인지 확인
            if (!file.type.startsWith('image/')) return;

            // 1. 부모 컴포넌트 함수 호출 -> Blob URL 획득 (서버 통신 X)
            const blobUrl = onAddImage(file);

            // 2. 마크다운 에디터에 이미지 문법 삽입 (수정됨)
            // [Fix] 이미지 앞뒤로 줄바꿈(\n)을 2개씩 넣어서 확실하게 블록으로 분리합니다.
            insertMarkdown(`\n\n![${file.name}](${blobUrl})\n\n`, '', '');
        }
    };

    // --- 2. 키보드 단축키 핸들러 ---
    useEffect(() => {
        const textarea = textareaRef.current;
        if (!textarea) return;

        const handleKeyDown = (e) => {
            if (e.ctrlKey || e.metaKey) {
                const key = e.key.toLowerCase();

                if (key === 's') {
                    e.preventDefault();
                    if (onUpload && !isUploadLoading) {
                        onUpload();
                    }
                    return;
                }

                if (viewMode !== 'code') return;
                if (['z', 'y', 'a', 'c', 'v', 'x'].includes(key)) return;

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
        { Icon: Image, title: "Image", action: () => insertMarkdown('\n\n![alt text](', ')\n\n', 'image.jpg') }, // 툴바 버튼도 줄바꿈 추가
    ];

    return (
        <div className="flex-1 bg-gray-50 p-4 flex">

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
                            title="Save / Upload (Ctrl+S)"
                        >
                            <Save size={16} />
                            Save
                        </button>

                        <div className="w-px h-5 bg-gray-300 mx-1" />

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
                    </div>
                </div>

                {/* Toolbar */}
                {viewMode === 'code' && (
                    <div className="px-4 py-2 flex items-center gap-1 border-b border-gray-200 bg-gray-50 flex-wrap">
                        {toolbarButtons.map(({ Icon, title, action }, idx) => (
                            <button
                                key={idx}
                                onClick={action}
                                className="p-1.5 hover:bg-gray-200 rounded-lg transition-colors text-gray-600"
                                title={title}
                            >
                                <Icon size={18} />
                            </button>
                        ))}
                        <div className="w-px h-6 bg-gray-300 mx-2" />
                        <button
                            onClick={() => insertMarkdown('\n```javascript\n', '\n```\n', 'code here')}
                            className="px-2 py-1 hover:bg-gray-200 rounded-lg transition-colors text-xs font-medium border border-gray-300 text-gray-600"
                            title="Code Block"
                        >
                            Code Block
                        </button>
                        <button
                            onClick={() => insertMarkdown('$$ ', ' $$', 'math equation')}
                            className="px-2 py-1 hover:bg-gray-200 rounded-lg transition-colors text-xs font-medium border border-gray-300 text-gray-600 ml-1"
                            title="MathJax"
                        >
                            Math
                        </button>
                    </div>
                )}

                {/* Category & Title (Docs 모드 등에서 사용) */}
                <div className="px-4 py-3 border-b border-gray-200 bg-white">
                    <div className="flex gap-4">
                        <div className="flex-1">
                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Category</label>
                            <input
                                type="text"
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                placeholder="e.g., Python, React"
                                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-gray-50 focus:bg-white transition-colors"
                            />
                        </div>
                        <div className="flex-[3]">
                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Title</label>
                            <input
                                type="text"
                                value={postTitle}
                                onChange={(e) => setPostTitle(e.target.value)}
                                placeholder="Post Title"
                                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-bold bg-gray-50 focus:bg-white transition-colors"
                            />
                        </div>
                    </div>
                </div>

                {/* Content Area */}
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
                                placeholder="Write your markdown content here... (Drag & Drop images supported)"
                                spellCheck={false}
                            />
                        </div>
                    ) : (
                        <div className="flex-1 p-6 overflow-y-auto custom-scrollbar bg-white">
                            <div className="markdown-preview max-w-4xl mx-auto prose prose-sm sm:prose lg:prose-lg prose-blue">
                                <ReactMarkdown
                                    remarkPlugins={[remarkGfm]}
                                    urlTransform={(value) => value}
                                    components={{
                                        code({ node, inline, className, children, ...props }) {
                                            const match = /language-(\w+)/.exec(className || '');
                                            return !inline && match ? (
                                                <div className="relative group">
                                                    <div className="absolute right-2 top-2 text-xs text-gray-400 font-mono">{match[1]}</div>
                                                    <SyntaxHighlighter
                                                        style={vscDarkPlus}
                                                        language={match[1]}
                                                        PreTag="div"
                                                        customStyle={{ margin: 0, borderRadius: '0.5rem' }}
                                                        {...props}
                                                    >
                                                        {String(children).replace(/\n$/, '')}
                                                    </SyntaxHighlighter>
                                                </div>
                                            ) : (
                                                <code className="bg-gray-100 px-1.5 py-0.5 rounded text-sm font-mono text-pink-600" {...props}>
                                                    {children}
                                                </code>
                                            );
                                        },
                                        h1: ({ children }) => <h1 className="text-3xl font-bold mt-8 mb-4 text-gray-900 border-b pb-2">{children}</h1>,
                                        h2: ({ children }) => <h2 className="text-2xl font-bold mt-6 mb-3 text-gray-800">{children}</h2>,
                                        blockquote: ({ children }) => <blockquote className="border-l-4 border-gray-300 pl-4 italic text-gray-600 my-4 bg-gray-50 p-2 rounded-r">{children}</blockquote>,
                                        img: ({ src, alt }) => <img src={src} alt={alt} className="max-w-full rounded-lg shadow-sm my-6 mx-auto border border-gray-100" />,
                                        a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline decoration-blue-300 decoration-2 underline-offset-2">{children}</a>,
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
                    <div>
                        Lines: {markdownContent.split('\n').length} &bull; Words: {markdownContent.split(/\s+/).filter(w => w.length > 0).length}
                    </div>
                    <div>
                        Ctrl+S to Save
                    </div>
                </div>

            </div>
        </div>
    );
}