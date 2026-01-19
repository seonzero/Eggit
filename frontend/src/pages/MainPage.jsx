import HeaderComponent from '../components/HeaderComponent';
import UserInfoComponent from '../components/UserInfoComponent';
import CharacterDisplayComponent from '../components/CharacterDisplayComponent';
import BlogStatusComponent from '../components/BlogStatusComponent';
import DamagotchiStatusComponent from '../components/DamagotchiStatusComponent';
import ExpHistoryComponent from '../components/ExpHistoryComponent';
import ChatComponent from '../components/ChatComponent';

/**
 * 메인 페이지 (홈 대시보드)
 * 
 * 기획서 기반:
 * - 다마고찌 상태 및 경험치
 * - 기록 활동으로 얻은 경험치 내역  
 * - 블로그 작성 현황
 * - 블로그 작성 페이지로 이동
 * - 친구 채팅
 */
const MainPage = () => {
    return (
        <div className="min-h-screen flex flex-col relative overflow-hidden">
            {/* 배경 그라데이션 */}
            <div className="fixed inset-0 -z-10" style={{
                background: 'linear-gradient(180deg, #87CEEB 0%, #98D8E8 30%, #B8E4F0 60%, #D0EEF6 100%)'
            }}></div>

            {/* 구름 장식 */}
            <div className="fixed top-10 left-10 w-20 h-10 bg-white/40 rounded-full blur-xl -z-5"></div>
            <div className="fixed top-20 right-20 w-32 h-16 bg-white/30 rounded-full blur-2xl -z-5"></div>
            <div className="fixed top-40 left-1/4 w-24 h-12 bg-white/25 rounded-full blur-xl -z-5"></div>

            {/* 헤더 */}
            <HeaderComponent />

            {/* 메인 컨텐츠 */}
            <main className="flex-1 px-8 py-6">
                <div className="max-w-7xl mx-auto h-full">
                    <div className="grid grid-cols-12 gap-8 h-full">

                        {/* 왼쪽 사이드바 */}
                        <div className="col-span-12 lg:col-span-3 space-y-5">
                            {/* 사용자 정보 */}
                            <UserInfoComponent />

                            {/* 블로그 관리 */}
                            <BlogStatusComponent />

                            {/* 친구 채팅창 */}
                            <ChatComponent />
                        </div>

                        {/* 중앙 캐릭터 영역 */}
                        <div className="col-span-12 lg:col-span-6 px-4">
                            <CharacterDisplayComponent />
                        </div>

                        {/* 오른쪽 사이드바 */}
                        <div className="col-span-12 lg:col-span-3 space-y-5">
                            {/* 다마고찌 상태 */}
                            <DamagotchiStatusComponent />

                            {/* 경험치 내역 */}
                            <ExpHistoryComponent />
                        </div>

                    </div>
                </div>
            </main>
        </div>
    );
};

export default MainPage;
