import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import useUserStore from '../store/useUserStore';
import useAuthStore from '../store/useAuthStore';

import LeftSidePanel from '../components/LeftSidePanel';
import MainCenterPanel from '../components/MainCenterPanel';
import RightSidePanel from '../components/RightSidePanel';
import FriendHomeLoading from '../components/FriendHomeLoading';

/**
 * MainPage
 * The core layout of the application consisting of three panels.
 * Optimized for both Personal Home and Friend's Home.
 */
const MainPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { username: targetUsername } = useParams();
    const { user, setUser } = useUserStore();
    const [isMe, setIsMe] = useState(true);
    const [targetUserId, setTargetUserId] = useState(null);
    const [isLoading, setIsLoading] = useState(location.state?.showLoading || !!targetUsername);
    const [friendName, setFriendName] = useState('');
    const [isReturningHome, setIsReturningHome] = useState(false);


    useEffect(() => {
        const token = useAuthStore.getState().getToken();
        if (!token) {
            navigate("/login", { replace: true });
            return;
        }

        // Check if returning home from location state
        if (location.state?.showLoading && !targetUsername) {
            setIsLoading(true);
            setIsReturningHome(true);
        }

        if (targetUsername) {
            setIsLoading(true);
            setIsReturningHome(false); // 가고 있을 때는 홈으로 돌아오는게 아님
        }

        const headers = { Authorization: `Bearer ${token}` };

        // 1. Fetch my info
        axios.get(`${import.meta.env.VITE_API_URL}/users/me`, { headers }).then(async (res) => {
            const myUser = res.data;
            setUser(myUser);

            // 2. Determine if it's my home or friend's home
            if (!targetUsername || targetUsername === myUser.username) {
                // Check if we're returning home from a friend's page
                if (!isMe && targetUserId) {
                    setIsReturningHome(true);
                    setIsLoading(true);
                }
                setIsMe(true);
                setTargetUserId(myUser.id);
                // If coming from MY HOME button, show loading briefly
                if (isLoading) {
                    setTimeout(() => {
                        setIsLoading(false);
                        setIsReturningHome(false);
                    }, 300);
                } else {
                    setIsLoading(false);
                }
            } else {
                setIsMe(false);
                try {
                    // Fetch target user id by username
                    const userRes = await axios.get(`${import.meta.env.VITE_API_URL}/users/by-username/${targetUsername}`, {
                        headers: { Authorization: `Bearer ${token}` }
                    });
                    const targetUser = userRes.data;
                    setTargetUserId(targetUser.id);
                    setFriendName(targetUser.username);

                    // Visit API
                    axios.post(`${import.meta.env.VITE_API_URL}/friends/${targetUser.id}/visit`, {}, {
                        headers: { Authorization: `Bearer ${token}` }
                    }).catch(err => console.error("방문 기록 실패:", err));

                    // Show loading for at least 0.3 seconds for smooth transition
                    setTimeout(() => {
                        setIsLoading(false);
                    }, 300);
                } catch (err) {
                    console.error("친구 정보 로드 실패:", err);
                    setIsLoading(false);
                    // navigate("/"); // Optional: redirect if user doesn't exist
                }
            }
        }).catch((err) => {
            console.error("사용자 정보 로드 실패:", err);
            useAuthStore.getState().logout();
            navigate("/login", { replace: true });
        });
    }, [navigate, setUser, targetUsername, location.state]);

    // Show loading screen
    if (isLoading) {
        return <FriendHomeLoading friendName={friendName} isReturningHome={isReturningHome} />;
    }

    return (
        <div className={`h-screen flex flex-col font-sans text-gray-900 overflow-hidden ${isMe ? 'bg-gray-100' : 'bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50'}`}>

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
