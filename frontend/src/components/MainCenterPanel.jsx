import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../utils/apiClient';
import { Panel } from './CommonUI';
import { ArrowRight, Trash2, X, Sun, Home } from 'lucide-react';
import useUserStore from '../store/useUserStore';
import useNotificationStore from '../store/useNotificationStore';
import TitleLogo from '../assets/images/TitleLogo.png';
import InsideBg from '../assets/images/inside.png';
import OutsideBg from '../assets/images/outside.png';

// Dynamically import all avatar images
const avatarImages = import.meta.glob('../assets/images/**/*.png', { eager: true });

// 동물 이름 매핑
const animalNames = {
    "LAG": "토끼", "LAS": "햄스터", "LBG": "고양이", "LBS": "다람쥐",
    "VAG": "강아지", "VAS": "여우", "VBG": "펭귄", "VBS": "라쿤"
};

const avatarQuotes = [
    "오늘도 열심히 코딩해볼까?",
    "새로운 커밋이 필요해!",
    "둥지가 포근해서 좋아~",
    "블로그 글 쓰기 좋은 날씨네!",
    "에그머니나! 벌써 시간이?!",
    "커밋 한 번에 행복 한 번!"
];

const MainCenterPanel = ({ isMe = true, targetUserId = null }) => {
    const navigate = useNavigate();
    const { user: currentUser } = useUserStore();
    const { notify, confirm, evolution } = useNotificationStore();
    const [avatarData, setAvatarData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [chatLogs, setChatLogs] = useState([]);
    const [chatMinimized, setChatMinimized] = useState(false);
    const [chatHeight, setChatHeight] = useState(140); // Default height in pixels
    const [isDragging, setIsDragging] = useState(false);
    const chatPanelRef = useRef(null);
    const [currentQuote, setCurrentQuote] = useState("");
    const [needsTest, setNeedsTest] = useState(false);
    const [guestbookText, setGuestbookText] = useState("");
    const [isOutside, setIsOutside] = useState(false);

    const loadAvatar = () => {
        const url = isMe ? '/avatar/me' : `/avatar/user/${targetUserId}`;

        apiClient.get(url)
            .then(res => {
                setAvatarData(res.data);
                const stage = res.data.growth_stage?.toUpperCase();
                if (isMe && (stage === 'EGG' || res.data.level === 1)) {
                    setNeedsTest(true);
                } else {
                    setNeedsTest(false);
                }
                setLoading(false);
            })
            .catch(err => {
                console.error('Avatar API Error:', err);
                if (isMe) {
                    setAvatarData({ growth_stage: 'EGG', level: 1, exp: 0, max_exp: 10 });
                    setNeedsTest(true);
                }
                setLoading(false);
            });
    };

    const loadGuestbookLogs = async () => {
        if (isMe || !targetUserId) return;
        try {
            const res = await apiClient.get(`/guestbook/${targetUserId}`);

            // Convert guestbook entries to log format
            const logs = res.data.map(msg => ({
                id: `guest-${msg.id}`,
                dbId: msg.id,
                type: 'guestbook',
                authorId: msg.author_id,
                text: `${msg.author_name}: ${msg.content}`,
                timestamp: new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                rawTimestamp: new Date(msg.created_at).getTime()
            }));

            setChatLogs(logs.sort((a, b) => a.rawTimestamp - b.rawTimestamp).slice(-50));
        } catch (err) {
            console.error("방명록 로드 실패:", err);
        }
    };

    useEffect(() => {
        loadAvatar();

        if (isMe) {
            setChatLogs([{
                id: 'greeting',
                type: 'greeting',
                text: '안녕! 오늘도 힘내서 코딩하자! 💪',
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            }]);
        } else {
            loadGuestbookLogs();
        }

        const handleAvatarUpdate = () => {
            loadAvatar();
            loadGuestbookLogs();
        };
        window.addEventListener('avatarUpdated', handleAvatarUpdate);

        return () => {
            window.removeEventListener('avatarUpdated', handleAvatarUpdate);
        };
    }, [isMe, targetUserId]);

    // Set a random quote - Only if isMe
    useEffect(() => {
        if (!isMe) {
            setCurrentQuote("");
            return;
        }

        const randomQuote = avatarQuotes[Math.floor(Math.random() * avatarQuotes.length)];
        setCurrentQuote(randomQuote);

        const newLog = {
            id: `quote-${Date.now()}`,
            type: 'quote',
            text: `🗨️ ${randomQuote}`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setChatLogs(prev => [...prev.slice(-19), newLog]);
    }, [isMe]);

    const handleWriteGuestbook = async (e) => {
        e.preventDefault();
        const tid = targetUserId;
        if (!guestbookText.trim() || !tid) return;

        try {
            const payload = {
                owner_id: parseInt(tid),
                content: guestbookText
            };

            await apiClient.post('/guestbook', payload);

            notify("방명록을 남겼습니다! ✨", "success");
            setGuestbookText("");
            loadGuestbookLogs();
        } catch (err) {
            console.error("방명록 작성 실패:", err);
            notify(`작성 실패: ${err.response?.data?.detail || "오류 발생"}`, "error");
        }
    };

    const handleDeleteGuestbook = async (dbId) => {
        confirm("방명록을 삭제하시겠습니까?", async () => {
            try {
                await apiClient.delete(`/guestbook/${dbId}`);
                notify("방명록이 삭제되었습니다.", "success");
                loadGuestbookLogs();
            } catch (err) {
                console.error("방명록 삭제 실패:", err);
                notify("삭제 실패했습니다.", "error");
            }
        }, "삭제", "delete");
    };

    const getAvatarSrc = (data) => {
        if (!data) return null;
        let stage = data.growth_stage ? data.growth_stage.toUpperCase() : 'EGG';

        // 진화 연출 중인 경우, 결과 단계 전까지는 CHILD로 마스킹 (스포 방지)
        if (isMe && evolution.show && evolution.animStage !== 'result') {
            stage = 'CHILD';
        }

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


    // Chat resize handlers
    const handleMouseDown = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };

    useEffect(() => {
        const handleMouseMove = (e) => {
            if (!isDragging || !chatPanelRef.current) return;

            const panel = chatPanelRef.current.parentElement;
            const panelRect = panel.getBoundingClientRect();
            const maxHeight = panelRect.height * 0.3; // 30% of parent

            // Calculate from mouse position to panel bottom
            const mouseY = e.clientY;
            const panelBottom = panelRect.bottom - 16; // Account for bottom padding
            const newHeight = panelBottom - mouseY;

            if (newHeight >= 48 && newHeight <= maxHeight) {
                setChatHeight(newHeight);
                // 최소 높이에 도달하면 자동으로 최소화 상태로 전환
                if (newHeight <= 80) {
                    setChatMinimized(true);
                } else if (chatMinimized) {
                    setChatMinimized(false);
                }
            }
        };

        const handleMouseUp = () => {
            setIsDragging(false);
        };

        if (isDragging) {
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
        }

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging, chatMinimized]);

    if (loading) return <Panel className="h-full"><div className="h-full flex items-center justify-center">Loading...</div></Panel>;

    return (
        <Panel className="h-full">
            <div className="flex flex-col h-full relative">
                {/* Nest Area */}
                <div className="h-full relative overflow-hidden">
                    <div
                        className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-all duration-700 background-feather"
                        style={{ backgroundImage: `url(${isOutside ? OutsideBg : InsideBg})` }}
                    ></div>

                    {/* Outside Light Beam */}
                    {isOutside && <div className="outside-light-beam"></div>}

                    <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '24px 24px' }}></div>

                    {/* Center Logo at top */}
                    <div className="absolute top-6 left-1/2 -translate-x-1/2 z-10 pointer-events-none flex justify-center w-full">
                        <img src={TitleLogo} alt="Eggit Logo" className="w-48 h-auto opacity-90" />
                    </div>

                    {/* Toggle Button */}
                    <div className="absolute top-4 right-4 z-10">
                        <button
                            onClick={() => setIsOutside(!isOutside)}
                            className="w-14 h-14 bg-white/50 backdrop-blur-xl border-2 border-white rounded-2xl flex items-center justify-center cursor-pointer hover:bg-white/60 hover:scale-105 active:scale-95 transition-all shadow-[0_8px_32px_rgba(0,0,0,0.15)] group"
                            title={isOutside ? "집 안으로" : "밖으로"}
                        >
                            {isOutside ? (
                                <Home size={28} className="text-indigo-600 transition-colors group-hover:text-indigo-700" />
                            ) : (
                                <Sun size={28} className="text-amber-500 transition-colors group-hover:text-amber-600" />
                            )}
                        </button>
                    </div>
                </div>
                {/* Avatar area - moved 25% down from center */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none" style={{ zIndex: 5, paddingTop: '25%', paddingBottom: '5%' }}>
                    <div className="relative pointer-events-auto flex items-center justify-center w-full h-full px-10">

                        {needsTest && isMe && (
                            <div
                                onClick={() => navigate('/test', { state: { mode: 'egg', matchType: avatarData?.match_type } })}
                                className="absolute bottom-[65%] left-1/2 -translate-x-1/2 mb-6 z-50 cursor-pointer hover:scale-105 transition-transform active:scale-95"
                            >
                                <div className="speech-bubble-tiled p-2 text-center animate-fade-in">
                                    <p className="text-gray-900 font-bold text-sm leading-relaxed" style={{ fontFamily: 'Umdot' }}>
                                        알을 깨러 가볼까요? 🥚✨
                                    </p>
                                </div>
                            </div>
                        )}

                        {currentQuote && !needsTest && isMe && (
                            <div className="absolute bottom-[65%] left-1/2 -translate-x-1/2 mb-6 z-50">
                                <div className="speech-bubble-tiled p-2 text-center animate-fade-in">
                                    <p className="text-gray-900 font-bold text-sm leading-relaxed" style={{ fontFamily: 'Umdot' }}>
                                        {currentQuote}
                                    </p>
                                </div>
                            </div>
                        )}

                        <div className={`relative w-60 h-60 flex items-center justify-center transition-transform duration-500 hover:scale-105 z-20 ${isOutside ? 'outside-avatar-shadow animate-float' : 'drop-shadow-2xl animate-float'}`}>
                            {avatarSrc ? (
                                <img src={avatarSrc} alt="Avatar" className="h-full w-full object-contain" />
                            ) : (
                                <span className="text-7xl">🥚</span>
                            )}
                        </div>


                    </div>
                </div>

                {/* Chat panel - resizable */}
                <div
                    ref={chatPanelRef}
                    className="absolute bottom-4 left-4 right-4"
                    style={{
                        zIndex: 10,
                        height: chatMinimized ? '48px' : `${chatHeight}px`,
                        transition: isDragging ? 'none' : 'height 0.2s ease'
                    }}
                >
                    <div className="h-full bg-black/70 backdrop-blur-md rounded-2xl border-2 border-white/20 shadow-2xl flex flex-col overflow-hidden relative">
                        {/* Resize Handle - Always show */}
                        <div
                            onMouseDown={handleMouseDown}
                            className="absolute top-0 left-0 right-0 h-4 cursor-ns-resize hover:bg-white/10 transition-colors z-30 group"
                            title="드래그하여 크기 조절"
                        >
                            <div className="absolute top-2 left-1/2 -translate-x-1/2 w-12 h-1 bg-white/30 rounded-full group-hover:bg-white/50"></div>
                        </div>

                        <button
                            onClick={() => setChatMinimized(!chatMinimized)}
                            className="absolute top-2 right-2 p-1.5 hover:bg-white/10 rounded-lg transition-colors z-20 bg-black/40 border border-white/10"
                        >
                            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                {chatMinimized ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" /> : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />}
                            </svg>
                        </button>

                        <div className={`flex-1 overflow-y-auto px-5 py-4 space-y-2 no-scrollbar ${chatMinimized ? 'hidden' : ''}`}>
                            {chatLogs.map((log) => (
                                <div key={log.id} className="flex items-center justify-between group/log animate-slide-in">
                                    <div className="flex items-start gap-2 min-w-0">
                                        <span className={`text-[10px] font-black ${log.type === 'complete' ? 'text-green-400' :
                                            log.type === 'greeting' ? 'text-blue-400' :
                                                log.type === 'quote' ? 'text-yellow-300' :
                                                    log.type === 'guestbook' ? 'text-pink-400' : 'text-orange-400'
                                            } flex-shrink-0`}>[{log.timestamp}]</span>
                                        <span className={`text-sm font-bold leading-relaxed truncate ${log.type === 'quote' ? 'text-yellow-50' : 'text-white'}`}>
                                            {log.text}
                                        </span>
                                    </div>
                                    {log.type === 'guestbook' && (isMe || log.authorId === currentUser?.id) && (
                                        <button
                                            onClick={() => handleDeleteGuestbook(log.dbId)}
                                            className="opacity-0 group-hover/log:opacity-100 p-1 hover:bg-white/10 rounded transition-all text-red-400 flex-shrink-0"
                                            title="삭제"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>

                        {/* Guestbook Input for Friends */}
                        {!isMe && !chatMinimized && (
                            <form onSubmit={handleWriteGuestbook} className="px-5 py-3 bg-white/5 border-t border-white/10 flex gap-2">
                                <input
                                    type="text"
                                    value={guestbookText}
                                    onChange={(e) => setGuestbookText(e.target.value)}
                                    placeholder="친구에게 방명록을 남겨보세요..."
                                    className="flex-1 bg-transparent border-none outline-none text-white text-sm font-bold placeholder:text-gray-500"
                                />
                                <button type="submit" className="text-blue-400 font-black text-xs uppercase hover:text-blue-300 transition-colors">Write</button>
                            </form>
                        )}

                        {chatMinimized && chatLogs.length > 0 && (
                            <div className="flex-1 px-5 py-2 flex items-center gap-3">
                                {(() => {
                                    // If friend view, prioritize showing guestbook logs
                                    const logs = [...chatLogs].reverse();
                                    const displayLog = !isMe
                                        ? (logs.find(l => l.type === 'guestbook') || logs[0])
                                        : logs[0];

                                    return (
                                        <>
                                            <span className="text-[10px] text-blue-400 font-black">[{displayLog.timestamp}]</span>
                                            <span className="text-sm text-white font-bold truncate pr-8">{displayLog.text}</span>
                                        </>
                                    );
                                })()}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </Panel >
    );
};

export default MainCenterPanel;
