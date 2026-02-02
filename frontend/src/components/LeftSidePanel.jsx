import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusSquare, PenTool, ExternalLink, Home } from 'lucide-react';
import useUserStore from '../store/useUserStore';
import useNotificationStore from '../store/useNotificationStore';
import { Panel, ActionButton } from './CommonUI';
import BlogCalendar from './BlogCalendar';
import apiClient from '../utils/apiClient';

import TitleLogo from '../assets/images/TitleLogo.png';

// Dynamically import all avatar images
const avatarImages = import.meta.glob('../assets/images/**/*.png', { eager: true });

// 동물 이름 매핑 (match_type -> 동물 이름)
const animalNames = {
    "LAG": "토끼",
    "LAS": "햄스터",
    "LBG": "고양이",
    "LBS": "다람쥐",
    "VAG": "강아지",
    "VAS": "여우",
    "VBG": "펭귄",
    "VBS": "라쿤"
};

// 성장 단계에 따른 접두사
const getAnimalNameWithPrefix = (matchType, growthStage) => {
    const baseName = animalNames[matchType] || "동물";

    if (growthStage === "ADULT") {
        return `멋진 ${baseName}`;
    } else if (growthStage === "CHILD") {
        return `귀여운 ${baseName}`;
    } else {
        return baseName;
    }
};

const LeftSidePanel = ({ isMe = true, targetUserId = null }) => {
    const navigate = useNavigate();
    const { user: currentUser } = useUserStore();
    const [targetUser, setTargetUser] = useState(null);
    const [hasBlog, setHasBlog] = useState(false);
    const [avatarData, setAvatarData] = useState(null);
    const [isNavigating, setIsNavigating] = useState(false);


    const { evolution, showEvolution } = useNotificationStore();

    const getAvatarImageSrc = (data) => {
        if (!data) return null;

        let stage = data.growth_stage ? data.growth_stage.toUpperCase() : 'EGG';

        // 진화 연출 중인 경우, 결과 단계 전까지는 CHILD로 마스킹 (스포 방지)
        if (isMe && evolution.show && evolution.animStage !== 'result') {
            stage = 'CHILD';
        }

        const code = data.match_type || 'LAG';

        let pathKey = '';

        if (stage === 'EGG') {
            pathKey = '../assets/images/egg/egg.png';
        } else if (stage === 'MASTER') {
            pathKey = '../assets/images/master/master.png';
        } else if (stage === 'BABY' || stage === 'CHILD') {
            pathKey = `../assets/images/child/${code}.png`;
        } else if (stage === 'ADULT') {
            pathKey = `../assets/images/adult/${code}.png`;
        } else {
            pathKey = '../assets/images/egg/egg.png';
        }

        const mod = avatarImages[pathKey];
        return mod ? mod.default : null;
    };

    const [isCharging, setIsCharging] = useState(false);
    const [showLevelUp, setShowLevelUp] = useState(false);
    const prevLevelRef = useRef(null);
    const prevStageRef = useRef(null);

    const loadData = () => {
        const effectiveUserId = isMe ? null : targetUserId;
        const checkUrl = effectiveUserId
            ? `/blog/check?user_id=${effectiveUserId}`
            : `/blog/check`;

        const avatarUrl = effectiveUserId
            ? `/avatar/user/${effectiveUserId}`
            : `/avatar/me`;

        const userUrl = effectiveUserId
            ? `/users/${effectiveUserId}`
            : `/users/me`;

        apiClient.get(checkUrl)
            .then(res => setHasBlog(res.data.exists))
            .catch(e => setHasBlog(false));

        apiClient.get(avatarUrl)
            .then(res => {
                const newData = res.data;
                const newStage = newData.growth_stage ? newData.growth_stage.toUpperCase() : 'EGG';

                // 진화 감지 (CHILD -> ADULT) - 본인일 때만
                const isEvolution = isMe && prevStageRef.current && prevStageRef.current !== newStage && newStage === 'ADULT';

                if (isEvolution) {
                    const code = newData.match_type || 'LAG';
                    const childImg = avatarImages[`../assets/images/child/${code}.png`]?.default;
                    const adultImg = avatarImages[`../assets/images/adult/${code}.png`]?.default;
                    showEvolution(code, childImg, adultImg);
                }
                // 진화가 아닐 때만 레벨업 감지 (동시 발생 시 진화 연출만 보여줌)
                else if (isMe && prevLevelRef.current !== null && newData.level > prevLevelRef.current) {
                    setShowLevelUp(true);
                    setTimeout(() => setShowLevelUp(false), 2000); // 2초로 단축
                }

                prevLevelRef.current = newData.level;
                prevStageRef.current = newStage;
                setAvatarData(newData);
            })
            .catch(e => console.error(e));

        if (!isMe) {
            apiClient.get(userUrl)
                .then(res => setTargetUser(res.data))
                .catch(e => console.error(e));
        } else {
            setTargetUser(currentUser);
        }
    };

    useEffect(() => {
        loadData();

        // 퀘스트 보상 수령 등 이벤트 수신
        const handleAvatarUpdate = () => {
            console.log("✨ 아바타 정보 갱신 이벤트 수신");
            setIsCharging(true); // 충전 이펙트 활성화
            loadData();
            setTimeout(() => setIsCharging(false), 2000); // 2초 후 비활성화
        };
        window.addEventListener('avatarUpdated', handleAvatarUpdate);

        const interval = setInterval(loadData, 10000);
        return () => {
            clearInterval(interval);
            window.removeEventListener('avatarUpdated', handleAvatarUpdate);
        };

    }, [isMe, targetUserId, currentUser]);

    const avatarImageSrc = getAvatarImageSrc(avatarData);

    // 명칭 마스킹 (스포 방지)
    const displayStage = (isMe && evolution.show && evolution.animStage !== 'result')
        ? 'CHILD'
        : (avatarData?.growth_stage || 'EGG');
    const avatarName = avatarData ? getAnimalNameWithPrefix(avatarData.match_type, displayStage) : '알';

    const handleMyHomeClick = () => {
        navigate('/', { state: { showLoading: true } });
    };

    const [hasLoaded, setHasLoaded] = useState(false);

    useEffect(() => {
        if (avatarData && !hasLoaded) {
            const timer = setTimeout(() => setHasLoaded(true), 500);
            return () => clearTimeout(timer);
        }
    }, [avatarData]);

    return (
        <div className="flex flex-col h-full space-y-4 overflow-hidden relative">
            {/* Level Up Overlay */}
            {showLevelUp && (
                <div className="level-up-overlay" onClick={() => setShowLevelUp(false)}>
                    <div className="level-up-content relative">
                        {/* Star Burst Particles */}
                        {[...Array(12)].map((_, i) => (
                            <div
                                key={i}
                                className="level-up-star"
                                style={{
                                    '--dx': `${(Math.random() - 0.5) * 400}px`,
                                    '--dy': `${(Math.random() - 0.5) * 400}px`,
                                    animationDelay: `${Math.random() * 0.5}s`
                                }}
                            ></div>
                        ))}

                        <h1 className="text-7xl font-black text-yellow-400 drop-shadow-[0_0_20px_rgba(251,191,36,0.8)] mb-4" style={{ fontFamily: 'RoundedFixedsys' }}>
                            LEVEL UP!
                        </h1>
                        <p className="text-3xl font-bold text-white uppercase tracking-widest py-2 px-8 " style={{ fontFamily: 'RoundedFixedsys' }}>
                            Lv.{avatarData?.level}
                        </p>
                    </div>
                </div>
            )}

            {/* Profile Section */}
            <Panel className="flex-shrink-0">
                <div className="flex items-center space-x-3 mb-4">
                    {/* Profile Picture with Character Badge */}
                    <div className="w-14 h-14 relative flex-shrink-0">
                        {/* GitHub Profile Picture */}
                        <div className="w-full h-full bg-gray-200 rounded-full overflow-hidden border-2 border-gray-100 shadow-sm">
                            <img
                                src={`https://github.com/${targetUser?.username || 'github'}.png`}
                                alt="profile"
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                    e.target.src = `https://ui-avatars.com/api/?name=${targetUser?.username || 'User'}&background=random`
                                }}
                            />
                        </div>
                        {/* Character Badge Overlay */}
                        {avatarImageSrc && (
                            <div className="absolute -bottom-1 -right-1 w-7 h-7 bg-white rounded-full border-2 border-gray-100 shadow-md overflow-hidden">
                                <img src={avatarImageSrc} alt="character" className="w-full h-full object-cover" />
                            </div>
                        )}
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 overflow-hidden mb-1">
                            <span className="font-bold text-gray-800 truncate text-base">
                                {targetUser?.username || 'Guest'}
                            </span>
                            <div className="px-2 py-0.5 bg-blue-50 text-blue-600 text-[10px] font-bold rounded-full border border-blue-100 whitespace-nowrap">
                                Lv.{avatarData?.level || 1}
                            </div>
                        </div>
                        <div className="text-xs text-gray-500 truncate mb-2">{avatarName}</div>
                        <div>
                            <div id="exp-bar-container" className="h-2.5 w-full bg-gray-100 rounded-full overflow-hidden mb-1 relative">
                                <div
                                    className={`h-full exp-bar-base ${isCharging ? 'exp-charging-state' : ''} ${hasLoaded ? '' : 'w-0'}`}
                                    style={{ width: `${(avatarData?.exp / avatarData?.max_exp) * 100 || 0}%` }}
                                >
                                    {/* Shimmer effect when charging */}
                                    {isCharging && (
                                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/50 to-transparent animate-shimmer"></div>
                                    )}
                                </div>
                            </div>
                            <div className="flex justify-between text-[10px] text-gray-400 font-bold uppercase tracking-tighter">
                                <span>Exp</span>
                                <span>{avatarData?.exp || 0} / {avatarData?.max_exp || 10}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* DEBUG BUTTON: Only for Me */}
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


                {!isMe && (
                    <div className="mb-4">
                        <button
                            onClick={handleMyHomeClick}
                            className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-black transition-all shadow-lg active:scale-95 flex items-center justify-center gap-3 group"
                        >
                            <Home size={20} className="group-hover:scale-110 transition-transform" />
                            <span className="text-sm uppercase tracking-wider">My Home</span>
                        </button>
                    </div>
                )}

                {
                    isMe && (
                        <div className="grid grid-cols-2 gap-2 mb-2">
                            <ActionButton icon={PlusSquare} label="생성" onClick={() => navigate('/blog/create')} />
                            <ActionButton icon={PenTool} label="글쓰기" primary onClick={() => navigate('/blog/post')} />
                        </div>
                    )
                }


                <div className="input-panel-icon">
                    <button
                        onClick={() => targetUser?.username && window.open(`https://${targetUser.username}.github.io`, '_blank')}
                        disabled={!hasBlog}
                        className={`w-full py-4 rounded-lg border-2 text-base font-bold transition-all flex items-center justify-center gap-2
                        ${hasBlog
                                ? 'bg-white/50 hover:bg-white border-gray-300 text-gray-700 hover:border-indigo-400 cursor-pointer shadow-sm'
                                : 'bg-black/5 border-gray-200 text-gray-400 cursor-not-allowed opacity-70'
                            }`}
                    >
                        <span>{isMe ? '내 블로그' : '친구 블로그'}</span>
                        <ExternalLink size={20} />
                    </button>
                </div>
            </Panel >

            {/* Calendar Section - Full Height */}
            <Panel className="flex-1 flex flex-col overflow-hidden">
                <BlogCalendar userId={isMe ? null : targetUserId} />
            </Panel>
        </div>
    );
};

export default LeftSidePanel;
