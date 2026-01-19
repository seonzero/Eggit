import { useNavigate } from 'react-router-dom';
import useUserStore from '../store/useUserStore';

/**
 * 블로그 관리 컴포넌트
 * 기획서: 블로그 생성, 글쓰기, 내 블로그
 */
const BlogStatusComponent = () => {
    const { blog } = useUserStore();
    const navigate = useNavigate();

    const handleCreateBlog = () => {
        // TODO: 블로그 Repository 생성 페이지로 이동
        console.log('블로그 생성 페이지로 이동');
    };

    const handleWritePost = () => {
        // TODO: 블로그 글쓰기 페이지로 이동
        console.log('블로그 글쓰기 페이지로 이동');
    };

    const handleViewBlog = () => {
        // TODO: 내 블로그 페이지로 이동
        if (blog) {
            window.open(`https://github.com/${blog.repoName}`, '_blank');
        }
    };

    return (
        <div className="bg-white/95 backdrop-blur-sm rounded-xl p-5 shadow-lg border-2 border-violet-200">
            {/* 헤더 */}
            <h3 className="font-bold text-gray-700 text-base mb-4 pb-2 border-b border-violet-100">
                📝 블로그 관리
            </h3>

            <div className="space-y-3">
                {/* 블로그 생성하기 버튼 */}
                <button
                    onClick={handleCreateBlog}
                    className="w-full py-3 px-4 bg-gradient-to-r from-cyan-400 to-cyan-500 text-white font-bold rounded-lg shadow-md hover:from-cyan-500 hover:to-cyan-600 transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] text-sm"
                >
                    🚀 블로그 생성하기
                </button>

                {/* 블로그 글쓰기 버튼 */}
                <button
                    onClick={handleWritePost}
                    className="w-full py-3 px-4 bg-gradient-to-r from-teal-400 to-teal-500 text-white font-bold rounded-lg shadow-md hover:from-teal-500 hover:to-teal-600 transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] text-sm"
                >
                    ✏️ 블로그 글쓰기
                </button>

                {/* 내 블로그 버튼 */}
                <button
                    onClick={handleViewBlog}
                    disabled={!blog}
                    className={`w-full py-3 px-4 font-bold rounded-lg shadow-md transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] text-sm ${blog
                            ? 'bg-gradient-to-r from-gray-100 to-gray-200 text-gray-700 hover:from-gray-200 hover:to-gray-300'
                            : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                        }`}
                >
                    📁 내 블로그
                </button>

                {/* 연결된 레포지토리 정보 */}
                {blog && (
                    <div className="text-xs text-center text-violet-500 bg-violet-50 rounded-md py-2 px-3 mt-2">
                        연결됨: <span className="font-medium">{blog.repoName}</span>
                    </div>
                )}
            </div>
        </div>
    );
};

export default BlogStatusComponent;
