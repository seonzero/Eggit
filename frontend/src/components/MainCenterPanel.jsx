import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../utils/apiClient';
import { Panel } from './CommonUI';
import { ArrowRight, Trash2, X, Sun, Home, Gift } from 'lucide-react'; // Gift 아이콘 추가
import NotificationPopup from './NotificationPopup';
import useUserStore from '../store/useUserStore';
import useDeploymentStore from '../store/useDeploymentStore'; 
import TitleLogo from '../assets/images/TitleLogo.png';
import InsideBg from '../assets/images/inside.png';
import OutsideBg from '../assets/images/outside.png';
import GiftBoxModal from './GiftBoxModal'; // [New] 선물 모달 컴포넌트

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

const MainCenterPanel = ({ isMe = true, targetUserId = null }) => {
    const navigate = useNavigate();
    const { user: currentUser } = useUserStore();
    const { deployStatus, deployMessage, resetStatus } = useDeploymentStore();

    const [avatarData, setAvatarData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [chatLogs, setChatLogs] = useState([]);
    const [chatMinimized, setChatMinimized] = useState(false);
    const [chatHeight, setChatHeight] = useState(140); 
    const [isDragging, setIsDragging] = useState(false);
    const chatPanelRef = useRef(null);
    const [currentQuote, setCurrentQuote] = useState("");
    const [needsTest, setNeedsTest] = useState(false);
    const [notification, setNotification] = useState({ show: false, message: '', type: 'info' });
    const [guestbookText, setGuestbookText] = useState("");
    const [isOutside, setIsOutside] = useState(false);

    // [New] Gift State
    const [hasGift, setHasGift] = useState(false);
    const [showGiftModal, setShowGiftModal] = useState(false);

    // [New] Check Gift Status
    useEffect(() => {
        if (!isMe) return;

        const checkGift = async () => {
            try {
                const res = await apiClient.get('/gift/today');
                // 안 연 선물(is_opened: false)이 있고, 선물 데이터가 존재하면(has_gift: true)
                if (res.data.has_gift && !res.data.is_opened) {
                    setHasGift(true);
                } else {
                    setHasGift(false);
                }
            } catch (err) {
                console.error("Gift Check Failed:", err);
            }
        };
        checkGift();
    }, [isMe]);

    // Handle deployment status updates
    useEffect(() => {
        if (!deployStatus || deployStatus === 'idle') return;

        setCurrentQuote(deployMessage);

        const newLog = {
            id: `sys-${Date.now()}`,
            type: deployStatus === 'success' ? 'complete' : 'greeting', 
            text: `📢 ${deployMessage}`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };

        setChatLogs(prev => [...prev.slice(-19), newLog]);

        if (deployStatus === 'success' || deployStatus === 'error') {
            const timer = setTimeout(() => {
                resetStatus();
                if (isMe) {
                     const randomQuote = avatarQuotes[Math.floor(Math.random() * avatarQuotes.length)];
                     setCurrentQuote(randomQuote);
                } else {
                    setCurrentQuote("");
                }
            }, 5000); 
            return () => clearTimeout(timer);
        }
    }, [deployStatus, deployMessage, resetStatus, isMe]);


    const loadAvatar = () => {
        const url = isMe ? '/avatar/me' : `/avatar/user/${targetUserId}`;

        apiClient.get(url)
            .then(res => {
                setAvatarData(res.data);
                const stage = res.data.growth_stage?.toUpperCase();
                if (isMe && (stage === 'EGG' || res.data.level === 1)) {
                    setNeedsTest(true);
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

    // Set a random quote
    useEffect(() => {
        if (!isMe) {
            setCurrentQuote("");
            return;
        }
        
        if (deployStatus !== 'idle') return;

        const randomQuote = avatarQuotes[Math.floor(Math.random() * avatarQuotes.length)];
        setCurrentQuote(randomQuote);

        const newLog = {
            id: `quote-${Date.now()}`,
            type: 'quote',
            text: `🗨️ ${randomQuote}`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setChatLogs(prev => [...prev.slice(-19), newLog]);
    }, [isMe, deployStatus]); 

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

            showNotification("방명록을 남겼습니다! ✨", "success");
            setGuestbookText("");
            loadGuestbookLogs();
        } catch (err) {
            console.error("방명록 작성 실패:", err);
            showNotification(`작성 실패: ${err.response?.data?.detail || "오류 발생"}`, "error");
        }
    };

    const handleDeleteGuestbook = async (dbId) => {
        if (!window.confirm("방명록을 삭제하시겠습니까?")) return;
        try {
            await apiClient.delete(`/guestbook/${dbId}`);
            showNotification("방명록이 삭제되었습니다.", "info");
            loadGuestbookLogs();
        } catch (err) {
            console.error("방명록 삭제 실패:", err);
            showNotification("삭제 실패했습니다.", "error");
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

    const avatarSrc = getAvatarSrc(avatarData);

    const showNotification = (message, type = 'info') => {
        setNotification({ show: true, message, type });
    };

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
            const maxHeight = panelRect.height * 0.3; 

            const mouseY = e.clientY;
            const panelBottom = panelRect.bottom - 16; 
            const newHeight = panelBottom - mouseY;

            if (newHeight >= 48 && newHeight <= maxHeight) {
                setChatHeight(newHeight);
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
            <NotificationPopup
                show={notification.show}
                message={notification.message}
                type={notification.type}
                onClose={() => setNotification({ show: false, message: '', type: 'info' })}
            />
            
            {/* [New] Gift Modal */}
            {showGiftModal && (
                <GiftBoxModal 
                    onClose={() => {
                        setShowGiftModal(false);
                        // 모달 닫을 때 선물 상태 재확인 (퀴즈 풀었으면 아이콘 사라지게)
                        setHasGift(false); 
                    }} 
                />
            )}

            <div className="flex flex-col h-full relative">
                {/* Nest Area */}
                <div className="h-full relative overflow-hidden">
                    <div
                        className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-all duration-700 background-feather"
                        style={{ backgroundImage: `url(${isOutside ? OutsideBg : InsideBg})` }}
                    ></div>

                    {isOutside && <div className="outside-light-beam"></div>}

                    <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '24px 24px' }}></div>

                    {/* Logo */}
                    <div className="absolute top-4 left-4 z-10 pointer-events-none">
                        <img src={TitleLogo} alt="Eggit Logo" className="w-40 h-auto drop-shadow-md opacity-80" />
                    </div>

                    {/* Toggle Button */}
                    <div className="absolute top-4 right-4 z-20">
                        <button
                            onClick={() => setIsOutside(!isOutside)}
                            className="w-12 h-12 bg-white/20 backdrop-blur-md border border-white/40 rounded-xl flex items-center justify-center cursor-pointer hover:bg-white/40 active:scale-95 transition-all text-white"
                            title={isOutside ? "집 안으로" : "밖으로"}
                        >
                            {isOutside ? <Home size={24} /> : <Sun size={24} />}
                        </button>
                    </div>

                    {/* [New] Gift Box Icon */}
                    {isMe && hasGift && (
                        <div 
                            className="absolute bottom-20 right-8 z-50 animate-bounce cursor-pointer hover:scale-110 transition-transform" 
                            onClick={() => setShowGiftModal(true)}
                        >
                            <div className="relative group">
                                <Gift size={48} className="text-pink-500 drop-shadow-lg filter" />
                                <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-ping"></div>
                                <div className="absolute bottom-full mb-2 right-0 bg-white/90 backdrop-blur px-3 py-1.5 rounded-lg text-xs font-bold shadow-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap text-gray-800 border border-pink-100">
                                    오늘의 선물이 도착했어요! 🎁
                                </div>
                            </div>
                        </div>
                    )}
                </div>
                
                {/* Avatar area */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none" style={{ zIndex: 5, paddingTop: '25%', paddingBottom: '5%' }}>
                    <div className="relative pointer-events-auto flex items-center justify-center w-full h-full px-10">

                        {currentQuote && (isMe || deployStatus !== 'idle') && (
                            <div className="absolute bottom-[65%] left-1/2 -translate-x-1/2 mb-6 z-50">
                                <div className="speech-bubble-tiled p-2 text-center">
                                    <p className="text-gray-900 font-bold text-sm leading-relaxed" style={{ fontFamily: 'RoundedFixedsys' }}>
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

                        {needsTest && isMe && deployStatus === 'idle' && (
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
                                    <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-5 h-5 bg-gradient-to-br from-amber-50 to-orange-50 border-r-3 border-b-3 border-amber-400 rotate-45"></div>
                                </div>
                            </button>
                        )}
                    </div>
                </div>

                {/* Chat panel */}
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
                        {/* Resize Handle */}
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

                        {/* Guestbook Input */}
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