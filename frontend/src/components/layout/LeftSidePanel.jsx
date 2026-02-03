import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import useUserStore from '../../store/useUserStore';
import useNotificationStore from '../../store/useNotificationStore';
import { Panel } from '../common/CommonUI';
import BlogCalendar from '../left/BlogCalendar';
import apiClient from '../../utils/apiClient';

// Sub-components
import UserProfileSection from '../left/UserProfileSection';
import BlogActionsSection from '../left/BlogActionsSection';

// Dynamically import all avatar images
const avatarImages = import.meta.glob('../../assets/images/**/*.png', { eager: true });

// 동물 이름 매핑 (match_type -> 동물 이름)
const animalNames = {
    "LAG": "토끼", "LAS": "햄스터", "LBG": "고양이", "LBS": "다람쥐",
    "VAG": "강아지", "VAS": "여우", "VBG": "펭귄", "VBS": "라쿤"
};

const getAnimalNameWithPrefix = (matchType, growthStage) => {
    if (growthStage === "MASTER") return "마스터";
    const baseName = animalNames[matchType] || "동물";
    if (growthStage === "ADULT") return `멋진 ${baseName}`;
    if (growthStage === "CHILD") return `귀여운 ${baseName}`;
    return baseName;
};

const LeftSidePanel = ({ isMe = true, targetUserId = null }) => {
    const navigate = useNavigate();
    const { user: currentUser } = useUserStore();
    const [targetUser, setTargetUser] = useState(null);
    const [hasBlog, setHasBlog] = useState(false);
    const [avatarData, setAvatarData] = useState(null);
    const [isCharging, setIsCharging] = useState(false);
    const [showLevelUp, setShowLevelUp] = useState(false);
    const [hasLoaded, setHasLoaded] = useState(false);

    const { evolution, showEvolution } = useNotificationStore();
    const prevLevelRef = useRef(null);
    const prevStageRef = useRef(null);

    const getAvatarImageSrc = (data) => {
        if (!data) return null;
        let stage = data.growth_stage ? data.growth_stage.toUpperCase() : 'EGG';
        if (isMe && evolution.show && evolution.animStage !== 'result') stage = 'CHILD';
        const code = data.match_type || 'LAG';
        let pathKey = '';
        if (stage === 'EGG') pathKey = '../../assets/images/egg/egg.png';
        else if (stage === 'MASTER') pathKey = '../../assets/images/master/master.png';
        else if (stage === 'BABY' || stage === 'CHILD') pathKey = `../../assets/images/child/${code}.png`;
        else if (stage === 'ADULT') pathKey = `../../assets/images/adult/${code}.png`;
        else pathKey = '../../assets/images/egg/egg.png';
        const mod = avatarImages[pathKey];
        return mod ? mod.default : null;
    };

    const loadData = () => {
        const effectiveUserId = isMe ? null : targetUserId;
        const checkUrl = effectiveUserId ? `/blog/check?user_id=${effectiveUserId}` : `/blog/check`;
        const avatarUrl = effectiveUserId ? `/avatar/user/${effectiveUserId}` : `/avatar/me`;
        const userUrl = effectiveUserId ? `/users/${effectiveUserId}` : `/users/me`;

        apiClient.get(checkUrl).then(res => setHasBlog(res.data.exists)).catch(() => setHasBlog(false));

        apiClient.get(avatarUrl)
            .then(res => {
                const newData = res.data;
                const newStage = newData.growth_stage ? newData.growth_stage.toUpperCase() : 'EGG';
                const isEvolution = isMe && prevStageRef.current && prevStageRef.current !== newStage && (newStage === 'ADULT' || newStage === 'MASTER');

                if (isEvolution) {
                    const code = newData.match_type || 'LAG';
                    const isMaster = newStage === 'MASTER';

                    // Master일 경우 adult 이미지를 이전 단계 이미지로, 마스터 이미지를 adultImage로 설정하여 애니메이션 처리
                    const childImg = isMaster
                        ? avatarImages[`../../assets/images/adult/${code}.png`]?.default
                        : avatarImages[`../../assets/images/child/${code}.png`]?.default;

                    const adultImg = isMaster
                        ? avatarImages[`../../assets/images/master/master.png`]?.default
                        : avatarImages[`../../assets/images/adult/${code}.png`]?.default;

                    showEvolution(code, childImg, adultImg, isMaster);
                } else if (isMe && prevLevelRef.current !== null && newData.level > prevLevelRef.current) {
                    setShowLevelUp(true);
                    setTimeout(() => setShowLevelUp(false), 2000);
                }

                prevLevelRef.current = newData.level;
                prevStageRef.current = newStage;
                setAvatarData(newData);
            })
            .catch(e => console.error(e));

        if (!isMe) {
            apiClient.get(userUrl).then(res => setTargetUser(res.data)).catch(e => console.error(e));
        } else {
            setTargetUser(currentUser);
        }
    };

    useEffect(() => {
        loadData();
        const handleAvatarUpdate = () => {
            setIsCharging(true);
            loadData();
            setTimeout(() => setIsCharging(false), 2000);
        };
        window.addEventListener('avatarUpdated', handleAvatarUpdate);
        const interval = setInterval(loadData, 10000);
        return () => {
            clearInterval(interval);
            window.removeEventListener('avatarUpdated', handleAvatarUpdate);
        };
    }, [isMe, targetUserId, currentUser]);

    useEffect(() => {
        if (avatarData && !hasLoaded) {
            const timer = setTimeout(() => setHasLoaded(true), 500);
            return () => clearTimeout(timer);
        }
    }, [avatarData]);

    const avatarName = avatarData ? getAnimalNameWithPrefix(avatarData.match_type, (isMe && evolution.show && evolution.animStage !== 'result') ? 'CHILD' : (avatarData?.growth_stage || 'EGG')) : '알';

    return (
        <div className="flex flex-col h-full space-y-4 overflow-hidden relative">
            {/* Level Up Overlay */}
            {showLevelUp && (
                <div className={`level-up-overlay ${avatarData?.level === 30 ? 'bg-black/90' : 'bg-black/50'}`} onClick={() => setShowLevelUp(false)}>
                    <div className="level-up-content relative">
                        {[...Array(avatarData?.level === 30 ? 30 : 12)].map((_, i) => (
                            <div key={i} className={`level-up-star ${avatarData?.level === 30 ? 'bg-yellow-400' : 'bg-white'}`} style={{ '--dx': `${(Math.random() - 0.5) * (avatarData?.level === 30 ? 600 : 400)}px`, '--dy': `${(Math.random() - 0.5) * (avatarData?.level === 30 ? 600 : 400)}px`, animationDelay: `${Math.random() * 0.5}s` }}></div>
                        ))}
                        <h1 className={`text-7xl font-black mb-4 ${avatarData?.level === 30 ? 'text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 via-yellow-400 to-amber-500 drop-shadow-[0_0_30px_rgba(251,191,36,0.9)] scale-110' : 'text-yellow-400 drop-shadow-[0_0_20px_rgba(251,191,36,0.8)]'}`} style={{ fontFamily: 'RoundedFixedsys' }}>
                            {avatarData?.level === 30 ? "MASTER LEVEL UP!" : "LEVEL UP!"}
                        </h1>
                        <p className={`text-3xl font-bold uppercase tracking-widest py-2 px-8 rounded-full ${avatarData?.level === 30 ? 'bg-yellow-400 text-gray-900 border-4 border-yellow-200 shadow-xl scale-125' : 'text-white'}`} style={{ fontFamily: 'RoundedFixedsys' }}>
                            Lv.{avatarData?.level}
                        </p>
                        {avatarData?.level === 30 && (
                            <div className="mt-8 animate-bounce">
                                <span className="text-xl text-yellow-200 font-bold drop-shadow-md">마스터의 자격이 증명되었습니다! ✨</span>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Profile & Actions Section */}
            <Panel className="flex-shrink-0">
                <UserProfileSection
                    targetUser={targetUser}
                    avatarData={avatarData}
                    avatarImageSrc={getAvatarImageSrc(avatarData)}
                    avatarName={avatarName}
                    isCharging={isCharging}
                    hasLoaded={hasLoaded}
                />

                {/* DEBUG: Only for Me */}
                {isMe && (
                    <div className="mb-4">
                        <button
                            onClick={async () => {
                                try {
                                    await apiClient.post(`/avatar/gain-exp?amount=100`);
                                    window.dispatchEvent(new Event('avatarUpdated'));
                                } catch (e) {
                                    console.error("EXP gain failed", e);
                                }
                            }}
                            className="w-full py-1.5 bg-red-50 hover:bg-red-100 text-red-400 border border-dashed border-red-200 rounded text-[10px] font-bold uppercase tracking-widest transition-all"
                        >
                            DEBUG: EXP +100
                        </button>
                    </div>
                )}

                <BlogActionsSection
                    isMe={isMe}
                    needsHome={!isMe}
                    onHomeClick={() => navigate('/', { state: { showLoading: true } })}
                    onNavigate={navigate}
                    onVisitBlog={() => targetUser?.username && window.open(`https://${targetUser.username}.github.io`, '_blank')}
                    hasBlog={hasBlog}
                />
            </Panel >

            {/* Calendar Section */}
            <Panel className="flex-1 flex flex-col overflow-hidden">
                <BlogCalendar userId={isMe ? null : targetUserId} />
            </Panel>
        </div>
    );
};

export default LeftSidePanel;
