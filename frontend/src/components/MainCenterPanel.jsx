import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../utils/apiClient';
import { Panel } from './CommonUI';
import { ArrowRight, Trash2, X, Sun, Home, Gift, ExternalLink } from 'lucide-react'; 
import NotificationPopup from './NotificationPopup';
import useUserStore from '../store/useUserStore';
import useDeploymentStore from '../store/useDeploymentStore'; 
import TitleLogo from '../assets/images/TitleLogo.png';
import InsideBg from '../assets/images/inside.png';
import OutsideBg from '../assets/images/outside.png';
import GiftBoxModal from './GiftBoxModal';
import { useGeneration } from '../contexts/GenerationContext'; 

// Dynamically import all avatar images
const avatarImages = import.meta.glob('../assets/images/**/*.png', { eager: true });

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
    
    // [Store] Deployment (블로그 배포 상태)
    const { deployStatus, deployMessage, blogUrl, resetStatus: resetDeploy } = useDeploymentStore();

    // [Context] AI Generation (tasks 구독)
    const { tasks, removeTask, resetGeneration } = useGeneration(); 

    // [Derived State] 현재 활성화된 AI 작업 상태 확인 (렌더링용)
    const activeTaskEntry = Object.entries(tasks || {}).find(([_, t]) => t.status !== 'idle');
    const aiStatus = activeTaskEntry ? activeTaskEntry[1].status : 'idle';

    const [avatarData, setAvatarData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [chatLogs, setChatLogs] = useState([]);
    const [chatMinimized, setChatMinimized] = useState(false);
    const [chatHeight, setChatHeight] = useState(140); 
    const [isDragging, setIsDragging] = useState(false);
    const chatPanelRef = useRef(null);
    
    // [State] 말풍선 통합 관리
    const [currentQuote, setCurrentQuote] = useState("");
    const [bubbleAction, setBubbleAction] = useState(null); // { label, onClick, icon }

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

    // 2. [Integrated Logic] 상태 변화에 따른 말풍선 및 로그 처리 (배포 + AI)
    useEffect(() => {
        if (!isMe) return;

        // (A) 배포 상태 처리
        if (deployStatus && deployStatus !== 'idle') {
            if (deployStatus === 'processing') {
                setCurrentQuote(deployMessage || "블로그를 배포하고 있어요! 잠시만 기다려주세요 🚀");
                setBubbleAction(null);
            } else if (deployStatus === 'success') {
                setCurrentQuote("배포가 완료되었습니다! 구경 가볼까요? 🎉");
                setBubbleAction({
                    label: "내 블로그 가기",
                    icon: ExternalLink,
                    onClick: () => {
                        if (blogUrl) window.open(blogUrl, '_blank');
                        resetDeploy(); 
                        setBubbleAction(null);
                    }
                });
            } else if (deployStatus === 'error') {
                setCurrentQuote("배포 중 오류가 발생했어요. 다시 시도해주세요. 😢");
                setBubbleAction({
                    label: "확인",
                    icon: X,
                    onClick: () => {
                        resetDeploy();
                        setBubbleAction(null);
                    }
                });
            }
            if (deployMessage) {
                 addSystemLog(deployStatus === 'success' ? 'complete' : 'info', `📢 ${deployMessage}`);
            }
            return;
        }

        // (B) AI 생성 상태 처리 (tasks 기반)
        if (activeTaskEntry) {
            const [taskId, task] = activeTaskEntry;

            if (task.status === 'processing') {
                setCurrentQuote("AI가 열심히 글을 쓰는 중이에요... 🧠✍️");
                setBubbleAction(null);
            } else if (task.status === 'success') {
                setCurrentQuote("글 작성이 완료되었어요! 확인해보러 갈까요? ✨");
                setBubbleAction({
                    label: "결과 확인하기",
                    icon: ArrowRight,
                    onClick: () => {
                        const targetTab = task.type?.includes('tech') ? 'tech' : 'docs';
                        
                        // [CRITICAL] 상태 복원을 위한 데이터 전달
                        navigate(`/blog/post?tab=${targetTab}`, { 
                            state: { 
                                restoreId: taskId,
                                aiResult: task.result,
                                taskType: task.type,
                                blogRepo: task.blog_repo,   // 블로그 정보
                                sourceRepo: task.source_repo // 소스 정보
                            } 
                        });
                        
                        removeTask(taskId); 
                        resetGeneration();
                        setBubbleAction(null);
                    }
                });
                addSystemLog('complete', '✅ AI 글 작성이 완료되었습니다.');
            } else if (task.status === 'failure') {
                setCurrentQuote("앗, 글 작성 중에 오류가 발생했어요. 😢");
                setBubbleAction({
                    label: "확인",
                    icon: X,
                    onClick: () => {
                        removeTask(taskId);
                        resetGeneration();
                        setBubbleAction(null);
                    }
                });
                addSystemLog('error', '❌ AI 글 작성 실패.');
            }
            return;
        }

        // (C) Idle
        setBubbleAction(null);

    }, [deployStatus, deployMessage, blogUrl, tasks, isMe, navigate, resetDeploy, removeTask, resetGeneration]);


    // 3. Random quote
    useEffect(() => {
        if (!isMe) { setCurrentQuote(""); return; }
        
        const hasActiveTask = Object.values(tasks || {}).some(t => t.status !== 'idle');
        if (deployStatus !== 'idle' || hasActiveTask || bubbleAction) return;

        const randomQuote = avatarQuotes[Math.floor(Math.random() * avatarQuotes.length)];
        setCurrentQuote(randomQuote);
        
    }, [isMe, deployStatus, tasks, bubbleAction]); 


    // [Helper] 로그 추가 함수
    const addSystemLog = (type, text) => {
        const newLog = { 
            id: `sys-${Date.now()}-${Math.random()}`, 
            type, 
            text, 
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
        };
        setChatLogs(prev => {
            if (prev.length > 0 && prev[prev.length - 1].text === text) return prev;
            return [...prev.slice(-19), newLog];
        });
    };

    // 5. Avatar Load & Guestbook
    const loadAvatar = () => {
        const url = isMe ? '/avatar/me' : `/avatar/user/${targetUserId}`;
        apiClient.get(url).then(res => {
            setAvatarData(res.data);
            const stage = res.data.growth_stage?.toUpperCase();
            if (isMe && (stage === 'EGG' || res.data.level === 1)) {
                setNeedsTest(true);
            } else {
                setNeedsTest(false);
            }
            setLoading(false);
        }).catch(err => {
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
            if (chatLogs.length === 0) addSystemLog('greeting', '안녕! 오늘도 힘내서 코딩하자! 💪');
        } else {
            loadGuestbookLogs();
        }
        const handleAvatarUpdate = () => { loadAvatar(); loadGuestbookLogs(); };
        window.addEventListener('avatarUpdated', handleAvatarUpdate);
        return () => { window.removeEventListener('avatarUpdated', handleAvatarUpdate); };
    }, [isMe, targetUserId]);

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
            
            {showGiftModal && (
                <GiftBoxModal 
                    onClose={() => {
                        setShowGiftModal(false);
                        setGiftStatus('opened');
                    }} 
                />
            )}

            {isMe && giftStatus === 'unopened' && !showGiftModal && (
                <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 50 }}>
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

                    {/* Right Top Toolbar (Toggle + Gift) */}
                    <div className="absolute top-4 right-4 z-20 flex flex-col gap-2">
                        <button 
                            onClick={() => setIsOutside(!isOutside)} 
                            className="w-12 h-12 bg-white/20 backdrop-blur-md border border-white/40 rounded-xl flex items-center justify-center cursor-pointer hover:bg-white/40 active:scale-95 transition-all text-white shadow-lg" 
                            title={isOutside ? "집 안으로" : "밖으로"}
                        >
                            {isOutside ? <Home size={24} /> : <Sun size={24} />}
                        </button>
                        {isMe && giftStatus === 'opened' && (
                             <button
                                onClick={() => setShowGiftModal(true)}
                                className="w-12 h-12 bg-white/20 backdrop-blur-md border border-white/40 rounded-xl flex items-center justify-center cursor-pointer hover:bg-white/40 active:scale-95 transition-all group shadow-lg"
                                title="오늘의 선물 다시 보기"
                            >
                                <Gift size={24} className="text-pink-300 group-hover:text-pink-500 drop-shadow-md transition-colors" />
                            </button>
                        )}
                    </div>
                </div>
                
                {/* Avatar area (Z-Index: 5) */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none" style={{ zIndex: 5, paddingTop: '25%', paddingBottom: '5%' }}>
                    <div className="relative pointer-events-auto flex flex-col items-center justify-center">

                        {/* ======================================================= */}
                        {/* [Modified] 말풍선 (Bubble) Component */}
                        {/* ======================================================= */}
                        {(needsTest || currentQuote) && isMe && (
                            <div className="absolute bottom-[105%] left-1/2 -translate-x-1/2 w-64 animate-bounce-subtle z-20">
                                <div className={`
                                    relative bg-white px-6 py-4 rounded-3xl shadow-xl border-2 text-center
                                    ${bubbleAction ? 'border-indigo-400 ring-4 ring-indigo-100' : 'border-gray-200'}
                                    ${(aiStatus === 'failure' || deployStatus === 'error') ? 'border-red-400 bg-red-50' : ''}
                                `}>
                                    {/* 텍스트 */}
                                    <p className="font-bold text-gray-800 text-sm whitespace-pre-wrap leading-relaxed" style={{ fontFamily: 'RoundedFixedsys', color: 'inherit' }}>
                                        {needsTest ? "알을 깨러 가볼까요? 🥚✨" : currentQuote}
                                    </p>

                                    {/* 액션 버튼 (조건부 렌더링) */}
                                    {bubbleAction && (
                                        <button 
                                            onClick={bubbleAction.onClick}
                                            className="mt-3 w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-md active:scale-95"
                                        >
                                            {bubbleAction.label}
                                            {bubbleAction.icon && <bubbleAction.icon size={12} strokeWidth={3} />}
                                        </button>
                                    )}

                                    {/* 말풍선 꼬리 */}
                                    <div className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 w-5 h-5 bg-white border-b-2 border-r-2 border-gray-200 rotate-45"></div>
                                </div>
                            </div>
                        )}

                        {/* Avatar Image */}
                        <div 
                            className={`w-60 h-60 transition-transform duration-500 hover:scale-105 cursor-pointer ${isOutside ? 'outside-avatar-shadow animate-float' : 'drop-shadow-2xl animate-float'}`}
                            onClick={needsTest ? () => navigate('/test', { state: { mode: 'egg', matchType: avatarData?.match_type } }) : null}
                        >
                            {avatarSrc ? <img src={avatarSrc} alt="Avatar" className="h-full w-full object-contain" /> : <span className="text-7xl">🥚</span>}
                        </div>
                    </div>
                </div>

                {/* Chat Panel (Bottom) */}
                <div ref={chatPanelRef} className="absolute bottom-4 left-4 right-4 z-20" style={{ height: chatMinimized ? '48px' : `${chatHeight}px`, transition: isDragging ? 'none' : 'height 0.2s ease' }}>
                    <div className="h-full bg-black/70 backdrop-blur-md rounded-2xl border-2 border-white/20 shadow-2xl flex flex-col overflow-hidden relative">
                        <div onMouseDown={handleMouseDown} className="absolute top-0 left-0 right-0 h-4 cursor-ns-resize z-30 group"><div className="absolute top-2 left-1/2 w-12 h-1 bg-white/30 rounded-full group-hover:bg-white/50"></div></div>
                        <button onClick={() => setChatMinimized(!chatMinimized)} className="absolute top-2 right-2 p-1.5 hover:bg-white/10 rounded-lg text-white z-20">
                            {chatMinimized ? <ArrowRight className="-rotate-90" size={16}/> : <ArrowRight className="rotate-90" size={16}/>}
                        </button>
                        
                        <div className={`flex-1 overflow-y-auto px-5 py-4 space-y-2 no-scrollbar ${chatMinimized ? 'hidden' : ''}`}>
                            {chatLogs.map((log) => (
                                <div key={log.id} className="flex items-center justify-between group/log animate-slide-in">
                                    <div className="flex items-start gap-2 min-w-0">
                                        <span className={`text-[10px] font-black ${log.type === 'complete' ? 'text-green-400' : 'text-blue-400'} flex-shrink-0`}>[{log.timestamp}]</span>
                                        <span className="text-sm font-bold text-white truncate">{log.text}</span>
                                    </div>
                                    {log.type === 'guestbook' && (isMe || log.authorId === currentUser?.id) && (
                                        <button onClick={() => handleDeleteGuestbook(log.dbId)} className="text-red-400 opacity-0 group-hover/log:opacity-100 hover:text-red-300"><Trash2 size={14}/></button>
                                    )}
                                </div>
                            ))}
                        </div>
                        
                        {!isMe && !chatMinimized && (
                            <form onSubmit={handleWriteGuestbook} className="px-5 py-3 bg-white/5 border-t border-white/10 flex gap-2">
                                <input type="text" value={guestbookText} onChange={(e) => setGuestbookText(e.target.value)} placeholder="방명록 남기기..." className="flex-1 bg-transparent text-white text-sm font-bold outline-none" />
                                <button type="submit" className="text-blue-400 font-black text-xs uppercase hover:text-blue-300">Write</button>
                            </form>
                        )}
                    </div>
                </div>
            </div>
        </Panel>
    );
};

export default MainCenterPanel;