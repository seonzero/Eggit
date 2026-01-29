import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Panel } from './CommonUI';
import { ArrowRight } from 'lucide-react';
import NotificationPopup from './NotificationPopup';
import TitleLogo from '../assets/images/TitleLogo.png';
import Room1Bg from '../assets/images/Room1.png';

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
    const [needsTest, setNeedsTest] = useState(false); // Track if user needs to complete test
    const [notification, setNotification] = useState({ show: false, message: '', type: 'info' });

    useEffect(() => {
        const token = localStorage.getItem('access_token');
        if (!token) return;

        axios.get(`${import.meta.env.VITE_API_URL}/avatar/me`, {
            headers: { Authorization: `Bearer ${token}` }
        })
            .then(res => {
                setAvatarData(res.data);
                // Check if user is in EGG stage - use case insensitive check and fallback
                const stage = res.data.growth_stage?.toUpperCase();
                if (stage === 'EGG' || res.data.level === 1) {
                    setNeedsTest(true);
                }
                setLoading(false);
            })
            .catch(err => {
                console.error('Avatar API Error:', err);
                setAvatarData({ growth_stage: 'EGG', level: 1, exp: 0, max_exp: 10 });
                setNeedsTest(true);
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

    const avatarSrc = getAvatarSrc(avatarData);

    const showNotification = (message, type = 'info') => {
        setNotification({ show: true, message, type });
    };

    if (loading) return <Panel className="h-full rounded-xl"><div className="h-full flex items-center justify-center">Loading...</div></Panel>;

    return (
        <Panel className="h-full rounded-xl border-gray-400 shadow-xl p-0 overflow-hidden">
            <NotificationPopup
                show={notification.show}
                message={notification.message}
                type={notification.type}
                onClose={() => setNotification({ show: false, message: '', type: 'info' })}
            />
            <div className="flex flex-col h-full relative">
                {/* Nest (둥지) Area */}
                <div className="h-full relative overflow-hidden">
                    {/* Room1 Background Image */}
                    <div
                        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
                        style={{ backgroundImage: `url(${Room1Bg})` }}
                    ></div>

                    {/* Dot Pattern Overlay */}
                    <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '24px 24px' }}></div>

                    {/* Top Logo */}
                    <div className="absolute top-2 left-1/2 -translate-x-1/2 z-0 pointer-events-none">
                        <img src={TitleLogo} alt="Eggit Logo" className="w-48 h-auto drop-shadow-md opacity-80" />
                    </div>
                </div>

                {/* Avatar & Bubble & Gift Section */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none pb-24" style={{ zIndex: 5 }}>
                    <div className="relative pointer-events-auto flex items-center justify-center w-full h-full px-10">

                        {/* Avatar Bubble (Speech style, synchronized with logger) - Hidden if user needs test */}
                        {currentQuote && !needsTest && (
                            <div className="absolute bottom-[65%] left-1/2 -translate-x-1/2 mb-6 z-50">
                                <div className="bg-white/70 backdrop-blur-md border-2 border-gray-800 px-6 py-2.5 rounded-2xl shadow-xl max-w-[300px] text-center">
                                    <p className="text-gray-900 font-bold text-sm" style={{ fontFamily: 'RoundedFixedsys' }}>{currentQuote}</p>
                                    <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-3 h-3 bg-white/70 border-r-2 border-b-2 border-gray-800 rotate-45"></div>
                                </div>
                            </div>
                        )}

                        {/* Avatar (Reverted size) */}
                        <div className="relative w-60 h-60 flex items-center justify-center transition-transform duration-500 hover:scale-105 z-20">
                            {avatarSrc ? (
                                <img src={avatarSrc} alt="My Avatar" className="h-full w-full object-contain drop-shadow-2xl animate-float" />
                            ) : (
                                <span className="text-7xl">🥚</span>
                            )}
                        </div>

                        {/* Interactive Speech Bubble for Egg Users Who Need Test */}
                        {needsTest && (
                            <button
                                onClick={() => navigate('/test')}
                                className="absolute bottom-[65%] left-1/2 -translate-x-1/2 z-50 group pointer-events-auto"
                            >
                                <div className="bg-gradient-to-br from-amber-50 to-orange-50 backdrop-blur-md border-3 border-amber-400 px-8 py-5 rounded-3xl shadow-2xl transition-all hover:scale-105 hover:shadow-amber-200/50 active:scale-95 text-center min-w-[320px] w-max">
                                    <p className="text-base font-black text-gray-800 leading-tight mb-2">
                                        아바타가 알 속에서 울고있어요 ㅠㅠ
                                    </p>
                                    <p className="text-amber-600 font-black text-sm flex items-center justify-center gap-2">
                                        깨우러 가볼까요? <ArrowRight size={18} className="animate-bounce-x" />
                                    </p>
                                    {/* Arrow for the bubble */}
                                    <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-5 h-5 bg-gradient-to-br from-amber-50 to-orange-50 border-r-3 border-b-3 border-amber-400 rotate-45"></div>
                                </div>
                            </button>
                        )}

                        {/* Gift Box Button - Positioned exactly above the maximized logger (h-[35%] + margin) */}
                        <button
                            onClick={() => showNotification("🎉 선물이 도착했습니다! (기능 준비 중)", "success")}
                            className="absolute right-8 bottom-[36%] w-14 h-14 bg-white border-4 border-yellow-400 rounded-2xl shadow-xl flex items-center justify-center text-3xl cursor-pointer hover:scale-110 active:scale-90 transition-transform z-30"
                            title="둥지 선물함"
                        >
                            🎁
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
            </div>
        </Panel>
    );
};

export default MainCenterPanel;
