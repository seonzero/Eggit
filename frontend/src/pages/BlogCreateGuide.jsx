import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Github, BookOpen, FileText } from 'lucide-react';

/**
 * 블로그 생성 가이드 페이지 (와이어프레임)
 */
const BlogCreateGuide = () => {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-gray-100 p-8">
            <div className="max-w-4xl mx-auto">

                {/* Header */}
                <div className="mb-8 flex items-center justify-between">
                    <button
                        onClick={() => navigate('/')}
                        className="flex items-center gap-2 text-gray-600 hover:text-gray-800"
                    >
                        <ArrowLeft size={20} />
                        <span>돌아가기</span>
                    </button>
                    <h1 className="text-3xl font-black text-gray-800">📝 eggit 블로그 생성 가이드</h1>
                    <div className="w-24"></div> {/* Spacer for centering */}
                </div>

                {/* Guide Content (Wireframe) */}
                <div className="bg-white rounded-xl border-2 border-gray-200 p-8 space-y-6">

                    <div className="border-b pb-4">
                        <h2 className="text-xl font-bold text-gray-800 mb-2">Step 1. GitHub 레포지토리 생성</h2>
                        <p className="text-gray-600">GitHub에서 새 레포지토리를 만들어주세요. (예: username.github.io)</p>
                        <div className="mt-4 bg-gray-50 border border-dashed border-gray-300 rounded-lg p-6 text-center">
                            <Github size={48} className="mx-auto text-gray-400 mb-2" />
                            <p className="text-sm text-gray-500">[이미지: GitHub 레포 생성 스크린샷]</p>
                        </div>
                    </div>

                    <div className="border-b pb-4">
                        <h2 className="text-xl font-bold text-gray-800 mb-2">Step 2. Jekyll/Hugo 테마 선택</h2>
                        <p className="text-gray-600">마음에 드는 테마를 선택하고 설정하세요.</p>
                        <div className="mt-4 bg-gray-50 border border-dashed border-gray-300 rounded-lg p-6 text-center">
                            <BookOpen size={48} className="mx-auto text-gray-400 mb-2" />
                            <p className="text-sm text-gray-500">[이미지: 테마 선택 가이드]</p>
                        </div>
                    </div>

                    <div className="border-b pb-4">
                        <h2 className="text-xl font-bold text-gray-800 mb-2">Step 3. eggit과 연동하기</h2>
                        <p className="text-gray-600">생성한 블로그 주소를 eggit에 등록하세요.</p>
                        <div className="mt-4 bg-gray-50 border border-dashed border-gray-300 rounded-lg p-6 text-center">
                            <FileText size={48} className="mx-auto text-gray-400 mb-2" />
                            <p className="text-sm text-gray-500">[이미지: 블로그 연동 화면]</p>
                        </div>
                    </div>

                    <button
                        onClick={() => navigate('/')}
                        className="w-full py-3 bg-gray-800 text-white rounded-lg font-bold hover:bg-gray-700 transition-colors"
                    >
                        완료
                    </button>
                </div>

            </div>
        </div>
    );
};

export default BlogCreateGuide;
