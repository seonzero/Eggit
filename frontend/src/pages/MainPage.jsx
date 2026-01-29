import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import useUserStore from '../store/useUserStore';

import LeftSidePanel from '../components/LeftSidePanel';
import MainCenterPanel from '../components/MainCenterPanel';
import RightSidePanel from '../components/RightSidePanel';

/**
 * MainPage
 * The core layout of the application consisting of three panels.
 * Optimized for both Personal Home and Friend's Home.
 */
const MainPage = () => {
    const navigate = useNavigate();
    const { username: targetUsername } = useParams();
    const { user, setUser } = useUserStore();
    const [isMe, setIsMe] = useState(true);
    const [targetUserId, setTargetUserId] = useState(null);

    useEffect(() => {
        const token = localStorage.getItem("access_token");
        if (!token) {
            navigate("/login", { replace: true });
            return;
        }

        // 1. Fetch my info
        axios.get(`${import.meta.env.VITE_API_URL}/users/me`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(async (res) => {
            const myUser = res.data;
            setUser(myUser);

            // 2. Determine if it's my home or friend's home
            if (!targetUsername || targetUsername === myUser.username) {
                setIsMe(true);
                setTargetUserId(myUser.id);
            } else {
                setIsMe(false);
                try {
                    // Fetch target user id by username
                    const userRes = await axios.get(`${import.meta.env.VITE_API_URL}/users/by-username/${targetUsername}`, {
                        headers: { Authorization: `Bearer ${token}` }
                    });
                    const targetUser = userRes.data;
                    setTargetUserId(targetUser.id);

                    // Visit API
                    axios.post(`${import.meta.env.VITE_API_URL}/friends/${targetUser.id}/visit`, {}, {
                        headers: { Authorization: `Bearer ${token}` }
                    }).catch(err => console.error("방문 기록 실패:", err));
                } catch (err) {
                    console.error("친구 정보 로드 실패:", err);
                    // navigate("/"); // Optional: redirect if user doesn't exist
                }
            }
        }).catch((err) => {
            console.error("사용자 정보 로드 실패:", err);
            localStorage.removeItem("access_token");
            navigate("/login", { replace: true });
        });
    }, [navigate, setUser, targetUsername]);

    return (
        <div className="h-screen bg-gray-100 flex flex-col font-sans text-gray-900 overflow-hidden">

            {/* Main Content (No Header) */}
            <main className="flex-1 w-full p-4 overflow-hidden">

                {/* 3-Column Grid Layout */}
                <div className="grid grid-cols-12 gap-4 h-full">

                    {/* Left Panel (25% ≈ 3/12) */}
                    <div className="col-span-3 h-full overflow-hidden">
                        <LeftSidePanel isMe={isMe} targetUserId={targetUserId} />
                    </div>

                    {/* Center Panel (50% ≈ 6/12) */}
                    <div className="col-span-6 h-full overflow-hidden">
                        <MainCenterPanel isMe={isMe} targetUserId={targetUserId} />
                    </div>

                    {/* Right Panel (25% ≈ 3/12) */}
                    <div className="col-span-3 h-full overflow-hidden relative z-10">
                        <RightSidePanel isMe={isMe} targetUserId={targetUserId} />
                    </div>

                </div>

            </main>

        </div>
    );
};

export default MainPage;
