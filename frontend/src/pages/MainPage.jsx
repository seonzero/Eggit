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
        const token = localStorage.getItem("access_token");

        // 1. 토큰 없으면 로그인 페이지로
        if (!token) {
            navigate("/login", { replace: true });
            return;
        }

        // 2. 사용자 정보 설정 (API 호출)
        axios.get(`${import.meta.env.VITE_API_URL}/users/me`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then((res) => {
            setUser(res.data);
        }).catch((err) => {
            console.error("사용자 정보 로드 실패:", err);
            localStorage.removeItem("access_token");
            navigate("/login", { replace: true });
        });
    }, [navigate, setUser]);

    return (
        <div className="h-screen bg-gray-100 flex flex-col font-sans text-gray-900 overflow-hidden">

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
                    {/* [정합성 수정] 
                        RightSidePanel 자체가 h-full 및 내부 스크롤을 관리하므로, 
                        부모 컨테이너는 overflow-y-auto가 아닌 overflow-hidden이어야 합니다.
                    */}
                    <div className="col-span-3 h-full overflow-hidden relative z-10">
                        <RightSidePanel />
                    </div>

                </div>

            </main>

        </div>
    );
};

export default MainPage;