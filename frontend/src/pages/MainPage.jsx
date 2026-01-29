import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import apiClient from '../utils/apiClient';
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
        // Check if returning home from location state
        if (location.state?.showLoading && !targetUsername) {
            setIsLoading(true);
            setIsReturningHome(true);
        }

        if (targetUsername) {
            setIsLoading(true);
            setIsReturningHome(false); // 가고 있을 때는 홈으로 돌아오는게 아님
        }

        // 1. Fetch my info via apiClient (cookies handles auth)
        apiClient.get('/users/me').then(async (res) => {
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
                const shouldShowLoading = isLoading || location.state?.showLoading;

                if (shouldShowLoading) {
                    // 데이터 로드 완료 즉시 로딩 해제
                    setIsLoading(false);
                    setIsReturningHome(false);
                    // Clear location state
                    window.history.replaceState({}, '');
                } else {
                    setIsLoading(false);
                }
            } else {
                setIsMe(false);
                try {
                    // Fetch target user id by username
                    const userRes = await apiClient.get(`/users/by-username/${targetUsername}`);
                    const targetUser = userRes.data;
                    setTargetUserId(targetUser.id);
                    setFriendName(targetUser.username);

                    // Visit API
                    apiClient.post(`/friends/${targetUser.id}/visit`, {})
                        .catch(err => console.error("방문 기록 실패:", err));

                    // 즉시 로딩 해제
                    setIsLoading(false);
                } catch (err) {
                    console.error("친구 정보 로드 실패:", err);
                    setIsLoading(false);
                    // navigate("/"); 
                }
            }
        }).catch((err) => {
            console.error("사용자 정보 로드 실패:", err);
            // 401 등의 에러 발생 시 로그인 페이지로
            useAuthStore.getState().logout();
            navigate("/login", { replace: true });
        });
    }, [navigate, setUser, targetUsername]); // location.state 의존성 제거 (무한루프 방지 및 초기 로드 시만 체크)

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
