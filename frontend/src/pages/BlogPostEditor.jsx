import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Eye } from 'lucide-react';

/**
 * 블로그 포스팅 에디터 페이지 (와이어프레임)
 */
const BlogPostEditor = () => {
    const navigate = useNavigate();
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');

    const handleSave = () => {
        // TODO: 백엔드 API 연동 시 포스팅 저장 로직
        alert('포스팅이 저장되었습니다! (프로토타입)');
        navigate('/');
    };

    return (
        <div className="min-h-screen bg-gray-100 flex flex-col">

            {/* Header */}
            <header className="bg-white border-b-2 border-gray-200 px-6 py-4 flex items-center justify-between">
                <button
                    onClick={() => navigate('/')}
                    className="flex items-center gap-2 text-gray-600 hover:text-gray-800"
                >
                    <ArrowLeft size={20} />
                    <span>나가기</span>
                </button>

                <h1 className="text-xl font-bold text-gray-800">✍️ 새 글 작성</h1>

                <div className="flex gap-2">
                    <button className="px-4 py-2 border-2 border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 flex items-center gap-2">
                        <Eye size={18} />
                        미리보기
                    </button>
                    <button
                        onClick={handleSave}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                    >
                        <Save size={18} />
                        저장하기
                    </button>
                </div>
            </header>

            {/* Editor Area */}
            <main className="flex-1 p-6">
                <div className="max-w-4xl mx-auto bg-white rounded-xl border-2 border-gray-200 p-8 h-full flex flex-col gap-4">

                    {/* Title Input */}
                    <input
                        type="text"
                        placeholder="제목을 입력하세요"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full text-3xl font-bold border-none outline-none placeholder-gray-300"
                    />

                    <div className="border-t-2 border-gray-100"></div>

                    {/* Content Editor (Markdown Style) */}
                    <textarea
                        placeholder="마크다운으로 내용을 작성하세요..."
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        className="flex-1 w-full border-none outline-none resize-none text-gray-700 leading-relaxed placeholder-gray-300"
                    />

                    {/* Wireframe Placeholder */}
                    <div className="border-t-2 border-gray-100 pt-4">
                        <p className="text-xs text-gray-400 text-center">
                            💡 추후 이미지 업로드, 코드 블록, 태그 기능 등이 추가될 예정입니다.
                        </p>
                    </div>
                </div>
            </main>

        </div>
    );
};

export default BlogPostEditor;
