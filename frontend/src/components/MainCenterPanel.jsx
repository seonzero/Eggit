import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Panel } from './CommonUI';
import TitleLogo from '../assets/images/TitleLogo.png';

// Dynamically import all avatar images
const avatarImages = import.meta.glob('../assets/images/**/*.png', { eager: true });

// 동물 이름 매핑
const animalNames = {
    "LAG": "토끼", "LAS": "햄스터", "LBG": "고양이", "LBS": "다람쥐",
    "VAG": "강아지", "VAS": "여우", "VBG": "펭귄", "VBS": "라쿤"
};

const avatarQuotes = [
    "오늘도 열심히 코딩해볼까? 💻",
    "새로운 커밋이 필요해! 🐣",
    "둥지가 포근해서 좋아~ ✨",
    "블로그 글 쓰기 좋은 날씨네! 📝",
    "에그머니나! 벌써 시간이?! ⏰",
    "커밋 한 번에 행복 한 번! 😊"
];

const MainCenterPanel = () => {
    const navigate = useNavigate();
    const [avatarData, setAvatarData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [chatLogs, setChatLogs] = useState([]);
    const [chatMinimized, setChatMinimized] = useState(false);
    const [currentQuote, setCurrentQuote] = useState("");

    // 🎁 선물 상자 관련 state
    const [giftModalOpen, setGiftModalOpen] = useState(false);
    const [giftData, setGiftData] = useState(null);
    const [giftLoading, setGiftLoading] = useState(false);

    useEffect(() => {
        const token = localStorage.getItem('access_token');
        if (!token) return;

        axios.get(`${import.meta.env.VITE_API_URL}/avatar/me`, {
            headers: { Authorization: `Bearer ${token}` }
        })
            .then(res => {
                setAvatarData(res.data);
                setLoading(false);
            })
            .catch(err => {
                console.error('Avatar API Error:', err);
                setAvatarData({ stage: 'EGG', exp: 0, maxExp: 100 });
                setLoading(false);
            });

        // Initialize chat with a greeting
        setChatLogs([{
            id: 'greeting',
            type: 'greeting',
            text: '안녕! 오늘도 힘내서 코딩하자! 💪',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }]);
    }, []);

    // Set a random quote and sync with logger
    useEffect(() => {
        const randomQuote = avatarQuotes[Math.floor(Math.random() * avatarQuotes.length)];
        setCurrentQuote(randomQuote);

        const newLog = {
            id: `quote-${Date.now()}`,
            type: 'quote',
            text: `🗨️ ${randomQuote}`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setChatLogs(prev => [...prev.slice(-19), newLog]);
    }, []);

    // 🎁 선물 상자 클릭 핸들러
    const handleGiftBoxClick = async () => {
        setGiftLoading(true);
        const token = localStorage.getItem('access_token');

        try {
            const response = await axios.get(
                `${import.meta.env.VITE_API_URL}/quests/daily-blog-challenge`,
                { headers: { Authorization: `Bearer ${token}` } }
            );

            setGiftData(response.data);
            setGiftModalOpen(true);

            // 로그 추가
            const newLog = {
                id: `gift-${Date.now()}`,
                type: 'complete',
                text: response.data.status === 'COMPLETED'
                    ? '🎁 오늘의 챌린지를 이미 완료했어요!'
                    : '🎁 새로운 블로그 주제를 받았어요!',
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            };
            setChatLogs(prev => [...prev.slice(-19), newLog]);
        } catch (error) {
            console.error('Gift box error:', error);
            alert('선물 상자를 여는 중 오류가 발생했습니다.');
        } finally {
            setGiftLoading(false);
        }
    };

    const getAvatarSrc = (data) => {
        if (!data) return null;
        let stage = data.growth_stage ? data.growth_stage.toUpperCase() : 'EGG';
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

    if (loading) return <Panel className="h-full rounded-xl"><div className="h-full flex items-center justify-center">Loading...</div></Panel>;

    const avatarSrc = getAvatarSrc(avatarData);

    return (
        <Panel className="h-full rounded-xl border-gray-400 shadow-xl p-0 overflow-hidden">
            <div className="flex flex-col h-full relative">
                {/* Nest (둥지) Area */}
                <div className="h-full relative bg-gradient-to-br from-gray-50 to-blue-50/30 overflow-hidden">
                    <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '24px 24px' }}></div>

                    {/* Top Logo */}
                    <div className="absolute top-2 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
                        <img src={TitleLogo} alt="Eggit Logo" className="w-48 h-auto drop-shadow-md" />
                    </div>
                </div>

                {/* Avatar & Bubble & Gift Section */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none pb-24" style={{ zIndex: 1 }}>
                    <div className="relative pointer-events-auto flex items-center justify-center w-full h-full px-10">

                        {/* Avatar Bubble (Speech style, synchronized with logger) */}
                        {currentQuote && (
                            <div className="absolute bottom-[65%] left-1/2 -translate-x-1/2 mb-6 z-30">
                                <div className="bg-white/90 backdrop-blur-sm border-2 border-gray-800 px-6 py-2.5 rounded-2xl shadow-xl max-w-[300px] text-center">
                                    <p className="text-gray-900 font-bold text-sm" style={{ fontFamily: 'RoundedFixedsys' }}>{currentQuote}</p>
                                    <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-3 h-3 bg-white border-r-2 border-b-2 border-gray-800 rotate-45"></div>
                                </div>
                            </div>
                        )}

                        {/* Avatar (Reverted size) */}
                        <div className="relative w-60 h-60 flex items-center justify-center transition-transform duration-500 hover:scale-105">
                            {avatarSrc ? (
                                <img src={avatarSrc} alt="My Avatar" className="h-full w-full object-contain drop-shadow-2xl animate-float" />
                            ) : (
                                <span className="text-7xl">🥚</span>
                            )}
                        </div>

                        {/* Gift Box Button - Positioned exactly above the maximized logger (h-[35%] + margin) */}
                        <button
                            onClick={handleGiftBoxClick}
                            disabled={giftLoading}
                            className="absolute right-8 bottom-[36%] w-14 h-14 bg-white border-4 border-yellow-400 rounded-2xl shadow-xl flex items-center justify-center text-3xl cursor-pointer hover:scale-110 active:scale-90 transition-transform z-30 disabled:opacity-50"
                            title="데일리 블로그 챌린지"
                        >
                            {giftLoading ? '⏳' : '🎁'}
                        </button>
                    </div>
                </div>

                {/* NEST_LOGGER (MapleStory style) - Cleaned Header */}
                <div className={`absolute bottom-4 left-4 right-4 transition-all duration-300 ${chatMinimized ? 'h-12' : 'h-[35%]'}`} style={{ zIndex: 10 }}>
                    <div className="h-full bg-black/70 backdrop-blur-md rounded-2xl border-2 border-white/20 shadow-2xl flex flex-col overflow-hidden relative">
                        {/* Toggle Button Only */}
                        <button
                            onClick={() => setChatMinimized(!chatMinimized)}
                            className="absolute top-2 right-2 p-1.5 hover:bg-white/10 rounded-lg transition-colors z-20 bg-black/40 border border-white/10"
                        >
                            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                {chatMinimized ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" /> : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />}
                            </svg>
                        </button>

                        <div className={`flex-1 overflow-y-auto px-5 py-4 space-y-2 ${chatMinimized ? 'hidden' : ''}`}>
                            {chatLogs.map((log) => (
                                <div key={log.id} className="flex items-start gap-2 animate-slide-in">
                                    <span className={`text-[10px] font-black ${log.type === 'complete' ? 'text-green-400' :
                                        log.type === 'greeting' ? 'text-blue-400' :
                                            log.type === 'quote' ? 'text-yellow-300' : 'text-orange-400'
                                        } flex-shrink-0`}>[{log.timestamp}]</span>
                                    <span className={`text-sm font-bold leading-relaxed ${log.type === 'quote' ? 'text-yellow-50' : 'text-white'}`}>
                                        {log.text}
                                    </span>
                                </div>
                            ))}
                        </div>
                        {chatMinimized && chatLogs.length > 0 && (
                            <div className="flex-1 px-5 py-2 flex items-center gap-3">
                                <span className="text-[10px] text-blue-400 font-black">[{chatLogs[chatLogs.length - 1].timestamp}]</span>
                                <span className="text-sm text-white font-bold truncate pr-8">{chatLogs[chatLogs.length - 1].text}</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* 🎁 선물 상자 모달 */}
                {giftModalOpen && giftData && (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50" onClick={() => setGiftModalOpen(false)}>
                        <div className="bg-gradient-to-br from-yellow-50 to-orange-50 rounded-3xl p-8 max-w-md w-full mx-4 shadow-2xl border-4 border-yellow-400" onClick={(e) => e.stopPropagation()}>
                            {giftData.status === 'COMPLETED' ? (
                                // 이미 완료한 경우
                                <>
                                    <div className="text-center">
                                        <div className="text-6xl mb-4 animate-bounce">💝</div>
                                        <h2 className="text-2xl font-bold text-gray-800 mb-4">오늘의 챌린지 완료!</h2>
                                        <p className="text-gray-700 text-lg mb-6">{giftData.message}</p>
                                        <div className="bg-yellow-100 border-2 border-yellow-400 rounded-xl p-4">
                                            <p className="text-sm text-gray-600">획득한 경험치</p>
                                            <p className="text-3xl font-bold text-yellow-600">+{giftData.exp_reward} EXP</p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => setGiftModalOpen(false)}
                                        className="mt-6 w-full bg-yellow-400 hover:bg-yellow-500 text-gray-800 font-bold py-3 px-6 rounded-xl transition-colors"
                                    >
                                        닫기
                                    </button>
                                </>
                            ) : (
                                // 새로운 주제 추천
                                <>
                                    <div className="text-center mb-6">
                                        <div className="text-5xl mb-3">🎁✨</div>
                                        <h2 className="text-2xl font-bold text-gray-800">오늘의 블로그 챌린지</h2>
                                    </div>

                                    {giftData.suggestion && (
                                        <div className="space-y-4">
                                            <div className="bg-white rounded-xl p-5 border-2 border-yellow-300">
                                                <p className="text-sm text-gray-500 mb-2">AI 추천 메시지</p>
                                                <p className="text-gray-800 font-medium leading-relaxed">{giftData.suggestion.message}</p>
                                            </div>

                                            <div className="bg-gradient-to-r from-yellow-100 to-orange-100 rounded-xl p-5 border-2 border-yellow-400">
                                                <p className="text-sm text-gray-600 mb-2">📝 추천 제목</p>
                                                <p className="text-lg font-bold text-gray-900">{giftData.suggestion.title}</p>
                                            </div>

                                            <div className="bg-white rounded-xl p-5 border-2 border-yellow-300">
                                                <p className="text-sm text-gray-600 mb-3">🔑 핵심 키워드</p>
                                                <div className="flex flex-wrap gap-2">
                                                    {giftData.suggestion.keywords?.map((keyword, idx) => (
                                                        <span key={idx} className="bg-yellow-200 text-gray-800 px-3 py-1 rounded-full text-sm font-medium">
                                                            {keyword}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>

                                            <div className="bg-green-50 border-2 border-green-300 rounded-xl p-4 text-center">
                                                <p className="text-sm text-gray-600">완료 시 획득 경험치</p>
                                                <p className="text-2xl font-bold text-green-600">+{giftData.exp_reward} EXP</p>
                                            </div>
                                        </div>
                                    )}

                                    <div className="mt-6 flex gap-3">
                                        <button
                                            onClick={() => setGiftModalOpen(false)}
                                            className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-3 px-6 rounded-xl transition-colors"
                                        >
                                            나중에
                                        </button>
                                        <button
                                            onClick={() => {
                                                setGiftModalOpen(false);
                                                navigate('/blog/post', {
                                                    state: {
                                                        suggestion: giftData.suggestion,
                                                        isDailyChallenge: true
                                                    }
                                                });
                                            }}
                                            className="flex-1 bg-yellow-400 hover:bg-yellow-500 text-gray-800 font-bold py-3 px-6 rounded-xl transition-colors"
                                        >
                                            지금 쓰러 가기 ✍️
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </Panel>
    );
};

export default MainCenterPanel;
