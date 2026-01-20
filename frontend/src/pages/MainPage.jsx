import { useEffect, useState } from "react";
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
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem("token");

        // 1. 토큰 없으면 로그인 페이지로
        if (!token) {
            navigate("/login", { replace: true });
            return;
        }

        // 2. 사용자 정보 불러오기
        axios.get(`${import.meta.env.VITE_API_URL}/users/me`, {
            headers: { Authorization: `Bearer ${token}` }
        })
            .then((res) => {
                const data = res.data;
                const userData = {
                    userId: data.id,
                    username: data.username,
                    email: data.email,
                    avatarUrl: data.avatar_url,
                };
                setUser(userData);
                setLoading(false);
            })
            .catch((err) => {
                console.error("User Fetch Error (Prototype Mode):", err);
                // [프로토타입용] API 실패 시 더미 데이터 사용
                const dummyUser = {
                    userId: 999,
                    username: "Prototype_User",
                    email: "test@eggit.com",
                    avatarUrl: null,
                };
                setUser(dummyUser);
                setLoading(false);
            });
    }, [navigate, setUser]);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-100">
                <div className="text-xl font-bold text-gray-500">Loading your space...</div>
            </div>
        );
    }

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
                    <div className="col-span-3 h-full overflow-y-auto">
                        <RightSidePanel />
                    </div>

                </div>

            </main>

        </div>
    );
};

export default MainPage;