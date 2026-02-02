import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../utils/apiClient';
import { Panel } from './CommonUI';
import { ArrowRight, Trash2, X, Sun, Home, Gift } from 'lucide-react'; 
import NotificationPopup from './NotificationPopup';
import useUserStore from '../store/useUserStore';
import useDeploymentStore from '../store/useDeploymentStore'; 
import TitleLogo from '../assets/images/TitleLogo.png';
import InsideBg from '../assets/images/inside.png';
import OutsideBg from '../assets/images/outside.png';
import GiftBoxModal from './GiftBoxModal';
import { useGeneration } from '../contexts/GenerationContext'; // [추가] Context Hook Import

// Dynamically import all avatar images
const avatarImages = import.meta.glob('../assets/images/**/*.png', { eager: true });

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

    // [New] AI Generation Context
    const { genStatus, genResult, resetGeneration } = useGeneration(); 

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

    // [Gift State]
    const [giftStatus, setGiftStatus] = useState('none'); // 'none' | 'unopened' | 'opened'
    const [showGiftModal, setShowGiftModal] = useState(false);

    // 1. 선물 데이터 체크
    useEffect(() => {
        if (!isMe) return;

        const checkGift = async () => {
            try {
                const res = await apiClient.get('/gift/today');
                console.log("🎁 [Frontend] Gift Check Response:", res.data);

                if (res.data.has_gift) {
                    setGiftStatus(res.data.is_opened ? 'opened' : 'unopened');
                } else {
                    setGiftStatus('none');
                }
            } catch (err) {
                console.error("Gift Check Failed:", err);
            }
        };
        checkGift();
    }, [isMe]);

    // 2. Deployment Status & Chat Logs (기존 로직 유지)
    useEffect(() => {
        if (!deployStatus || deployStatus === 'idle') return;
        
        // AI 작업 중이 아닐 때만 배포 메시지 표시 (우선순위: AI > Deploy)
        if (genStatus === 'idle') {
            setCurrentQuote(deployMessage);
        }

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
                // AI 작업 중이 아닐 때만 랜덤 대사 복귀
                if (isMe && genStatus === 'idle') {
                    const randomQuote = avatarQuotes[Math.floor(Math.random() * avatarQuotes.length)];
                    setCurrentQuote(randomQuote);
                } else if (!isMe) {
                    setCurrentQuote("");
                }
            }, 5000); 
            return () => clearTimeout(timer);
        }
    }, [deployStatus, deployMessage, resetStatus, isMe, genStatus]);

    // 3. [New] AI Status Handling (말풍선 제어)
    useEffect(() => {
        if (!isMe) return;

        if (genStatus === 'processing') {
            setCurrentQuote("AI가 열심히 글을 쓰는 중이에요... 🧠✍️");
        } else if (genStatus === 'success') {
            setCurrentQuote("글 작성이 완료되었어요! 클릭해서 확인해보세요! 🎉");
        } else if (genStatus === 'failure') {
            setCurrentQuote("앗, 글 작성 중에 오류가 발생했어요. 😢");
        }
        // idle 상태일 때는 Random Quote Effect가 담당
    }, [genStatus, isMe]);

    // 4. Random quote (기존 로직 + AI 상태 체크 추가)
    useEffect(() => {
        if (!isMe) { setCurrentQuote(""); return; }
        
        // 배포 중이거나 AI 작업 중이면 랜덤 대사 실행 안 함
        if (deployStatus !== 'idle' || genStatus !== 'idle') return;

        const randomQuote = avatarQuotes[Math.floor(Math.random() * avatarQuotes.length)];
        setCurrentQuote(randomQuote);
        
        const newLog = { id: `quote-${Date.now()}`, type: 'quote', text: `🗨️ ${randomQuote}`, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
        setChatLogs(prev => [...prev.slice(-19), newLog]);
    }, [isMe, deployStatus, genStatus]); 

    // 5. Avatar Load & Guestbook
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
            const logs = res.data.map(msg => ({
                id: `guest-${msg.id}`, dbId: msg.id, type: 'guestbook', authorId: msg.author_id,
                text: `${msg.author_name}: ${msg.content}`,
                timestamp: new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                rawTimestamp: new Date(msg.created_at).getTime()
            }));
            setChatLogs(logs.sort((a, b) => a.rawTimestamp - b.rawTimestamp).slice(-50));
        } catch (err) { console.error("방명록 로드 실패:", err); }
    };

    useEffect(() => {
        loadAvatar();
        if (isMe) {
            setChatLogs([{ id: 'greeting', type: 'greeting', text: '안녕! 오늘도 힘내서 코딩하자! 💪', timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]);
        } else {
            loadGuestbookLogs();
        }
        const handleAvatarUpdate = () => { loadAvatar(); loadGuestbookLogs(); };
        window.addEventListener('avatarUpdated', handleAvatarUpdate);
        return () => { window.removeEventListener('avatarUpdated', handleAvatarUpdate); };
    }, [isMe, targetUserId]);

    // Helper functions
    const handleWriteGuestbook = async (e) => {
        e.preventDefault();
        const tid = targetUserId;
        if (!guestbookText.trim() || !tid) return;
        try {
            await apiClient.post('/guestbook', { owner_id: parseInt(tid), content: guestbookText });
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
        } catch (err) { console.error("방명록 삭제 실패:", err); showNotification("삭제 실패했습니다.", "error"); }
    };

    // [New] AI 결과 확인 클릭 핸들러
    const handleBubbleClick = () => {
        if (genStatus === 'success') {
            // 결과 데이터 전달하며 블로그 작성 페이지로 이동
            navigate('/blog/post', { state: { aiResult: genResult } });
            resetGeneration(); // 상태 초기화 (말풍선 복구)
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
    const showNotification = (message, type = 'info') => { setNotification({ show: true, message, type }); };

    // Chat resize handlers
    const handleMouseDown = (e) => { e.preventDefault(); setIsDragging(true); };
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
                if (newHeight <= 80) setChatMinimized(true);
                else if (chatMinimized) setChatMinimized(false);
            }
        };
        const handleMouseUp = () => setIsDragging(false);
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
        <Panel className="h-full relative">
            <NotificationPopup show={notification.show} message={notification.message} type={notification.type} onClose={() => setNotification({ show: false, message: '', type: 'info' })} />
            
            {/* Gift Modal (최상위 레벨) */}
            {showGiftModal && (
                <GiftBoxModal 
                    onClose={() => {
                        setShowGiftModal(false);
                        setGiftStatus('opened');
                    }} 
                />
            )}

            {/* Gift Layer */}
            {isMe && giftStatus !== 'none' && (
                <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 50 }}>
                    {giftStatus === 'unopened' && !showGiftModal && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30 backdrop-blur-[2px] animate-fade-in pointer-events-auto">
                            <div 
                                className="flex flex-col items-center cursor-pointer hover:scale-110 transition-transform duration-300 group"
                                onClick={() => setShowGiftModal(true)}
                            >
                                <div className="relative">
                                    <Gift size={120} className="text-pink-500 drop-shadow-[0_0_30px_rgba(236,72,153,0.8)] animate-bounce" />
                                    <div className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full animate-ping"></div>
                                </div>
                                <div className="mt-6 bg-white/95 px-6 py-3 rounded-2xl shadow-2xl border-2 border-pink-300 animate-pulse group-hover:bg-white">
                                    <p className="text-lg font-black text-gray-800">🎁 오늘의 선물이 도착했습니다!</p>
                                    <p className="text-xs text-center text-gray-500 font-bold mt-1">클릭해서 열어보세요</p>
                                </div>
                            </div>
                        </div>
                    )}
                    {giftStatus === 'opened' && (
                        <div 
                            className="absolute bottom-20 right-8 pointer-events-auto cursor-pointer hover:scale-110 transition-transform group" 
                            onClick={() => setShowGiftModal(true)}
                            title="오늘의 선물 다시 보기"
                        >
                            <div className="relative p-2 bg-white/10 backdrop-blur-md rounded-full border border-white/20 hover:bg-white/20 transition-colors">
                                <Gift size={32} className="text-pink-400 drop-shadow-md opacity-90 group-hover:opacity-100 group-hover:text-pink-500" />
                                <div className="absolute top-0 right-0 w-2.5 h-2.5 bg-green-400 rounded-full border border-white"></div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            <div className="flex flex-col h-full relative" style={{ zIndex: 0 }}>
                {/* Nest Area (Background) */}
                <div className="h-full relative overflow-hidden">
                    <div className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-all duration-700 background-feather" style={{ backgroundImage: `url(${isOutside ? OutsideBg : InsideBg})` }}></div>
                    {isOutside && <div className="outside-light-beam"></div>}
                    <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '24px 24px' }}></div>

                    {/* Logo */}
                    <div className="absolute top-4 left-4 z-10 pointer-events-none">
                        <img src={TitleLogo} alt="Eggit Logo" className="w-40 h-auto drop-shadow-md opacity-80" />
                    </div>

                    {/* Toggle Button */}
                    <div className="absolute top-4 right-4 z-20">
                        <button onClick={() => setIsOutside(!isOutside)} className="w-12 h-12 bg-white/20 backdrop-blur-md border border-white/40 rounded-xl flex items-center justify-center cursor-pointer hover:bg-white/40 active:scale-95 transition-all text-white" title={isOutside ? "집 안으로" : "밖으로"}>
                            {isOutside ? <Home size={24} /> : <Sun size={24} />}
                        </button>
                    </div>
                </div>
                
                {/* Avatar area (Z-Index: 5) */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none" style={{ zIndex: 5, paddingTop: '25%', paddingBottom: '5%' }}>
                    <div className="relative pointer-events-auto flex items-center justify-center w-full h-full px-10">

                        {/* ======================================================= */}
                        {/* [Modified] 말풍선 로직 (테스트 필요, AI 상태, 일반 대사 통합) */}
                        {/* ======================================================= */}
                        {(needsTest || currentQuote) && isMe && (
                            <div
                                onClick={needsTest ? () => navigate('/test', { state: { mode: 'egg', matchType: avatarData?.match_type } }) : handleBubbleClick}
                                className={`absolute bottom-[65%] left-1/2 -translate-x-1/2 mb-6 z-50 transition-all duration-300
                                    ${(needsTest || genStatus === 'success') ? "cursor-pointer hover:scale-105 active:scale-95" : ""}`}
                            >
                                <div className={`speech-bubble-tiled p-2 text-center animate-fade-in
                                    ${genStatus === 'processing' ? 'border-purple-300 bg-purple-50 text-purple-800' : ''}
                                    ${genStatus === 'success' ? 'border-green-400 bg-green-50 text-green-800 ring-2 ring-green-200' : ''}
                                    ${genStatus === 'failure' ? 'border-red-300 bg-red-50 text-red-800' : ''}
                                `}>
                                    <p className="font-bold text-sm leading-relaxed" style={{ fontFamily: 'RoundedFixedsys', color: 'inherit' }}>
                                        {needsTest ? "알을 깨러 가볼까요? 🥚✨" : currentQuote}
                                    </p>
                                </div>
                            </div>
                        )}

                        <div className={`relative w-60 h-60 flex items-center justify-center transition-transform duration-500 hover:scale-105 z-20 ${isOutside ? 'outside-avatar-shadow animate-float' : 'drop-shadow-2xl animate-float'}`}>
                            {avatarSrc ? <img src={avatarSrc} alt="Avatar" className="h-full w-full object-contain" /> : <span className="text-7xl">🥚</span>}
                        </div>

                    </div>
                </div>

                {/* Chat panel (Z-Index: 10) */}
                <div ref={chatPanelRef} className="absolute bottom-4 left-4 right-4" style={{ zIndex: 10, height: chatMinimized ? '48px' : `${chatHeight}px`, transition: isDragging ? 'none' : 'height 0.2s ease' }}>
                    <div className="h-full bg-black/70 backdrop-blur-md rounded-2xl border-2 border-white/20 shadow-2xl flex flex-col overflow-hidden relative">
                        <div onMouseDown={handleMouseDown} className="absolute top-0 left-0 right-0 h-4 cursor-ns-resize hover:bg-white/10 transition-colors z-30 group" title="드래그하여 크기 조절">
                            <div className="absolute top-2 left-1/2 -translate-x-1/2 w-12 h-1 bg-white/30 rounded-full group-hover:bg-white/50"></div>
                        </div>
                        <button onClick={() => setChatMinimized(!chatMinimized)} className="absolute top-2 right-2 p-1.5 hover:bg-white/10 rounded-lg transition-colors z-20 bg-black/40 border border-white/10">
                            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                {chatMinimized ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" /> : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />}
                            </svg>
                        </button>
                        <div className={`flex-1 overflow-y-auto px-5 py-4 space-y-2 no-scrollbar ${chatMinimized ? 'hidden' : ''}`}>
                            {chatLogs.map((log) => (
                                <div key={log.id} className="flex items-center justify-between group/log animate-slide-in">
                                    <div className="flex items-start gap-2 min-w-0">
                                        <span className={`text-[10px] font-black ${log.type === 'complete' ? 'text-green-400' : log.type === 'greeting' ? 'text-blue-400' : log.type === 'quote' ? 'text-yellow-300' : log.type === 'guestbook' ? 'text-pink-400' : 'text-orange-400'} flex-shrink-0`}>[{log.timestamp}]</span>
                                        <span className={`text-sm font-bold leading-relaxed truncate ${log.type === 'quote' ? 'text-yellow-50' : 'text-white'}`}>{log.text}</span>
                                    </div>
                                    {log.type === 'guestbook' && (isMe || log.authorId === currentUser?.id) && (
                                        <button onClick={() => handleDeleteGuestbook(log.dbId)} className="opacity-0 group-hover/log:opacity-100 p-1 hover:bg-white/10 rounded transition-all text-red-400 flex-shrink-0" title="삭제"><Trash2 size={14} /></button>
                                    )}
                                </div>
                            ))}
                        </div>
                        {!isMe && !chatMinimized && (
                            <form onSubmit={handleWriteGuestbook} className="px-5 py-3 bg-white/5 border-t border-white/10 flex gap-2">
                                <input type="text" value={guestbookText} onChange={(e) => setGuestbookText(e.target.value)} placeholder="친구에게 방명록을 남겨보세요..." className="flex-1 bg-transparent border-none outline-none text-white text-sm font-bold placeholder:text-gray-500" />
                                <button type="submit" className="text-blue-400 font-black text-xs uppercase hover:text-blue-300 transition-colors">Write</button>
                            </form>
                        )}
                        {chatMinimized && chatLogs.length > 0 && (
                            <div className="flex-1 px-5 py-2 flex items-center gap-3">
                                {(() => {
                                    const logs = [...chatLogs].reverse();
                                    const displayLog = !isMe ? (logs.find(l => l.type === 'guestbook') || logs[0]) : logs[0];
                                    return <><span className="text-[10px] text-blue-400 font-black">[{displayLog.timestamp}]</span><span className="text-sm text-white font-bold truncate pr-8">{displayLog.text}</span></>;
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