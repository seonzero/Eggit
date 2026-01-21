import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import useUserStore from '../store/useUserStore';
import LeftSidePanel from '../components/LeftSidePanel';
import MainCenterPanel from '../components/MainCenterPanel';
import RightSidePanel from '../components/RightSidePanel';

/**
 * 메인 페이지 레이아웃 (3분할 Grid)
 * - 좌측: 프로필 + 로고
 * - 중앙: 메인 룸
 * - 우측: 퀘스트 + 통계 + 유틸 버튼
 */
const MainPage = () => {
    const navigate = useNavigate();
    const { setUser } = useUserStore();

    useEffect(() => {
        const token = localStorage.getItem("token");

        // 1. 토큰 없으면 로그인 페이지로
        if (!token) {
            navigate("/login", { replace: true });
            return;
        }

        // 2. 사용자 정보 설정 (프로토타입: 바로 더미 데이터 사용)
        // TODO: 백엔드 연동 시 아래 주석 해제
        // axios.get(`${import.meta.env.VITE_API_URL}/users/me`, {
        //     headers: { Authorization: `Bearer ${token}` }
        // }).then((res) => {
        //     const data = res.data;
        //     const userData = {
        //         userId: data.id,
        //         username: data.username,
        //         email: data.email,
        //         avatarUrl: data.avatar_url,
        //     };
        //     setUser(userData);
        // });

        const dummyUser = {
            userId: 999,
            username: "Prototype_User",
            email: "test@eggit.com",
            avatarUrl: null,
        };
        setUser(dummyUser);
    }, [navigate, setUser]);

    return (
        <div className="h-screen bg-gray-100 flex flex-col font-sans text-gray-900 overflow-hidden">

            {/* 배율 안내 메시지 */}
            {/* <div className="bg-blue-50 border-b border-blue-200 px-4 py-2 text-center">
                <p className="text-sm text-blue-800">
                    💡 <strong>최적의 사용 환경:</strong> 브라우저 배율 <strong>80-90%</strong>를 권장합니다 (Ctrl + 마우스 휠)
                </p>
            </div> */}

            {/* Main Content (No Header) */}
            <main className="flex-1 w-full p-4 overflow-hidden">

                {/* 3-Column Grid Layout */}
                <div className="grid grid-cols-12 gap-4 h-full">

                    {/* Left Panel (25% ≈ 3/12) */}
                    <div className="col-span-3 h-full overflow-hidden">
                        <LeftSidePanel />
                    </div>

                    {/* Center Panel (50% ≈ 6/12) */}
                    <div className="col-span-6 h-full overflow-hidden">
                        <MainCenterPanel />
                    </div>

                    {/* Right Panel (25% ≈ 3/12) */}
                    <div className="col-span-3 h-full overflow-y-auto">
                        <RightSidePanel />
                    </div>

                </div>

            </main>

        </div>
    );
};

export default MainPage;