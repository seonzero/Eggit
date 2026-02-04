import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../../utils/apiClient';
import { Panel } from '../common/CommonUI';
import useUserStore from '../../store/useUserStore';
import useNotificationStore from '../../store/useNotificationStore';
import useDeploymentStore from '../../store/useDeploymentStore';
import { useGeneration } from '../../contexts/GenerationContext';

// Sub-components
import GiftInteractionLayer from '../center/GiftInteractionLayer';
import MainAvatarScene from '../center/MainAvatarScene';
import SystemLogsPanel from '../center/SystemLogsPanel';

// Dynamically import all avatar images
const avatarImages = import.meta.glob('../../assets/images/**/*.png', { eager: true });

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
    const { deployStatus, deployMessage, resultUrl, resetStatus, setDeployStatus } = useDeploymentStore();
    const { tasks } = useGeneration(); // AI 작업 상태 가져오기

    const [avatarData, setAvatarData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [chatLogs, setChatLogs] = useState([]);
    const [chatMinimized, setChatMinimized] = useState(false);
    const [chatHeight, setChatHeight] = useState(140);
    const [isDragging, setIsDragging] = useState(false);
    const chatPanelRef = useRef(null);
    const [currentQuote, setCurrentQuote] = useState("");
    const [needsTest, setNeedsTest] = useState(false);
    const [guestbookText, setGuestbookText] = useState("");
    const [isOutside, setIsOutside] = useState(false);

    // [Gift State]
    const [giftStatus, setGiftStatus] = useState('none'); // 'none' | 'unopened' | 'opened'
    const [showGiftModal, setShowGiftModal] = useState(false);
    // 0. 선물 데이터 체크 함수 추출
    const checkGift = async () => {
        if (!isMe) return;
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

    // 1. 초기 선물 체크
    useEffect(() => {
        checkGift();
    }, [isMe]);

    // 2. AI 작업 상태 감지 및 Deployment Store 동기화
    // 2. AI 작업 상태 감지 및 Deployment Store 동기화 (다중 작업 지원)
    const prevTasksRef = useRef({});

    useEffect(() => {
        if (!isMe || !tasks) return;

        Object.entries(tasks).forEach(([taskId, task]) => {
            const prevTask = prevTasksRef.current[taskId];
            const currentStatus = task.status;
            const prevStatus = prevTask?.status;

            if (currentStatus === prevStatus) return;

            const taskType = task.type || task.requestPayload?.template_type || '';
            const isTech = taskType.includes('tech_blog') || (task.requestPayload?.template_type === 'tech_blog');
            const targetTab = isTech ? 'tech' : 'docs';
            const logId = `task-${taskId}-${currentStatus}-${Date.now()}`;
            const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

            let newLog = null;

            if (currentStatus === 'processing' && prevStatus !== 'processing') {
                const msg = isTech
                    ? "🤖 AI가 기술 블로그 글을 작성하고 있어요... ✍️"
                    : "📚 AI가 문서 사이트 내용을 생성하고 있어요... 🔨";

                newLog = { id: logId, type: 'info', text: msg, timestamp: timeStr };
                setDeployStatus('loading', msg, null, null);

            } else if (currentStatus === 'success' && prevStatus !== 'success') {
                const msg = isTech
                    ? "✨ AI 글쓰기 완료! 클릭하여 확인하세요! 🎉"
                    : "✨ 문서 생성 완료! 클릭하여 확인하세요! 📖";

                const linkUrl = `/blog/post?tab=${targetTab}`;
                const payload = task.requestPayload || {};

                // [Important] 네비게이션 시 전달할 state 데이터 포함 (설정 복원용)
                newLog = {
                    id: logId, type: 'complete', text: msg, timestamp: timeStr,
                    link: linkUrl,
                    navState: {
                        restoreId: taskId,
                        aiResult: task.result,
                        taskType,
                        activeTab: targetTab,
                        blogRepo: payload.blog_repo || payload.source_repo,
                        sourceRepo: payload.source_repo,
                        category: payload.selected_category
                    }
                };
                setDeployStatus('success', msg, null, linkUrl);

            } else if (currentStatus === 'failure' && prevStatus !== 'failure') {
                const msg = "❌ AI 작업 중 문제가 발생했습니다.";
                newLog = { id: logId, type: 'error', text: msg, timestamp: timeStr };
                setDeployStatus('error', msg, null, null);
            }

            if (newLog) {
                setChatLogs(prev => [...prev.slice(-19), newLog]);
            }
        });

        // 상태 스냅샷 갱신
        prevTasksRef.current = tasks;
    }, [tasks, isMe, setDeployStatus]);

    // 3. Deployment Status & Chat Logs
    useEffect(() => {
        if (!deployStatus || deployStatus === 'idle') return;

        // 채팅 로그에만 추가 (말풍선은 MainAvatarScene에서 deployMessage로 직접 처리)
        const newLog = {
            id: `sys-${Date.now()}`,
            type: deployStatus === 'success' ? 'complete' : deployStatus === 'error' ? 'error' : 'greeting',
            text: `📢 ${deployMessage}`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setChatLogs(prev => [...prev.slice(-19), newLog]);

        // 작업 완료/실패 시 일정 시간 후 초기화
        if (deployStatus === 'success' || deployStatus === 'error') {
            const timer = setTimeout(() => {
                resetStatus();
                // 초기화 후 랜덤 대사 설정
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

    // 3. Avatar Load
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
            setChatLogs([]);
        } else {
            loadGuestbookLogs();
        }

        const handleRefresh = () => {
            loadAvatar();
            if (!isMe) loadGuestbookLogs();
            checkGift(); // 퀘스트 완료 시 선물 상자가 생길 수 있으므로 체크
        };

        window.addEventListener('avatarUpdated', handleRefresh);
        window.addEventListener('questUpdated', handleRefresh);

        return () => {
            window.removeEventListener('avatarUpdated', handleRefresh);
            window.removeEventListener('questUpdated', handleRefresh);
        };
    }, [isMe, targetUserId]);

    // Random quote sync
    useEffect(() => {
        if (!isMe) { setCurrentQuote(""); return; }
        if (deployStatus !== 'idle') return;

        const randomQuote = avatarQuotes[Math.floor(Math.random() * avatarQuotes.length)];

        // 말풍선과 채팅 로그를 동시 업데이트 (동일 변수 사용)
        setCurrentQuote(randomQuote);

        const newLog = {
            id: `quote-${Date.now()}`,
            type: 'quote',
            text: `🗨️ ${randomQuote}`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };

        setChatLogs(prev => {
            // [Guard] 동일한 멘트가 이미 마지막 로그에 있다면 중복 추가 방지 (Strict Mode 등 대응)
            if (prev.length > 0 && prev[prev.length - 1].text === `🗨️ ${randomQuote}`) return prev;
            return [...prev.slice(-19), newLog];
        });
    }, [isMe, deployStatus]);

    const handleWriteGuestbook = async (e) => {
        e.preventDefault();
        const tid = targetUserId;
        if (!guestbookText.trim() || !tid) return;
        try {
            await apiClient.post('/guestbook', { owner_id: parseInt(tid), content: guestbookText });
            notify("방명록을 남겼습니다! ✨", "success");
            setGuestbookText("");
            loadGuestbookLogs();
            // 퀘스트 갱신 이벤트 발생
            window.dispatchEvent(new Event('questUpdated'));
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
        if (isMe && evolution.show && evolution.animStage !== 'result') {
            stage = 'CHILD';
        }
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
        <Panel className="h-full relative overflow-hidden">
            <GiftInteractionLayer
                isMe={isMe}
                giftStatus={giftStatus}
                showGiftModal={showGiftModal}
                setShowGiftModal={setShowGiftModal}
                setGiftStatus={setGiftStatus}
            />

            <MainAvatarScene
                isMe={isMe}
                isOutside={isOutside}
                setIsOutside={setIsOutside}
                avatarData={avatarData}
                needsTest={needsTest}
                currentQuote={currentQuote}
                avatarSrc={getAvatarSrc(avatarData)}
                deployStatus={deployStatus}
                deployMessage={deployMessage}
                navigate={navigate}
            />

            <SystemLogsPanel
                chatPanelRef={chatPanelRef}
                chatMinimized={chatMinimized}
                setChatMinimized={setChatMinimized}
                chatHeight={chatHeight}
                isDragging={isDragging}
                handleMouseDown={handleMouseDown}
                chatLogs={chatLogs}
                isMe={isMe}
                currentUser={currentUser}
                handleDeleteGuestbook={handleDeleteGuestbook}
                guestbookText={guestbookText}
                setGuestbookText={setGuestbookText}
                handleWriteGuestbook={handleWriteGuestbook}
                deployStatus={deployStatus}
                resultUrl={resultUrl}
            />
        </Panel>
    );
};

export default MainCenterPanel;
