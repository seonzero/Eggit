import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Bell, Settings, Layers, PenTool, BarChart2, BookOpen,
    X, LogOut, ArrowRight, UserX, Send, Globe, TrendingUp, ArrowUpRight
} from 'lucide-react';

import { Panel } from './CommonUI';
import ChatSidebar from './ChatSidebar';
import useAuthStore from '../store/useAuthStore';
import useMessageStore from '../store/useMessageStore';
import useNotificationStore from '../store/useNotificationStore';
import useGuestbookStore from '../store/useGuestbookStore';
import apiClient from '../utils/apiClient';

const RightSidePanel = ({ isMe = true, targetUserId = null }) => {
    const navigate = useNavigate();
    const { notify, confirm } = useNotificationStore();
    const { open: openGuestbook } = useGuestbookStore();
    const sidebarRef = useRef(null);

    // [State] 데이터 상태 관리
    const [quests, setQuests] = useState([]);
    const [analytics, setAnalytics] = useState({
        totalCommits: 0, totalPrs: 0, totalStars: 0,
        todayVisitors: 0, totalVisitors: 0, weeklyVisitors: 0,
        techStack: [],
        totalPosts: 0
    });

    const [activeTab, setActiveTab] = useState(null);
    const [blogUrl, setBlogUrl] = useState('');

    // [State] 중복 클릭 방지용 상태 (처리 중인 퀘스트 ID 목록)
    const [claimingIds, setClaimingIds] = useState(new Set());
    // [State] 새로 채워진 주간 출석 인덱스 (반짝임 효과용)
    const [newlyFilledIdx, setNewlyFilledIdx] = useState(-1);
    const [lastWeeklyCount, setLastWeeklyCount] = useState(-1);

    const logout = useAuthStore((state) => state.logout);
    const { totalUnread = 0 } = useMessageStore();

    // [API] 데이터 로드
    const loadData = async () => {
        const token = localStorage.getItem('access_token');
        if (!token) return;

        try {
            const [questsRes, dashboardRes, analyticsRes] = await Promise.all([
                apiClient.get('/quests/'),
                apiClient.get('/dashboard/summary'),
                apiClient.get(isMe ? '/analytics' : `/analytics?user_id=${targetUserId}`)
            ]);

            if (Array.isArray(questsRes.data)) {
                setQuests(questsRes.data);

                // 주간 출석 카운트 변화 감지
                const weeklyQuest = questsRes.data.find(q => q.type === 'WEEKLY' && q.text?.includes('5 days'));
                if (weeklyQuest) {
                    const currentCount = weeklyQuest.weekly_checkin_count || 0;
                    if (lastWeeklyCount !== -1 && currentCount > lastWeeklyCount) {
                        setNewlyFilledIdx(currentCount - 1);
                        setTimeout(() => setNewlyFilledIdx(-1), 2000);
                    }
                    setLastWeeklyCount(currentCount);
                }
            }

            const data = dashboardRes.data || {};
            setAnalytics({
                totalCommits: data.github_stats?.total_commits || 0,
                totalPrs: data.github_stats?.total_prs || 0,
                totalStars: data.github_stats?.total_stars || 0,
                todayVisitors: data.today_visitors || 0,
                totalVisitors: data.total_visitors || 0,
                weeklyVisitors: data.weekly_visitors || 0,
                techStack: data.tech_stack || [],
                totalPosts: analyticsRes.data.weekly_posts || 0
            });

            const savedBlog = localStorage.getItem('representative_blog_url');
            if (savedBlog) setBlogUrl(savedBlog);

        } catch (err) {
            console.error("데이터 로드 실패:", err);
        }
    };

    useEffect(() => {
        loadData();

        const handleQuestUpdate = () => {
            console.log("🔄 퀘스트 데이터 갱신 (Event)");
            loadData();
        };

        window.addEventListener('questUpdated', handleQuestUpdate);
        window.addEventListener('avatarUpdated', loadData);

        return () => {
            window.removeEventListener('questUpdated', handleQuestUpdate);
            window.removeEventListener('avatarUpdated', loadData);
        };
    }, [isMe, targetUserId]);

    // [Event] 사이드바 외부 클릭 감지
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (activeTab && sidebarRef.current && !sidebarRef.current.contains(event.target)) {
                setActiveTab(null);
            }
        };

        if (activeTab) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [activeTab]);


    const handleLogout = async () => {
        try {
            await apiClient.post('/auth/logout');
        } catch (err) {
            console.error('Logout API failed:', err);
        } finally {
            logout();
            navigate('/login');
        }
    };

    const handleDeleteAccount = async () => {
        confirm('정말로 탈퇴하시겠습니까? \n 모든 데이터가 삭제되며 복구할 수 없습니다.', async () => {
            try {
                await apiClient.delete('/users/me');
                notify('회원 탈퇴가 완료되었습니다.', 'success');
                setTimeout(() => {
                    logout();
                    navigate('/login');
                }, 1500);
            } catch (err) {
                console.error('Account deletion failed:', err);
                notify('탈퇴 처리 중 오류가 발생했습니다.', 'error');
            }
        }, "탈퇴", "delete");
    };

    const handleSaveBlogUrl = () => {
        if (!blogUrl.trim()) return;
        localStorage.setItem('representative_blog_url', blogUrl);
        notify('대표 블로그가 설정되었습니다!', 'success');
    };

    // [Effect] 파티클 생성 함수
    const createExpParticles = (buttonElement, expGained) => {
        let startX, startY;

        if (buttonElement) {
            const buttonRect = buttonElement.getBoundingClientRect();
            startX = buttonRect.left + buttonRect.width / 2;
            startY = buttonRect.top + buttonRect.height / 2;
        } else {
            startX = window.innerWidth * 0.8;
            startY = window.innerHeight * 0.5;
        }

        const expBar = document.getElementById('exp-bar-container');
        let targetX = 150, targetY = 150;

        if (expBar) {
            const expBarRect = expBar.getBoundingClientRect();
            targetX = expBarRect.left + expBarRect.width / 2;
            targetY = expBarRect.top + expBarRect.height / 2;
        }

        const particleCount = Math.max(3, Math.min(Math.floor(expGained / 2), 15));
        const emojis = ['✦', '✧', '✨', '✴', '✳'];

        for (let i = 0; i < particleCount; i++) {
            setTimeout(() => {
                const particle = document.createElement('div');
                particle.className = 'particle';
                particle.innerHTML = `<span class="particle-inner">${emojis[Math.floor(Math.random() * emojis.length)]}</span>`;
                particle.style.cssText = `
                    left: ${startX}px;
                    top: ${startY}px;
                    --tx: ${targetX - startX + (Math.random() - 0.5) * 100}px;
                    --ty: ${targetY - startY + (Math.random() - 0.5) * 50}px;
                `;
                document.body.appendChild(particle);
                setTimeout(() => particle.remove(), 3000);
            }, i * 50);
        }
    };

    const toggleTab = (id) => setActiveTab(current => current === id ? null : id);

    useEffect(() => {
        const handleOpenChat = () => setActiveTab('chat');
        window.addEventListener('openChat', handleOpenChat);
        return () => window.removeEventListener('openChat', handleOpenChat);
    }, []);

    const buttons = [
        { id: 'alarm', icon: <Bell size={24} />, color: 'text-yellow-500', activeBg: 'bg-yellow-500', label: '알림' },
        ...(isMe ? [{ id: 'settings', icon: <Settings size={24} />, color: 'text-gray-400', activeBg: 'bg-indigo-600', label: '설정' }] : []),
        { id: 'chat', icon: <Send size={24} />, color: 'text-blue-500', activeBg: 'bg-blue-500', label: '채팅' },
    ];

    /**
     * [퀘스트 보상 수령] - 상태 갱신 로직 강화
     */
    const handleClaimReward = async (questId, event) => {
        if (!isMe) return;
        if (claimingIds.has(questId)) return;

        if (event) {
            event.stopPropagation();
            event.persist();
        }

        const buttonEl = event?.currentTarget;
        setClaimingIds(prev => new Set(prev).add(questId));

        try {
            const res = await apiClient.post(`/quests/claim/${questId}`);

            if (res.data.success) {
                createExpParticles(buttonEl, res.data.exp_gained);
                notify(`보상 수령 완료! +${res.data.exp_gained} XP`, 'success');

                setQuests(prevQuests =>
                    prevQuests.map(q =>
                        q.id === questId ? { ...q, status: 'CLAIMED' } : q
                    )
                );

                window.dispatchEvent(new Event('avatarUpdated'));
            } else {
                if (res.data.message.includes("이미")) {
                    setQuests(prevQuests =>
                        prevQuests.map(q =>
                            q.id === questId ? { ...q, status: 'CLAIMED' } : q
                        )
                    );
                }
                notify(res.data.message, 'info');
            }
        } catch (err) {
            console.error("보상 수령 실패:", err);
            const msg = err.response?.data?.detail || '보상 수령에 실패했습니다.';
            notify(msg, 'error');
        } finally {
            setClaimingIds(prev => {
                const next = new Set(prev);
                next.delete(questId);
                return next;
            });
        }
    };

    const STATUS = {
        NOT_STARTED: 'NOT_STARTED',
        IN_PROGRESS: 'IN_PROGRESS',
        COMPLETED: 'COMPLETED',
        CLAIMED: 'CLAIMED'
    };

    const sortQuests = (questList) => {
        return questList.sort((a, b) => {
            const getScore = (status) => {
                if (status === STATUS.COMPLETED) return 1;
                if (status === STATUS.CLAIMED) return 3;
                return 2;
            };
            return getScore(a.status) - getScore(b.status);
        });
    };

    const dailyQuests = sortQuests(quests.filter(q => q.type === 'DAILY'));
    const weeklyQuests = sortQuests(quests.filter(q => q.type === 'WEEKLY'));

    const renderQuestItem = (q, isDaily) => {
        const isCompleted = q.status === STATUS.COMPLETED;
        const isClaimed = q.status === STATUS.CLAIMED;
        const isProcessing = claimingIds.has(q.id);

        const baseClass = isDaily
            ? 'group p-2.5 rounded-xl border transition-all duration-300 relative overflow-hidden'
            : 'p-2.5 rounded-xl border-2 border-dashed transition-all duration-300';

        let stateClass = 'bg-white border-gray-200';

        if (isClaimed) {
            stateClass = isDaily
                ? 'bg-gray-50 border-gray-100 opacity-60 scale-[0.98]'
                : 'bg-indigo-50 border-indigo-100 opacity-60 scale-[0.98]';
        } else if (isCompleted && isMe) {
            stateClass = isDaily
                ? 'bg-blue-50/50 border-blue-400 cursor-pointer shadow-[0_0_15px_rgba(59,130,246,0.2)] hover:scale-[1.02] active:scale-95'
                : 'bg-indigo-50 border-indigo-400 cursor-pointer shadow-[0_0_15px_rgba(79,70,229,0.2)] hover:scale-[1.02] active:scale-95';
        } else if (!isDaily) {
            stateClass = 'bg-indigo-50/30 border-indigo-200';
        }

        const themeColor = isDaily ? 'blue' : 'indigo';
        const textColor = isDaily ? 'text-gray-800' : 'text-indigo-900';
        const doneColor = isDaily ? 'text-gray-400' : 'text-indigo-800';

        const handleClick = (e) => {
            if (isCompleted && !isClaimed && !isProcessing) {
                handleClaimReward(q.id, e);
            }
        };

        return (
            <div
                key={q.id}
                onClick={handleClick}
                className={`${baseClass} ${stateClass} ${isProcessing ? 'opacity-50 cursor-wait' : ''}`}
            >
                {isCompleted && isMe && !isClaimed && (
                    <div className={`absolute inset-0 bg-gradient-to-r from-${themeColor}-400/5 to-transparent animate-shimmer pointer-events-none`}></div>
                )}

                <div className="flex items-start gap-2 relative z-10">
                    <div className="mt-1 flex-shrink-0">
                        {isClaimed ? (
                            <span className={`text-${themeColor}-500 text-sm font-black`}>✓</span>
                        ) : isCompleted ? (
                            <div className={`w-2.5 h-2.5 rounded-full bg-${themeColor}-500 ${isProcessing ? 'animate-pulse' : ''}`}></div>
                        ) : (
                            <div className={`w-2 h-2 rounded-full bg-${isDaily ? 'gray' : 'indigo'}-200 mt-1`}></div>
                        )}
                    </div>

                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                            <p className={`font-bold text-sm leading-tight break-words ${isClaimed ? `${doneColor} line-through` : textColor}`}>
                                {q.text || q.title || "제목 없음"}
                            </p>
                            {!isDaily && q.text && q.text.includes('5 days') && (
                                <div className="flex gap-1 ml-0.5">
                                    {[...Array(5)].map((_, i) => {
                                        const checkinCount = q.weekly_checkin_count || 0;
                                        const isFilled = i < checkinCount;
                                        return (
                                            <div key={i} className="relative">
                                                <div
                                                    className={`w-2 h-2 rounded-full transition-all duration-700 ${isFilled
                                                        ? `bg-indigo-500 scale-110 ${newlyFilledIdx === i ? 'shadow-[0_0_8px_rgba(99,102,241,1)]' : ''}`
                                                        : 'bg-indigo-100 scale-100'
                                                        }`}
                                                ></div>
                                                {isFilled && newlyFilledIdx === i && (
                                                    <div className="absolute inset-0 rounded-full animate-ping bg-indigo-400 opacity-60"></div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                        {isCompleted && isMe && !isClaimed && (
                            <p className={`text-[10px] font-black text-${themeColor}-500 mt-0.5 animate-bounce`}>
                                {isProcessing ? '보상 수령 중...' : '클릭하여 보상 받기! ✨'}
                            </p>
                        )}
                    </div>

                    <div className="flex flex-col items-end flex-shrink-0">
                        <span className={`text-[10px] font-black px-1.5 py-0.5 rounded whitespace-nowrap transition-colors 
                            ${isClaimed ? 'bg-gray-100 text-gray-400' : 'bg-yellow-50 text-yellow-600'}`}>
                            +{q.exp || 10} XP
                        </span>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="h-full flex flex-col space-y-3 pr-1 relative">
            <Panel className="flex-shrink-0">
                <div className="grid grid-cols-2 gap-2 p-1">
                    {/* 기술 스택 */}
                    <div className="bg-indigo-100/50 rounded-2xl p-3 flex flex-col justify-between border-2 border-indigo-200 h-28 relative overflow-hidden group">
                        <div className="flex items-center gap-2 mb-1">
                            <Layers size={16} className="text-indigo-500" />
                            <span className="text-[14px] font-black text-indigo-800 uppercase tracking-widest">기술 스택</span>
                        </div>
                        <div className="flex flex-wrap gap-1 relative z-10">
                            {(analytics.techStack || ['React', 'Spring']).map((stack, i) => {
                                const stackName = typeof stack === 'object' && stack !== null ? stack.name : stack;
                                return (
                                    <span key={i} className="px-1.5 py-0.5 bg-white border border-indigo-200 text-indigo-700 rounded-md text-[10px] font-black shadow-sm">
                                        {stackName}
                                    </span>
                                );
                            })}
                        </div>
                        <div className="absolute -right-3 -bottom-3 text-indigo-200/40 group-hover:scale-110 transition-transform">
                            <Layers size={60} />
                        </div>
                    </div>

                    {/* 게시글 수 */}
                    <div className="bg-emerald-100/50 rounded-2xl p-3 flex flex-col justify-between border-2 border-emerald-200 h-28 relative overflow-hidden group">
                        <div className="flex items-center gap-2 mb-1">
                            <PenTool size={16} className="text-emerald-500" />
                            <span className="text-[14px] font-black text-emerald-800 uppercase tracking-widest">게시글 수</span>
                        </div>
                        <div className="flex items-end justify-between mt-auto relative z-10">
                            <div className="flex flex-col">
                                <span className="text-[10px] text-gray-400">Posts</span>
                                <span className="text-3xl font-black text-emerald-700 pl-2">{analytics.totalPosts}</span>
                            </div>
                            <div className="flex flex-col items-end">
                                <span className="text-[10px] text-gray-400">Stars</span>
                                <span className="text-sm font-bold text-yellow-500">★ {analytics.totalStars}</span>
                            </div>
                        </div>
                        <div className="absolute -right-3 -bottom-3 text-emerald-200/40 group-hover:rotate-12 transition-transform">
                            <PenTool size={60} />
                        </div>
                    </div>

                    {/* 방문자 수 */}
                    <div className={`${isMe ? 'col-span-1' : 'col-span-2'} bg-sky-100/50 rounded-2xl p-3 flex flex-col justify-between border-2 border-sky-200 h-24 relative overflow-hidden group`}>
                        <div className="flex items-center gap-2 mb-1">
                            <BarChart2 size={16} className="text-sky-500" />
                            <span className="text-[14px] font-black text-sky-800 uppercase tracking-widest">방문자 수</span>
                        </div>
                        <div className="flex items-center justify-between relative z-10">
                            <span className="text-2xl font-black text-sky-700 tracking-tighter pl-2">{analytics.weeklyVisitors}</span>
                        </div>
                        <div className="absolute -right-1 -bottom-1 text-sky-200/40 group-hover:translate-x-1 transition-transform">
                            <TrendingUp size={50} />
                        </div>
                    </div>

                    {/* 방명록 버튼 */}
                    {isMe && (
                        <button
                            onClick={openGuestbook}
                            className="bg-violet-100/80 hover:bg-violet-200/80 rounded-2xl p-3 flex flex-col justify-center items-center text-violet-700 transition-all shadow-sm active:scale-95 h-24 group relative border-2 border-violet-300 overflow-hidden"
                        >
                            <div className="absolute top-2 left-2 p-1 bg-violet-200/50 rounded-lg group-hover:bg-violet-300/50 transition-colors">
                                <ArrowUpRight size={12} className="text-violet-600" />
                            </div>
                            <BookOpen size={24} className="mb-1 group-hover:scale-110 transition-transform text-violet-600" />
                            <span className="text-[14px] font-black uppercase tracking-widest">방명록</span>
                        </button>
                    )}
                </div>
            </Panel>

            <Panel className="flex-1 min-h-0 flex flex-col overflow-hidden">
                <div className="flex-1 flex flex-col min-h-0 mb-6">
                    <div className="flex items-center justify-between mb-3 px-1">
                        <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
                            <span className="font-black text-gray-800 uppercase tracking-wider text-[11px]">일일 퀘스트</span>
                        </div>
                        <span className="text-[10px] font-bold text-blue-600 bg-blue-100/50 px-2 py-0.5 rounded-full">
                            {dailyQuests.filter(q => q.status === STATUS.CLAIMED).length} / {dailyQuests.length}
                        </span>
                    </div>

                    <div className="flex-1 overflow-y-auto space-y-3 custom-scrollbar px-1">
                        {dailyQuests.length > 0 ? (
                            dailyQuests.map(q => renderQuestItem(q, true))
                        ) : (
                            <div className="h-full flex items-center justify-center text-gray-300 text-xs">등록된 퀘스트가 없습니다</div>
                        )}
                    </div>
                </div>

                <div className="h-fit flex flex-col min-h-0 pt-4 border-t border-black/5 px-1">
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                            <span className="font-black text-indigo-700 uppercase tracking-wider text-[11px]">주간 도전과제</span>
                        </div>
                        <span className="text-[10px] font-bold text-indigo-600 bg-indigo-100/50 px-2 py-0.5 rounded-full">
                            {weeklyQuests.filter(q => q.status === STATUS.CLAIMED).length} / {weeklyQuests.length}
                        </span>
                    </div>
                    <div className="space-y-3">
                        {weeklyQuests.map(q => renderQuestItem(q, false))}
                    </div>
                </div>
            </Panel>

            <div
                ref={sidebarRef}
                className={`fixed top-0 right-0 h-full flex z-[1000] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${activeTab ? 'translate-x-0' : 'translate-x-[384px]'}`}
            >
                <div className="w-14 flex flex-col py-10 space-y-5 items-end flex-shrink-0">
                    {buttons.map((btn) => (
                        <button
                            key={btn.id}
                            onClick={() => toggleTab(btn.id)}
                            className={`w-14 h-14 border-2 border-r-0 rounded-l-xl flex items-center justify-center shadow-[-4px_0_15px_rgba(0,0,0,0.1)] transition-all relative group
                                ${activeTab === btn.id ? `${btn.activeBg} text-white border-transparent z-20` : `bg-white ${btn.color} border-gray-200 hover:bg-gray-50 z-10`}
                            `}
                        >
                            <div className={`${activeTab === btn.id ? '' : 'translate-x-[-1px]'} relative`}>
                                {btn.icon}
                                {btn.id === 'chat' && totalUnread > 0 && (
                                    <div className="absolute -top-3 -right-3 w-5 h-5 bg-red-500 text-white text-[9px] font-black rounded-full flex items-center justify-center border-2 border-white animate-bounce shadow-lg">
                                        {totalUnread > 9 ? '9+' : totalUnread}
                                    </div>
                                )}
                            </div>
                            {!activeTab && (
                                <div className="absolute right-full mr-3 px-2 py-1 bg-gray-900 text-white text-[10px] font-black rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                                    {btn.label}
                                </div>
                            )}
                        </button>
                    ))}
                </div>

                <div className="w-96 h-full bg-white border-l-4 border-gray-300 shadow-2xl flex flex-col overflow-hidden">
                    {activeTab === 'alarm' && (
                        <div className="flex flex-col h-full animate-fade-in font-sans">
                            <div className="px-6 py-5 border-b-2 border-gray-100 flex justify-between items-center bg-gray-50 flex-shrink-0">
                                <h3 className="text-xl font-black text-gray-800 flex items-center gap-3"><Bell className="text-yellow-500" /> 알림 센터</h3>
                                <button onClick={() => setActiveTab(null)} className="p-2 hover:bg-white rounded-xl transition-all"><X size={24} /></button>
                            </div>
                            <div className="flex-1 p-6 flex flex-col items-center justify-center text-center opacity-30">
                                <div className="text-5xl mb-4">🔔</div>
                                <p className="text-xs font-black uppercase tracking-widest leading-loose">새로운 알림이<br />없습니다</p>
                            </div>
                        </div>
                    )}

                    {activeTab === 'settings' && isMe && (
                        <div className="flex flex-col h-full animate-fade-in font-sans">
                            <div className="px-6 py-5 border-b-2 border-gray-100 flex justify-between items-center bg-gray-50 flex-shrink-0">
                                <h3 className="text-xl font-black text-gray-800 flex items-center gap-3"><Globe className="text-indigo-600" /> 마이 페이지</h3>
                                <button onClick={() => setActiveTab(null)} className="p-2 hover:bg-white rounded-xl transition-all"><X size={24} /></button>
                            </div>
                            <div className="flex-1 p-8 space-y-8 overflow-y-auto custom-scrollbar">
                                <div className="space-y-3">
                                    <label className="text-xs font-black text-gray-400 uppercase tracking-widest block">대표 블로그 URL 설정</label>
                                    <div className="flex gap-2">
                                        <input type="text" value={blogUrl} onChange={(e) => setBlogUrl(e.target.value)} placeholder="https://yourname.github.io" className="flex-1 px-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-xl font-black outline-none focus:border-blue-500 transition-colors text-sm" />
                                        <button onClick={handleSaveBlogUrl} className="px-5 bg-blue-500 text-white rounded-xl font-black hover:bg-blue-600 transition-all text-sm">저장</button>
                                    </div>
                                </div>
                                <div className="pt-8 border-t-2 border-gray-100 space-y-3">
                                    <button onClick={handleLogout} className="w-full p-4 bg-gray-50 hover:bg-gray-100 rounded-2xl flex items-center justify-between transition-colors group">
                                        <div className="flex items-center gap-3"><LogOut size={20} className="text-gray-400 group-hover:text-gray-600" /><span className="font-bold">로그아웃</span></div>
                                        <ArrowRight size={18} className="text-gray-300" />
                                    </button>
                                    <button onClick={handleDeleteAccount} className="w-full p-4 bg-red-50/50 hover:bg-red-50 rounded-2xl flex items-center justify-between transition-colors group">
                                        <div className="flex items-center gap-3"><UserX size={20} className="text-red-300" /><span className="font-bold text-red-600">회원 탈퇴</span></div>
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                    {activeTab === 'chat' && <ChatSidebar isOpen={true} onClose={() => setActiveTab(null)} />}
                </div>
            </div>
        </div>
    );
};

export default RightSidePanel;