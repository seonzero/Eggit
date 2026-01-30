import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Bell, Settings, Send as SendIcon, LogOut, UserX, BarChart2, Globe, ArrowRight, X, Layers, BookOpen, GitCommit } from 'lucide-react';


import { Bell, Settings, Flame, Target, Trophy, BookOpen, Calendar, Layers, TrendingUp, Award, X, LogOut, ArrowRight, UserX, Send, PenTool, BarChart2, Globe } from 'lucide-react';

import { Panel } from './CommonUI';
import ChatSidebar from './ChatSidebar';
import BlogCalendar from './BlogCalendar';
import useAuthStore from '../store/useAuthStore';
import useMessageStore from '../store/useMessageStore';
import apiClient from '../utils/apiClient';

const RightSidePanel = ({ isMe = true, targetUserId = null }) => {
    const navigate = useNavigate();
    
    // [State] 데이터 상태 관리
    const [quests, setQuests] = useState([]);
    const [analytics, setAnalytics] = useState({ 
        totalCommits: 0, totalPrs: 0, totalStars: 0,
        todayVisitors: 0, totalVisitors: 0,
        techStack: [] 
    }); 
    
    const [activeTab, setActiveTab] = useState(null); 
    const [toast, setToast] = useState({ show: false, message: '', icon: '' });
    const [blogUrl, setBlogUrl] = useState('');
    const { unreadCounts } = useMessageStore();
    const sidebarRef = useRef(null);

    // [API] 데이터 로드
    const loadData = async () => {
        const token = localStorage.getItem('access_token');
        if (!token) return;

        const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

        try {
            // 1. 퀘스트 목록 조회
            // 백엔드 응답 형식: List[QuestDto] -> [{id, text, exp, done, type}, ...]
            const questsRes = await axios.get(`${apiBase}/quests/`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            
            if (Array.isArray(questsRes.data)) {
                setQuests(questsRes.data);
            }

            // 2. 대시보드 통계 조회
            const dashboardRes = await axios.get(`${apiBase}/dashboard/summary`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = dashboardRes.data;
            
            setAnalytics({
                totalCommits: data.github_stats?.total_commits || 0,
                totalPrs: data.github_stats?.total_prs || 0,
                totalStars: data.github_stats?.total_stars || 0,
                todayVisitors: data.today_visitors || 0,
                totalVisitors: data.total_visitors || 0,
                techStack: data.tech_stack || [] 
            });

        } catch (err) {
            console.error("데이터 로드 실패:", err);
        }

            const analyticsRes = await apiClient.get(analyticsUrl);
            setAnalytics(prev => ({
                ...prev,
                totalPosts: analyticsRes.data.weekly_posts,
                totalCommits: analyticsRes.data.weekly_commits,
                weeklyVisitors: analyticsRes.data.weekly_visitors
            }));

            const savedBlog = localStorage.getItem('representative_blog_url');
            if (savedBlog) setBlogUrl(savedBlog);
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        loadData();
    }, [isMe, targetUserId]);

    // Click outside to close sidebar
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (sidebarRef.current && !sidebarRef.current.contains(event.target)) {
                setActiveTab(null);
            }
        };

        if (activeTab) {
            document.addEventListener('mousedown', handleClickOutside);
            return () => document.removeEventListener('mousedown', handleClickOutside);
        }
    }, [activeTab]);

    const showToast = (message, icon) => {
        setToast({ show: true, message, icon });
        setTimeout(() => setToast({ show: false, message: '', icon: '' }), 3000);
    };

    const handleLogout = async () => {
        try {
            // 백엔드에 로그아웃 요청 (쿠키 만료)
            await axios.post(`${import.meta.env.VITE_API_URL}/auth/logout`, {}, {
                withCredentials: true
            });
        } catch (err) {
            console.error('Logout API failed:', err);
        } finally {
            // 로컬 상태 정리
            useAuthStore.getState().logout();
            navigate('/login');
        }
    };

    const handleDeleteAccount = async () => {
        if (!confirm('정말로 탈퇴하시겠습니까? 모든 데이터가 삭제되며 복구할 수 없습니다.')) return;

        const token = localStorage.getItem('access_token');
        try {
            // apiClient 사용 (토큰 자동 주입 및 401 처리)
            await apiClient.delete('/users/me');
            showToast('회원 탈퇴가 완료되었습니다.', '👋');
            setTimeout(() => {
                useAuthStore.getState().logout();
                navigate('/login');
            }, 1500);
        } catch (err) {
            console.error('Account deletion failed:', err);
            showToast('탈퇴 처리 중 오류가 발생했습니다.', '❌');
        }
    };

    const handleSaveBlogUrl = () => {
        localStorage.setItem('representative_blog_url', blogUrl);
        showToast('대표 블로그가 설정되었습니다!', '✅');
    };

    /**
     * [파티클 생성 함수]
     * 퀘스트 완료 버튼에서 EXP 바로 날아가는 파티클 효과
     */
    const createExpParticles = (buttonElement, expGained) => {
        let startX, startY;

        if (buttonElement) {
            const buttonRect = buttonElement.getBoundingClientRect();
            startX = buttonRect.left + buttonRect.width / 2;
            startY = buttonRect.top + buttonRect.height / 2;
        } else {
            // 버튼 요소를 찾을 수 없을 때의 퐁퐁 시작 지점 (화면 우측 중앙)
            startX = window.innerWidth * 0.8;
            startY = window.innerHeight * 0.5;
            console.log('✨ 파티클: 버튼 요소가 없어 기본 위치(우측)에서 시작합니다.');
        }

        // EXP 바의 실제 위치를 찾기
        const expBar = document.getElementById('exp-bar-container');
        let targetX = 180;
        let targetY = 150;

        if (expBar) {
            const expBarRect = expBar.getBoundingClientRect();
            targetX = expBarRect.left + expBarRect.width / 2;
            targetY = expBarRect.top + expBarRect.height / 2;
            console.log('✅ EXP 바 위치 감지 성공:', { targetX, targetY });
        } else {
            console.warn('⚠️ EXP 바를 찾을 수 없습니다. 기본 좌표(상단 좌측)를 사용합니다.');
            targetX = 150;
            targetY = 150;
        }

        const particleCount = Math.max(3, Math.min(Math.floor(expGained / 2), 15));
        console.log(`✨ 파티클 ${particleCount}개 생성 (EXP: ${expGained})`);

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

                // 애니메이션 완료(2.2s) 후 제거
                setTimeout(() => particle.remove(), 3000);
            }, i * 50); // 순차적으로 생성
        }
    };

    /**
     * [퀘스트 수동 보상 수령]
     * '달성(COMPLETED)' 상태인 퀘스트를 클릭했을 때 호출됩니다.
     * 백엔드 API를 호출하여 경험치를 지급받고, 로컬 상태를 갱신합니다.
     */
    const handleClaimReward = async (questId, event) => {
        if (!isMe) return;

        // Capture currentTarget before await (event pooling)
        if (event) {
            event.persist();
        }
        const buttonEl = event?.currentTarget;

        try {
            const res = await apiClient.post(`/quests/claim/${questId}`);
            if (res.data.success) {
                // 파티클 효과 생성
                if (buttonEl) {
                    createExpParticles(buttonEl, res.data.exp_gained);
                } else {
                    console.warn("⚠️ 보상 수령 버튼 요소를 찾을 수 없어 기본 위치에서 파티클을 시작합니다.");
                    // Fallback: createExpParticles handles null element by using default target if we modify it
                    // Actually, let's just trigger it with a fake element or modified function
                    createExpParticles(null, res.data.exp_gained);
                }

                showToast(`보상 수령 완료! +${res.data.exp_gained} XP`, '✨');

                // 1. 퀘스트 목록 로컬 상태 즉시 갱신
                setQuests(prev => prev.map(q =>
                    q.id === questId ? { ...q, status: 'CLAIMED' } : q
                ));

                // 2. 다른 컴포넌트(LeftSidePanel 등)에 아바타 정보가 갱신되었음을 알림
                window.dispatchEvent(new Event('avatarUpdated'));
            }
        } catch (err) {
            console.error("보상 수령 실패:", err);
            showToast('보상 수령에 실패했습니다.', '❌');
        }
    };

    // 퀘스트 상태값 상수화 (가독성 향상)
    const STATUS = {
        NOT_STARTED: 'NOT_STARTED',
        IN_PROGRESS: 'IN_PROGRESS',
        COMPLETED: 'COMPLETED', // 조건 달성 (보상 수령 대기)
        CLAIMED: 'CLAIMED'      // 보상 수령 완료 (체크 표시)
    };

    const dailyQuests = quests
        .filter(q => q.type !== 'WEEKLY')
        .sort((a, b) => {
            // 완료된 퀘스트(COMPLETED)를 최상단으로
            if (a.status === STATUS.COMPLETED && b.status !== STATUS.COMPLETED) return -1;
            if (a.status !== STATUS.COMPLETED && b.status === STATUS.COMPLETED) return 1;
            // 수령 완료(CLAIMED)는 최하단으로
            if (a.status === STATUS.CLAIMED && b.status !== STATUS.CLAIMED) return 1;
            if (a.status !== STATUS.CLAIMED && b.status === STATUS.CLAIMED) return -1;
            return 0;
        });

    const weeklyQuests = quests
        .filter(q => q.type === 'WEEKLY')
        .sort((a, b) => {
            // 완료된 퀘스트(COMPLETED)를 최상단으로
            if (a.status === STATUS.COMPLETED && b.status !== STATUS.COMPLETED) return -1;
            if (a.status !== STATUS.COMPLETED && b.status === STATUS.COMPLETED) return 1;
            // 수령 완료(CLAIMED)는 최하단으로
            if (a.status === STATUS.CLAIMED && b.status !== STATUS.CLAIMED) return 1;
            if (a.status !== STATUS.CLAIMED && b.status === STATUS.CLAIMED) return -1;
            return 0;
        });

    // 탭 버튼 설정
    const buttons = [
        { id: 'alarm', icon: <Bell size={24} />, color: 'text-yellow-500', activeBg: 'bg-yellow-500', label: '알림' },
        ...(isMe ? [{ id: 'settings', icon: <Settings size={24} />, color: 'text-gray-400', activeBg: 'bg-indigo-600', label: '설정' }] : []),
        { id: 'chat', icon: <Send size={24} />, color: 'text-blue-500', activeBg: 'bg-blue-500', label: '채팅' },
    ];

    const toggleTab = (id) => setActiveTab(current => current === id ? null : id);

    useEffect(() => {
        const handleOpenChat = (event) => {
            setActiveTab('chat');
        };
        window.addEventListener('openChat', handleOpenChat);
        return () => window.removeEventListener('openChat', handleOpenChat);
    }, []);

    return (
        <div className="h-full flex flex-col space-y-3 pr-1 relative">
            
            {/* 1. Dashboard Section */}
            <Panel className="flex-shrink-0">
                <div className="grid grid-cols-2 gap-1.5">

                    {/* 기술 스택 */}
                    <div className="bg-black/5 rounded-xl p-3 flex flex-col justify-between border border-black/5 h-24">
                        <div className="flex items-center gap-1.5 mb-1">
                            <Layers size={14} className="text-indigo-600" />
                            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-tight">기술 스택</span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                            {(analytics.techStack || ['React', 'Spring']).map((stack, i) => (
                                <span key={i} className="px-1.5 py-0.5 bg-white/80 border border-gray-200 rounded text-[10px] font-bold text-gray-700 shadow-sm">
                                    {stack}
                                </span>
                            ))}
                        </div>
                    </div>

                    {/* 이번주 포스팅 */}
                    <div className="bg-blue-600/10 rounded-xl p-3 flex flex-col justify-between border border-blue-600/10 h-24">
                        <div className="flex items-center gap-1.5 mb-1">
                            <PenTool size={14} className="text-blue-600" />
                            <span className="text-[10px] font-bold text-blue-600 uppercase tracking-tight">이번주 포스팅</span>
                        </div>
                        <div className="flex items-end justify-between mt-auto">
                            <div className="flex flex-col">
                                <span className="text-[10px] text-gray-400">Commits</span>
                                <span className="text-2xl font-black text-blue-600">{analytics.totalCommits}</span>
                            </div>
                            <div className="flex flex-col items-end">
                                <span className="text-[10px] text-gray-400">Stars</span>
                                <span className="text-sm font-bold text-yellow-500">★ {analytics.totalStars}</span>
                            </div>
                        </div>
                    </div>

                    {/* 방문자 수 */}
                    <div className={`${isMe ? 'col-span-1' : 'col-span-2'} bg-black/5 rounded-xl p-3 flex flex-col justify-between border border-black/5 h-20`}>
                        <span className="text-[10px] font-bold text-gray-500 uppercase tracking-tight">총 방문자</span>
                        <div className="flex items-center justify-between">
                            <span className="text-2xl font-black text-gray-800">{analytics.weeklyVisitors}</span>
                            <BarChart2 size={18} className="text-gray-400" />
                        </div>
                    </div>

                    {/* 방명록 버튼 - Only show if isMe */}
                    {isMe && (
                        <button
                            onClick={() => navigate('/guestbook')}
                            className="bg-indigo-600 hover:bg-indigo-700 rounded-xl p-3 flex flex-col justify-center items-center text-white transition-all shadow-md active:scale-95 h-20 group"
                        >
                            <BookOpen size={20} className="mb-1 group-hover:scale-110 transition-transform" />
                            <span className="text-xs font-bold">방명록</span>
                        </button>
                    )}
                </div>
            </Panel>

            {/* 2. Quest Board (Larger & Visualized) */}
            <Panel className="flex-1 min-h-0 flex flex-col overflow-hidden">

                {/* Daily Quests */}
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
                        {dailyQuests.length > 0 ? dailyQuests.map((q) => {
                            const isCompleted = q.status === STATUS.COMPLETED;
                            const isClaimed = q.status === STATUS.CLAIMED;

                            return (
                                <div
                                    key={q.id}
                                    onClick={(e) => isCompleted && handleClaimReward(q.id, e)}
                                    className={`
                                            group p-2.5 rounded-xl border transition-all duration-300 relative overflow-hidden
                                            ${isClaimed
                                            ? 'bg-gray-50 border-gray-100 opacity-60 scale-[0.98]'
                                            : isCompleted && isMe
                                                ? 'bg-blue-50/50 border-blue-400 cursor-pointer shadow-[0_0_15px_rgba(59,130,246,0.2)] hover:scale-[1.02] active:scale-95'
                                                : 'bg-white border-gray-200'
                                        }
                                        `}
                                >
                                    {/* 보상 수령 가능 시 반짝이는 배경 효과 */}
                                    {isCompleted && isMe && (
                                        <div className="absolute inset-0 bg-gradient-to-r from-blue-400/5 to-transparent animate-shimmer pointer-events-none"></div>
                                    )}

                                    <div className="flex items-start gap-2 relative z-10">
                                        <div className="mt-1 flex-shrink-0">
                                            {isClaimed ? (
                                                <span className="text-blue-500 text-sm font-black">✓</span>
                                            ) : isCompleted ? (
                                                <div className="w-2.5 h-2.5 rounded-full bg-blue-500"></div>
                                            ) : (
                                                <div className="w-2 h-2 rounded-full bg-gray-200 mt-1"></div>
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className={`font-bold text-sm leading-tight break-words ${isClaimed ? 'text-gray-400 line-through' : 'text-gray-800'}`}>
                                                {q.text || "제목 없음"}
                                            </p>
                                            {isCompleted && isMe && (
                                                <p className="text-[10px] font-black text-blue-500 mt-0.5 animate-bounce">클릭하여 보상 받기! ✨</p>
                                            )}
                                        </div>
                                        <div className="flex flex-col items-end flex-shrink-0">
                                            <span className={`text-[10px] font-black px-1.5 py-0.5 rounded whitespace-nowrap transition-colors ${isClaimed ? 'bg-gray-100 text-gray-400' : 'bg-yellow-50 text-yellow-600'
                                                }`}>
                                                +{q.exp || 10} XP
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            );
                        }) : (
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
                        {weeklyQuests.map((q) => {
                            const isCompleted = q.status === STATUS.COMPLETED;
                            const isClaimed = q.status === STATUS.CLAIMED;

                            return (
                                <div
                                    key={q.id}
                                    onClick={(e) => isCompleted && handleClaimReward(q.id, e)}
                                    className={`
                                         p-2.5 rounded-xl border-2 border-dashed transition-all duration-300
                                         ${isClaimed
                                            ? 'bg-indigo-50 border-indigo-100 opacity-60 scale-[0.98]'
                                            : isCompleted && isMe
                                                ? 'bg-indigo-50 border-indigo-400 cursor-pointer shadow-[0_0_15px_rgba(79,70,229,0.2)] hover:scale-[1.02] active:scale-95'
                                                : 'bg-indigo-50/30 border-indigo-200'
                                        }
                                     `}
                                >
                                    <div className="flex items-start gap-2">
                                        <div className="mt-1 flex-shrink-0">
                                            {isClaimed ? (
                                                <span className="text-indigo-600 text-sm font-black">✓</span>
                                            ) : isCompleted ? (
                                                <div className="w-2.5 h-2.5 rounded-full bg-indigo-500"></div>
                                            ) : (
                                                <div className="w-2 h-2 rounded-full bg-indigo-200 mt-1"></div>
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className={`font-bold text-sm break-words ${isClaimed ? 'text-indigo-800 line-through' : 'text-indigo-900'}`}>
                                                {q.title || q.text}
                                            </p>
                                            {isCompleted && isMe && (
                                                <p className="text-[10px] font-black text-indigo-600 mt-0.5 animate-bounce">클릭하여 보상 수령 ✨</p>
                                            )}
                                        </div>
                                        <div className="flex flex-col items-end flex-shrink-0">
                                            <span className={`text-[10px] font-black px-1.5 py-0.5 rounded whitespace-nowrap transition-colors ${isClaimed ? 'bg-indigo-100 text-indigo-400' : 'bg-indigo-100/50 text-indigo-500'
                                                }`}>
                                                +{q.exp || 50} XP
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </Panel >

            {/* Sidebars and Index Bar Container */}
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

            {toast.show && (
                <div className="fixed top-6 right-6 z-[9999] animate-slide-down">
                    <div className="bg-yellow-50 border-yellow-500 border-l-4 rounded-xl shadow-2xl p-4 pr-12 max-w-md min-w-[300px] relative">
                        <div className="flex items-start gap-4">
                            <div className="bg-yellow-100 p-2 rounded-lg flex-shrink-0">
                                <span className="text-2xl">{toast.icon}</span>
                            </div>
                            <div className="flex-1 pt-1">
                                <p className="text-sm font-bold text-gray-800 leading-relaxed">
                                    {toast.message}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default RightSidePanel;W