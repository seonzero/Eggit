import { useState, useEffect } from 'react';
import axios from 'axios';
import { Panel } from './CommonUI';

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

// [중앙] 다마고찌 미니홈
const MainCenterPanel = () => {
    const [avatarData, setAvatarData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [quests, setQuests] = useState([]);
    const [chatLogs, setChatLogs] = useState([]);
    const [chatMinimized, setChatMinimized] = useState(false);

    useEffect(() => {
        const token = localStorage.getItem('access_token');
        if (!token) return;

        // Avatar API call
        axios.get(`${import.meta.env.VITE_API_URL}/avatar/me`, {
            headers: { Authorization: `Bearer ${token}` }
        })
            .then(res => {
                setAvatarData(res.data);
                setLoading(false);
            })
            .catch(err => {
                console.error('Avatar API Error:', err);
                setAvatarData({ stage: 'EGG', exp: 0, maxExp: 100, statusMessage: '서버 연결 실패...' });
                setLoading(false);
            });

        // Quests API call
        axios.get(`${import.meta.env.VITE_API_URL}/quests`, {
            headers: { Authorization: `Bearer ${token}` }
        })
            .then(res => {
                setQuests(res.data);
                // Generate chat logs from quests
                const logs = res.data.map((quest, idx) => ({
                    id: idx,
                    type: quest.done ? 'complete' : 'todo',
                    text: quest.done ? `✅ ${quest.text} 완료했어!` : `📝 ${quest.text}`,
                    timestamp: new Date(Date.now() - (res.data.length - idx) * 60000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                }));

                // Add greeting message
                logs.unshift({
                    id: 'greeting',
                    type: 'greeting',
                    text: '안녕! 오늘도 힘내서 코딩하자! 💪',
                    timestamp: new Date(Date.now() - res.data.length * 60000 - 120000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                });

                setChatLogs(logs);
            })
            .catch(err => console.error('Quests API Error:', err));
    }, []);

    const getAvatarSrc = (data) => {
        if (!data) return null;

        let stage = data.growth_stage ? data.growth_stage.toUpperCase() : 'EGG';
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

    if (loading) {
        return (
            <Panel className="h-full rounded-xl border-gray-400 shadow-md">
                <div className="h-full flex items-center justify-center text-gray-400">
                    Loading...
                </div>
            </Panel>
        );
    }

    const expPercent = avatarData ? (avatarData.exp / (avatarData.max_exp || 100)) * 100 : 0;
    const avatarSrc = getAvatarSrc(avatarData);
    const avatarName = avatarData ? getAnimalNameWithPrefix(avatarData.match_type, avatarData.growth_stage) : '알';

    return (
        <Panel className="h-full rounded-xl border-gray-400 shadow-md p-0 overflow-hidden">
            <div className="flex flex-col h-full relative">
                {/* Top: Interactive Room Area (Full height) */}
                <div className="h-full relative bg-gradient-to-br from-gray-50 to-blue-50/30 overflow-hidden">
                    {/* Background Grid */}
                    <div
                        className="absolute inset-0 opacity-[0.03]"
                        style={{
                            backgroundImage: 'radial-gradient(#000 1px, transparent 1px)',
                            backgroundSize: '24px 24px'
                        }}
                    ></div>

                    {/* Lv & Exp overlay */}
                    <div className="absolute top-4 left-4 z-10 flex flex-col space-y-2 max-w-[200px]">
                        <div className="bg-white/90 backdrop-blur-sm border-2 border-gray-200 px-3 py-1.5 rounded-xl shadow-sm">
                            <div className="flex items-center justify-between mb-1">
                                <span className="text-[10px] font-black text-blue-600 uppercase tracking-wider">Level {avatarData?.level || 1}</span>
                                <span className="text-[10px] font-bold text-gray-400">{avatarData?.growth_stage}</span>
                            </div>
                            <div className="h-1.5 w-full bg-gray-200 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 transition-all duration-1000"
                                    style={{ width: `${expPercent}%` }}
                                ></div>
                            </div>
                        </div>
                    </div>

                    {/* Avatar Area */}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none" style={{ zIndex: 1 }}>
                        <div className="relative pointer-events-auto">
                            <div className="w-48 h-48 flex items-center justify-center transition-transform duration-500 hover:scale-105">
                                {avatarSrc ? (
                                    <img
                                        src={avatarSrc}
                                        alt="My Avatar"
                                        className="h-full w-full object-contain drop-shadow-xl animate-bounce-slow"
                                    />
                                ) : (
                                    <span className="text-6xl">🥚</span>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* MapleStory-style Chat Window (Overlay on bottom) */}
                    <div className={`absolute bottom-4 left-4 right-4 transition-all duration-300 ${chatMinimized ? 'h-12' : 'h-[40%]'
                        }`} style={{ zIndex: 10 }}>
                        <div className="h-full bg-black/70 backdrop-blur-sm rounded-lg border-2 border-gray-600/50 shadow-2xl flex flex-col overflow-hidden">
                            {/* Chat Header */}
                            <div className="px-4 py-2 bg-gradient-to-r from-gray-800/80 to-gray-700/80 border-b border-gray-600/50 flex items-center justify-between flex-shrink-0">
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
                                    <span className="text-xs font-bold text-white uppercase tracking-wide">Activity Log</span>
                                </div>
                                <button
                                    onClick={() => setChatMinimized(!chatMinimized)}
                                    className="p-1 hover:bg-white/10 rounded transition-colors"
                                    title={chatMinimized ? "최대화" : "최소화"}
                                >
                                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        {chatMinimized ? (
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                                        ) : (
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                        )}
                                    </svg>
                                </button>
                            </div>

                            {/* Chat Content */}
                            {chatMinimized ? (
                                /* Minimized: Show only latest message */
                                <div className="flex-1 px-4 py-2 overflow-hidden">
                                    {chatLogs.length > 0 && (
                                        <div className="flex items-center gap-2">
                                            <span className={`text-xs ${chatLogs[chatLogs.length - 1].type === 'complete' ? 'text-green-400' :
                                                    chatLogs[chatLogs.length - 1].type === 'greeting' ? 'text-blue-400' :
                                                        'text-orange-400'
                                                }`}>
                                                [{chatLogs[chatLogs.length - 1].timestamp}]
                                            </span>
                                            <span className="text-sm text-white font-medium truncate">
                                                {chatLogs[chatLogs.length - 1].text}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                /* Maximized: Show all messages */
                                <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1.5">
                                    {chatLogs.map((log) => (
                                        <div key={log.id} className="flex items-start gap-2 animate-slide-in">
                                            <span className={`text-[10px] font-bold ${log.type === 'complete' ? 'text-green-400' :
                                                    log.type === 'greeting' ? 'text-blue-400' :
                                                        'text-orange-400'
                                                } flex-shrink-0`}>
                                                [{log.timestamp}]
                                            </span>
                                            <span className="text-sm text-white leading-relaxed">
                                                {log.text}
                                            </span>
                                        </div>
                                    ))}

                                    {chatLogs.length === 0 && (
                                        <div className="h-full flex items-center justify-center">
                                            <div className="text-center text-gray-400">
                                                <div className="text-2xl mb-2">💤</div>
                                                <div className="text-xs">아직 활동 기록이 없어요</div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </Panel>
    );
};

export default MainCenterPanel;
