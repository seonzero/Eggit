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
    Save, // 🆕 추가
} from "lucide-react";

export default function MarkdownEditor({
    category,
    setCategory,
    postTitle,
    setPostTitle,
    markdownContent,
    setMarkdownContent,
    onSave // 🆕 추가
}) {
    const [viewMode, setViewMode] = useState('code');
    const textareaRef = useRef(null);

    // 마크다운 문법 삽입 헬퍼 함수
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

    // 줄 단위 마크다운 삽입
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

    // 키보드 단축키 핸들러
    useEffect(() => {
        const textarea = textareaRef.current;
        if (!textarea) return;

        const handleKeyDown = (e) => {
            // Code 모드일 때만 단축키 작동
            if (viewMode !== 'code') return;

            // Ctrl/Cmd 키 조합
            if (e.ctrlKey || e.metaKey) {
                const key = e.key.toLowerCase();

                // 기본 동작 유지: Ctrl+Z(undo), Ctrl+Y(redo), Ctrl+A(전체선택), Ctrl+C/V/X(복사/붙여넣기/잘라내기)
                if (['z', 'y', 'a', 'c', 'v', 'x'].includes(key)) {
                    return;
                }

                switch (key) {
                    case 'b':
                        e.preventDefault();
                        insertMarkdown('**', '**', 'bold text');
                        break;
                    case 'i':
                        e.preventDefault();
                        insertMarkdown('*', '*', 'italic text');
                        break;
                    case 'k':
                        e.preventDefault();
                        insertMarkdown('[', '](url)', 'link text');
                        break;
                    case 'e':
                        e.preventDefault();
                        insertMarkdown('`', '`', 'code');
                        break;
                    case '1':
                        e.preventDefault();
                        insertLineMarkdown('# ');
                        break;
                    case '2':
                        e.preventDefault();
                        insertLineMarkdown('## ');
                        break;
                    case 'l':
                        e.preventDefault();
                        insertLineMarkdown('- ');
                        break;
                    case 'o':
                        e.preventDefault();
                        insertLineMarkdown('1. ');
                        break;
                }
            }
        };

        textarea.addEventListener('keydown', handleKeyDown);
        return () => textarea.removeEventListener('keydown', handleKeyDown);
    }, [viewMode, markdownContent]);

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
        { Icon: Image, title: "Image", action: () => insertMarkdown('![alt text](', ')', 'image.jpg') },
    ];

    return (
        <div className="flex-1 bg-gray-50 p-4 flex">

            <div className="flex-1 bg-white rounded-xl shadow-md border border-gray-200 flex flex-col overflow-hidden">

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

                {/* Toolbar */}
                {viewMode === 'code' && (
                    <div className="px-4 py-2 flex items-center gap-1 border-b border-gray-200 bg-gray-50 flex-wrap">
                        {toolbarButtons.map(({ Icon, title, action }, idx) => (
                            <button
                                key={idx}
                                onClick={action}
                                className="p-1.5 hover:bg-gray-200 rounded-lg transition-colors"
                                title={title}
                            >
                                <Icon size={18} />
                            </button>
                        ))}
                        <div className="w-px h-6 bg-gray-300 mx-2" />
                        <button
                            onClick={() => insertMarkdown('\n```javascript\n', '\n```\n', 'code here')}
                            className="px-2 py-1 hover:bg-gray-200 rounded-lg transition-colors text-xs font-medium border border-gray-300"
                            title="Code Block"
                        >
                            Code Block
                        </button>
                    </div>
                )}

                {/* Category & Title */}
                <div className="px-4 py-3 border-b border-gray-200 bg-white">
                    <div className="flex gap-4">
                        <div className="flex-1">
                            <label className="block text-sm font-medium mb-2 text-gray-700">Category</label>
                            <input
                                type="text"
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                placeholder="e.g., Python, React"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                            />
                        </div>
                        <div className="flex-[2]">
                            <label className="block text-sm font-medium mb-2 text-gray-700">Title</label>
                            <input
                                type="text"
                                value={postTitle}
                                onChange={(e) => setPostTitle(e.target.value)}
                                placeholder="Post Title"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                            />
                        </div>
                    </div>
                </div>

                {/* Content Area */}
                <div className="flex-1 overflow-hidden bg-white flex flex-col">
                    {viewMode === 'code' ? (
                        <div className="flex-1 p-4 overflow-hidden">
                            <textarea
                                ref={textareaRef}
                                value={markdownContent}
                                onChange={(e) => setMarkdownContent(e.target.value)}
                                className="w-full h-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm resize-none"
                                placeholder="Write your markdown content here...

💡 Keyboard Shortcuts:
Ctrl+B - Bold
Ctrl+I - Italic
Ctrl+K - Link
Ctrl+E - Code
Ctrl+1 - H1
Ctrl+2 - H2
Ctrl+L - List
Ctrl+O - Ordered List"
                            />
                        </div>
                    ) : (
                        <div className="flex-1 p-6 overflow-y-auto">
                            <div className="markdown-preview max-w-4xl">
                                <ReactMarkdown
                                    remarkPlugins={[remarkGfm]}
                                    components={{
                                        code({ node, inline, className, children, ...props }) {
                                            const match = /language-(\w+)/.exec(className || '');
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
                                                <code className="bg-gray-100 px-1.5 py-0.5 rounded text-sm font-mono text-red-600" {...props}>
                                                    {children}
                                                </code>
                                            );
                                        },
                                        h1: ({ children }) => <h1 className="text-3xl font-bold mt-8 mb-4 text-gray-900 border-b-2 border-gray-200 pb-2">{children}</h1>,
                                        h2: ({ children }) => <h2 className="text-2xl font-bold mt-6 mb-3 text-gray-800">{children}</h2>,
                                        h3: ({ children }) => <h3 className="text-xl font-semibold mt-4 mb-2 text-gray-800">{children}</h3>,
                                        p: ({ children }) => <p className="mb-4 text-gray-700 leading-7">{children}</p>,
                                        ul: ({ children }) => <ul className="list-disc list-inside mb-4 space-y-2 text-gray-700">{children}</ul>,
                                        ol: ({ children }) => <ol className="list-decimal list-inside mb-4 space-y-2 text-gray-700">{children}</ol>,
                                        blockquote: ({ children }) => <blockquote className="border-l-4 border-blue-500 pl-4 italic text-gray-600 my-4">{children}</blockquote>,
                                        a: ({ href, children }) => <a href={href} className="text-blue-600 hover:underline">{children}</a>,
                                        img: ({ src, alt }) => <img src={src} alt={alt} className="max-w-full rounded-lg shadow-md my-4" />,
                                    }}
                                >
                                    {markdownContent || '*No content to preview*'}
                                </ReactMarkdown>
                            </div>
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
}
