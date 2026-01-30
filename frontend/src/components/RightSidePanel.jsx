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

    // [Logic] 퀘스트 필터링 (백엔드 QuestDto의 'type' 필드 사용)
    const dailyQuests = quests.filter(q => q.type === 'DAILY');
    const weeklyQuests = quests.filter(q => q.type === 'WEEKLY');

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
            <Panel className="flex-shrink-0 bg-white p-3 border-gray-200 rounded-2xl shadow-sm">
                <div className="grid grid-cols-2 gap-2.5">
                    
                    {/* 기술 스택 */}
                    <div className="bg-gray-50 rounded-xl p-3 flex flex-col justify-between border border-gray-100 h-24 overflow-hidden relative">
                        <div className="flex items-center gap-1.5 mb-1 z-10">
                            <Layers size={14} className="text-indigo-500" />
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-tight">주요 기술 스택</span>
                        </div>
                        <div className="flex flex-wrap gap-1 z-10 content-start">
                            {analytics.techStack && analytics.techStack.length > 0 ? (
                                analytics.techStack.slice(0, 3).map((stack, i) => (
                                    <span key={i} className="px-1.5 py-0.5 bg-white border border-gray-200 rounded text-[10px] font-bold text-gray-600 shadow-sm flex items-center gap-1">
                                        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: stack.color || '#ccc' }}></span>
                                        {stack.name}
                                    </span>
                                ))
                            ) : (
                                <span className="text-[10px] text-gray-400">분석 중...</span>
                            )}
                        </div>
                    </div>

                    {/* GitHub 활동 */}
                    <div className="bg-blue-50/50 rounded-xl p-3 flex flex-col justify-between border border-blue-100 h-24">
                        <div className="flex items-center gap-1.5 mb-1">
                            <GitCommit size={14} className="text-blue-500" />
                            <span className="text-[10px] font-bold text-blue-400 uppercase tracking-tight">GitHub 활동</span>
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

                    {/* 방문자 수 - Takes full width if not isMe, otherwise grid */}
                    <div className={`${isMe ? 'col-span-1' : 'col-span-2'} bg-gray-50 rounded-xl p-3 flex flex-col justify-between border border-gray-100 h-20`}>
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-tight">총 방문자</span>
                        <div className="flex items-center justify-between">
                            <span className="text-2xl font-black text-gray-800">{analytics.todayVisitors}</span>
                            <div className="flex flex-col items-end">
                                <span className="text-[9px] text-gray-400">Total {analytics.totalVisitors}</span>
                                <BarChart2 size={18} className="text-gray-300" />
                            </div>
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
            <Panel className="flex-1 min-h-0 flex flex-col shadow-sm p-2 overflow-hidden bg-white border-gray-200 rounded-2xl">

                {/* Daily Quests */}
                <div className="flex-1 flex flex-col min-h-0 mb-2">
                    <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                            <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></div>
                            <span className="text-xs font-black text-gray-800 uppercase tracking-wider">일일 퀘스트</span>
                        </div>
                        <span className="text-[10px] font-bold text-blue-500 bg-blue-50 px-2 py-0.5 rounded-full">
                            {/* q.done 사용 (백엔드: bool) */}
                            {dailyQuests.filter(q => q.done).length} / {dailyQuests.length}
                        </span>
                    </div>

                    <div className="flex-1 overflow-y-auto space-y-1.5 custom-scrollbar">
                        {dailyQuests.length > 0 ? dailyQuests.map((q) => (
                            <div key={q.id} className={`p-2 rounded-lg border transition-all duration-200 ${q.done ? 'bg-gray-50 border-gray-100 opacity-60' : 'bg-white border-gray-200'}`}>
                                <div className="flex items-start gap-2">
                                    {q.done && (
                                        <div className="mt-0.5 flex-shrink-0">
                                            <span className="text-blue-500 text-sm font-bold">✓</span>
                                        </div>
                                    )}
                                    <div className="flex-1 min-w-0">
                                        <p className={`font-bold text-sm break-words ${q.done ? 'text-gray-400 line-through' : 'text-gray-800'}`}>
                                            {q.title || q.text || "제목 없음"}
                                        </p>
                                    </div>
                                    <div className="flex flex-col items-end flex-shrink-0">
                                        <span className="text-[10px] font-black text-yellow-500 bg-yellow-50 px-1.5 py-0.5 rounded whitespace-nowrap">
                                            +{q.exp || 10} XP
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )) : (
                            <div className="h-full flex items-center justify-center text-gray-300 text-xs">등록된 퀘스트가 없습니다</div>
                        )}
                    </div>
                </div>

                {/* Weekly Quests */}
                <div className="h-1/3 flex flex-col min-h-0 pt-2 border-t border-gray-100">
                    <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-indigo-600 uppercase tracking-wider">주간 도전과제</span>
                        </div>
                        <span className="text-[10px] font-bold text-indigo-500 bg-indigo-50 px-2 py-0.5 rounded-full">
                            {/* q.done 사용 */}
                            {weeklyQuests.filter(q => q.done).length} / {weeklyQuests.length}
                        </span>
                    </div>
                    <div className="space-y-1.5">
                        {weeklyQuests.map((q) => (
                            <div key={q.id} className={`p-2 rounded-lg border-2 border-dashed transition-all ${q.done ? 'bg-indigo-50 border-indigo-100 opacity-60' : 'bg-indigo-50/30 border-indigo-200'}`}>
                                <div className="flex items-start gap-2">
                                    {q.done && (
                                        <div className="flex-shrink-0">
                                            <span className="text-indigo-600 text-sm font-bold">✓</span>
                                        </div>
                                    )}
                                    <div className="flex-1 min-w-0">
                                        <p className={`font-bold text-sm break-words ${q.done ? 'text-indigo-800 line-through' : 'text-indigo-900'}`}>
                                            {q.title || q.text}
                                        </p>
                                    </div>
                                    <div className="flex flex-col items-end flex-shrink-0">
                                        <span className="text-[10px] font-black text-indigo-500 bg-indigo-50 px-1.5 py-0.5 rounded whitespace-nowrap">
                                            +{q.exp || 50} XP
                                        </span>
                                    </div>
                                </div>
                            </div>
                        ))}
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
                <div className="fixed bottom-10 right-20 bg-white border-4 border-gray-900 px-6 py-4 rounded-3xl shadow-2xl flex items-center gap-4 animate-slide-up z-[200]">
                    <span className="text-2xl">{toast.icon}</span>
                    <span className="text-sm font-black text-gray-900 tracking-tight">{toast.message}</span>
                </div>
            )}
        </div>
    );
};

export default RightSidePanel;