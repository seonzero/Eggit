import Header from '../components/Header';
import LeftSidePanel from '../components/LeftSidePanel';
import MainCenterPanel from '../components/MainCenterPanel';
import RightSidePanel from '../components/RightSidePanel';

/**
 * 메인 페이지 레이아웃 (최종: 3분할)
 * - 좌측: 프로필
 * - 중앙: 메인 룸
 * - 우측: 퀘스트 + 통계
 */
const MainPage = () => {
    return (
        <div className="h-screen bg-gray-100 flex flex-col font-sans text-gray-900 overflow-hidden">

            {/* Top Navigation */}
            <Header />

            {/* Main Content Wrapper - 3 Columns */}
            <main className="flex-1 w-full px-4 md:px-6 py-6 overflow-hidden">

                {/* Grid Container : 높이를 100%로 채우기 위해 h-full 사용 */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full">

                    {/* Left Panel (25%) */}
                    <div className="lg:col-span-3 h-full overflow-y-auto">
                        <LeftSidePanel />
                    </div>

                    {/* Center Panel (50%) */}
                    <div className="lg:col-span-6 h-full overflow-hidden">
                        <MainCenterPanel />
                    </div>

                    {/* Right Panel (25%) */}
                    <div className="lg:col-span-3 h-full overflow-y-auto">
                        <RightSidePanel />
                    </div>

                </div>
            </main>

        </div>
    );
};

export default MainPage;