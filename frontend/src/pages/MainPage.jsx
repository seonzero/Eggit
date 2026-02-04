import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import apiClient from '../utils/apiClient';
import useUserStore from '../store/useUserStore';
import useAuthStore from '../store/useAuthStore';

import LeftSidePanel from '../components/layout/LeftSidePanel';
import MainCenterPanel from '../components/layout/MainCenterPanel';
import RightSidePanel from '../components/layout/RightSidePanel';
import FriendHomeLoading from '../components/common/FriendHomeLoading';
import BlogActionsSection from '../components/left/BlogActionsSection';
import MainAvatarScene from '../components/center/MainAvatarScene';
import GiftInteractionLayer from '../components/center/GiftInteractionLayer';
import { Panel } from '../components/common/CommonUI';
import { LogOut, UserX, X } from 'lucide-react';
import TitleLogo from '../assets/images/TitleLogo.png';

// Dynamically import all avatar images
const avatarImages = import.meta.glob('../assets/images/**/*.png', { eager: true });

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
    const [isMobileLandscape, setIsMobileLandscape] = useState(false);
    const [isMobilePortrait, setIsMobilePortrait] = useState(false);

    // Banner persistence (initial check from localStorage)
    const [showMobileBanner, setShowMobileBanner] = useState(() => {
        return localStorage.getItem('hideMobileBanner') !== 'true';
    });

    // Avatar states for mobile view
    const [isOutside, setIsOutside] = useState(false);
    const [avatarData, setAvatarData] = useState(null);
    const [avatarSrc, setAvatarSrc] = useState(null);

    // Gift states
    const [giftStatus, setGiftStatus] = useState('none');
    const [showGiftModal, setShowGiftModal] = useState(false);

    // Get avatar image from match_type
    const getAvatarImageSrc = (data) => {
        if (!data) return null;
        const stage = data.growth_stage ? data.growth_stage.toUpperCase() : 'EGG';
        const code = data.match_type || 'LAG';
        let pathKey = '';
        if (stage === 'EGG') pathKey = '../assets/images/egg/egg.png';
        else if (stage === 'MASTER') pathKey = '../assets/images/master/master.png';
        else if (stage === 'BABY' || stage === 'CHILD') pathKey = `../assets/images/child/${code}.png`;
        else if (stage === 'ADULT') pathKey = `../assets/images/adult/${code}.png`;
        else pathKey = '../assets/images/egg/egg.png';
        const mod = avatarImages[pathKey];
        return mod ? mod.default : null;
    };

    // Check for mobile mode
    useEffect(() => {
        const checkMobileMode = () => {
            const isMobile = window.innerWidth <= 1024;
            const isLandscape = window.innerWidth > window.innerHeight;
            setIsMobileLandscape(isMobile && isLandscape);
            setIsMobilePortrait(isMobile && !isLandscape);
        };

        checkMobileMode();
        window.addEventListener('resize', checkMobileMode);
        return () => window.removeEventListener('resize', checkMobileMode);
    }, []);

    // Load gift status
    useEffect(() => {
        if (isMe) {
            apiClient.get('/gift/today')
                .then(res => {
                    if (res.data.has_gift) {
                        setGiftStatus(res.data.is_opened ? 'opened' : 'unopened');
                        if (!res.data.is_opened) {
                            setShowGiftModal(true);
                        }
                    }
                })
                .catch(() => setGiftStatus('none'));
        }
    }, [isMe]);

    useEffect(() => {
        if (location.state?.showLoading && !targetUsername) {
            setIsLoading(true);
            setIsReturningHome(true);
        }

        if (targetUsername) {
            setIsLoading(true);
            setIsReturningHome(false);
        }

        apiClient.get('/users/me').then(async (res) => {
            const myUser = res.data;
            setUser(myUser);

            if (!targetUsername || targetUsername === myUser.username) {
                if (!isMe && targetUserId) {
                    setIsReturningHome(true);
                    setIsLoading(true);
                }
                setIsMe(true);
                setTargetUserId(myUser.id);
                const shouldShowLoading = isLoading || location.state?.showLoading;

                if (shouldShowLoading) {
                    setIsLoading(false);
                    setIsReturningHome(false);
                    window.history.replaceState({}, '');
                } else {
                    setIsLoading(false);
                }

                // Load avatar for mobile view
                try {
                    const avatarRes = await apiClient.get('/avatar/me');
                    setAvatarData(avatarRes.data);
                    const imageSrc = getAvatarImageSrc(avatarRes.data);
                    setAvatarSrc(imageSrc);
                } catch (err) {
                    console.error('Failed to load avatar:', err);
                }
            } else {
                setIsMe(false);
                try {
                    const userRes = await apiClient.get(`/users/by-username/${targetUsername}`);
                    const targetUser = userRes.data;
                    setTargetUserId(targetUser.id);
                    setFriendName(targetUser.username);

                    apiClient.post(`/friends/${targetUser.id}/visit`, {})
                        .catch(err => console.error("방문 기록 실패:", err));

                    setIsLoading(false);
                } catch (err) {
                    console.error("친구 정보 로드 실패:", err);
                    setIsLoading(false);
                }
            }
        }).catch((err) => {
            console.error("사용자 정보 로드 실패:", err);
            useAuthStore.getState().logout();
            navigate("/login", { replace: true });
        });
    }, [navigate, setUser, targetUsername]);

    const handleLogout = () => {
        useAuthStore.getState().logout();
        navigate('/login');
    };

    const handleDeleteAccount = async () => {
        if (window.confirm('정말로 회원 탈퇴하시겠습니까? 이 작업은 되돌릴 수 없습니다.')) {
            try {
                await apiClient.delete('/users/me');
                useAuthStore.getState().logout();
                navigate('/login');
            } catch (err) {
                console.error('회원 탈퇴 실패:', err);
                alert('회원 탈퇴에 실패했습니다.');
            }
        }
    };

    const handleCloseBanner = () => {
        setShowMobileBanner(false);
        localStorage.setItem('hideMobileBanner', 'true');
    };

    if (isLoading) {
        return <FriendHomeLoading friendName={friendName} isReturningHome={isReturningHome} />;
    }

    // Mobile Portrait Mode - Guide Message
    if (isMobilePortrait) {
        return (
            <div className="fixed inset-0 z-[9999] bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-6">
                <div className="bg-white border-4 border-gray-800 shadow-[12px_12px_0_0_rgba(0,0,0,0.3)] p-8 max-sm:max-w-[280px] w-full space-y-6 text-center animate-scale-in">
                    <div className="text-6xl mb-4">📱➡️</div>
                    <h2 className="text-xl font-black text-gray-800" style={{ fontFamily: 'RoundedFixedsys' }}>
                        화면을 가로로 돌려주세요!
                    </h2>
                    <div className="space-y-3">
                        <p className="text-sm text-gray-600 font-bold leading-relaxed" style={{ fontFamily: 'Umdot' }}>
                            간단히 이용하려면,<br />
                            <span className="text-blue-600 font-black">화면잠금을 풀고 가로로</span> 들어주세요!
                        </p>
                        <p className="text-[11px] text-gray-400 font-bold" style={{ fontFamily: 'Umdot' }}>
                            PC 브라우저에서는<br />더 많은 기능을 이용할 수 있어요. 💻
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    // Mobile Landscape Mode - Simplified View
    if (isMobileLandscape && isMe) {
        return (
            <div className="h-screen flex flex-col font-sans text-gray-900 overflow-hidden">
                {/* Top Banner (Ivory/White Style) */}
                {showMobileBanner && (
                    <div className="w-full bg-[#FFFBF0]/90 backdrop-blur-sm border-b-2 border-[#EADCC0] text-[#866D48] py-2 px-6 flex items-center justify-between flex-shrink-0 z-[60] animate-slide-down">
                        <div className="flex items-center gap-2">
                            <span className="text-sm">📢</span>
                            <p className="text-xs font-bold" style={{ fontFamily: 'Umdot' }}>
                                Eggit은 PC 환경에 최적화되어있습니다! 더 다양한 기능을 원하시면 PC버전으로 접속해주세요!
                            </p>
                        </div>
                        <button
                            onClick={handleCloseBanner}
                            className="p-1 hover:bg-[#F2E8D5] rounded-full transition-colors text-[#A68F68]"
                        >
                            <X size={14} />
                        </button>
                    </div>
                )}

                <main className="flex-1 w-full p-4 overflow-hidden">
                    <div className="grid grid-cols-2 gap-4 h-full">
                        {/* Left: Blog Actions with Logo above */}
                        <div className="flex flex-col gap-1 h-full">
                            <div className="flex-shrink-0 flex justify-center">
                                <img src={TitleLogo} alt="Eggit Logo" className="w-48 h-auto drop-shadow-sm opacity-90" />
                            </div>
                            <div className="flex-1 flex flex-col justify-center min-h-0">
                                <Panel className="w-full">
                                    <BlogActionsSection
                                        isMe={isMe}
                                        needsHome={false}
                                        onNavigate={navigate}
                                        onVisitBlog={() => user?.username && window.open(`https://${user.username}.github.io`, '_blank')}
                                        hasBlog={true}
                                    />
                                </Panel>
                            </div>
                        </div>

                        {/* Right: Avatar + Gift + Account Actions */}
                        <div className="flex flex-col h-full relative">
                            {/* Avatar Scene (No Logo, No Toggle) */}
                            <div className="flex-1 relative">
                                <MainAvatarScene
                                    isMe={isMe}
                                    isOutside={isOutside}
                                    setIsOutside={setIsOutside}
                                    avatarData={avatarData}
                                    needsTest={false}
                                    currentQuote={null}
                                    avatarSrc={avatarSrc}
                                    deployStatus="idle"
                                    navigate={navigate}
                                    showLogo={false}
                                    showToggle={false}
                                />
                                {/* Gift Button Layer (Aligned to right edge) */}
                                <GiftInteractionLayer
                                    isMe={isMe}
                                    giftStatus={giftStatus}
                                    showGiftModal={showGiftModal}
                                    setShowGiftModal={setShowGiftModal}
                                    setGiftStatus={setGiftStatus}
                                    customPosition="right-4"
                                />
                            </div>

                            {/* Account Actions */}
                            <div className="flex gap-3 p-4">
                                <button
                                    onClick={handleLogout}
                                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-white border-2 border-gray-200 hover:bg-gray-50 rounded-xl font-bold transition-all shadow-sm active:scale-95"
                                >
                                    <LogOut size={18} className="text-gray-500" />
                                    <span className="text-sm text-gray-700">로그아웃</span>
                                </button>
                                <button
                                    onClick={handleDeleteAccount}
                                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-red-50 border-2 border-red-100 hover:bg-red-100 text-red-600 rounded-xl font-bold transition-all shadow-sm active:scale-95"
                                >
                                    <UserX size={18} />
                                    <span className="text-sm">회원 탈퇴</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </main>
            </div>
        );
    }

    // Desktop/Normal View
    return (
        <div className="h-screen flex flex-col font-sans text-gray-900 overflow-hidden">
            <main className="flex-1 w-full p-4 overflow-hidden">
                <div className="grid grid-cols-12 gap-6 h-full items-stretch pb-2">
                    <div className="col-span-3 h-full overflow-hidden">
                        <LeftSidePanel isMe={isMe} targetUserId={targetUserId} />
                    </div>
                    <div className="col-span-6 h-full overflow-hidden">
                        <MainCenterPanel isMe={isMe} targetUserId={targetUserId} />
                    </div>
                    <div className="col-span-3 h-full overflow-hidden relative z-50">
                        <RightSidePanel isMe={isMe} targetUserId={targetUserId} />
                    </div>
                </div>
            </main>
        </div>
    );
};

export default MainPage;
