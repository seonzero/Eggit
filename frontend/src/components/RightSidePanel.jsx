import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Bell, Settings, Send as SendIcon, LogOut, UserX, BarChart2, Globe, ArrowRight, X, Layers, BookOpen, GitCommit } from 'lucide-react';
import { Panel } from './CommonUI';
import ChatSidebar from './ChatSidebar';

const RightSidePanel = () => {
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

        const savedBlog = localStorage.getItem('representative_blog_url');
        if (savedBlog) setBlogUrl(savedBlog);
    };

    useEffect(() => {
        loadData();
    }, []);

    const showToast = (message, icon) => {
        setToast({ show: true, message, icon });
        setTimeout(() => setToast({ show: false, message: '', icon: '' }), 3000);
    };

    const handleLogout = () => {
        localStorage.removeItem('access_token');
        navigate('/login');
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
        { id: 'settings', icon: <Settings size={24} />, color: 'text-gray-400', activeBg: 'bg-indigo-600', label: '설정' },
        { id: 'chat', icon: <SendIcon size={24} />, color: 'text-blue-500', activeBg: 'bg-blue-500', label: '채팅' },
    ];

    const toggleTab = (id) => setActiveTab(current => current === id ? null : id);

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

                    {/* 방문자 수 */}
                    <div className="bg-gray-50 rounded-xl p-3 flex flex-col justify-between border border-gray-100 h-20">
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-tight">오늘 방문자</span>
                        <div className="flex items-center justify-between">
                            <span className="text-2xl font-black text-gray-800">{analytics.todayVisitors}</span>
                            <div className="flex flex-col items-end">
                                <span className="text-[9px] text-gray-400">Total {analytics.totalVisitors}</span>
                                <BarChart2 size={18} className="text-gray-300" />
                            </div>
                        </div>
                    </div>

                    {/* 방명록 */}
                    <button onClick={() => navigate('/guestbook')} className="bg-indigo-600 hover:bg-indigo-700 rounded-xl p-3 flex flex-col justify-center items-center text-white transition-all shadow-md active:scale-95 h-20 group">
                        <BookOpen size={20} className="mb-1 group-hover:scale-110 transition-transform" />
                        <span className="text-xs font-bold">방명록</span>
                    </button>
                </div>
            </Panel>

            {/* 2. Quest Board (백엔드 데이터 매핑 수정 완료) */}
            <Panel className="flex-1 min-h-0 flex flex-col shadow-sm p-4 overflow-hidden bg-white border-gray-200 rounded-2xl relative">
                <div className="absolute -right-4 -bottom-4 text-gray-50 pointer-events-none">
                    <Globe size={120} />
                </div>

                {/* 일일 퀘스트 */}
                <div className="flex-1 flex flex-col min-h-0 mb-4 z-10">
                    <div className="flex items-center justify-between mb-2 px-1">
                        <div className="flex items-center gap-2">
                            <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></div>
                            <span className="text-xs font-black text-gray-800 uppercase tracking-wider">일일 퀘스트</span>
                        </div>
                        <span className="text-[10px] font-bold text-blue-500 bg-blue-50 px-2 py-0.5 rounded-full">
                            {/* q.done 사용 (백엔드: bool) */}
                            {dailyQuests.filter(q => q.done).length} / {dailyQuests.length}
                        </span>
                    </div>
                    
                    <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                        {dailyQuests.length > 0 ? dailyQuests.map((q) => (
                            <div key={q.id} className={`p-3 rounded-xl border transition-all duration-200 group ${q.done ? 'bg-gray-50 border-gray-100 opacity-60' : 'bg-white border-gray-200 hover:border-blue-300 hover:shadow-md'}`}>
                                <div className="flex items-start gap-3">
                                    <div className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${q.done ? 'border-blue-500 bg-blue-500' : 'border-gray-300 group-hover:border-blue-400'}`}>
                                        {/* q.done 사용 */}
                                        {q.done && <span className="text-white text-[10px] font-bold">✓</span>}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        {/* q.text 사용 (백엔드 필드명 일치) */}
                                        <p className={`font-bold text-sm mb-0.5 truncate ${q.done ? 'text-gray-400 line-through' : 'text-gray-800'}`}>
                                            {q.text || "퀘스트 제목 없음"}
                                        </p>
                                        {/* 설명 필드 없음 - 하드코딩 대체 */}
                                        <p className="text-[11px] text-gray-500 line-clamp-2 leading-tight">
                                            매일 꾸준히 달성하여 성장하세요!
                                        </p>
                                    </div>
                                    <div className="flex flex-col items-end">
                                        <span className="text-[10px] font-black text-yellow-500 bg-yellow-50 px-1.5 py-0.5 rounded">
                                            {/* q.exp 사용 (백엔드 필드명 일치) */}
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

                {/* 주간 퀘스트 */}
                <div className="h-1/3 flex flex-col min-h-0 pt-3 border-t border-gray-100 z-10">
                    <div className="flex items-center justify-between mb-2 px-1">
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-indigo-600 uppercase tracking-wider">주간 도전과제</span>
                        </div>
                        <span className="text-[10px] font-bold text-indigo-500 bg-indigo-50 px-2 py-0.5 rounded-full">
                            {/* q.done 사용 */}
                            {weeklyQuests.filter(q => q.done).length} / {weeklyQuests.length}
                        </span>
                    </div>
                    <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                        {weeklyQuests.map((q) => (
                            <div key={q.id} className={`p-3 rounded-xl border-2 border-dashed transition-all ${q.done ? 'bg-indigo-50 border-indigo-100 opacity-60' : 'bg-indigo-50/30 border-indigo-200'}`}>
                                <div className="flex items-start justify-between">
                                    <div className="flex-1 min-w-0">
                                        <p className={`font-bold text-xs truncate ${q.done ? 'text-indigo-800 line-through' : 'text-indigo-900'}`}>
                                            {q.text}
                                        </p>
                                        <p className="text-[10px] text-indigo-400 truncate mt-0.5">
                                            한 주 동안의 목표를 달성해보세요.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </Panel>

            {/* Side Tabs & Panels */}
            <div className={`fixed top-0 right-0 h-full flex z-[150] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${activeTab ? 'translate-x-0' : 'translate-x-[384px]'}`}>
                {/* Icons Bar */}
                <div className="w-14 flex flex-col py-10 space-y-5 items-end flex-shrink-0">
                    {buttons.map((btn) => (
                        <button key={btn.id} onClick={() => toggleTab(btn.id)} className={`w-14 h-14 border-2 border-r-0 rounded-l-xl flex items-center justify-center shadow-[-4px_0_15px_rgba(0,0,0,0.1)] transition-all relative group ${activeTab === btn.id ? `${btn.activeBg} text-white border-transparent z-20` : `bg-white ${btn.color} border-gray-200 hover:bg-gray-50 z-10`}`}>
                            <div className={`${activeTab === btn.id ? '' : 'translate-x-[-1px]'}`}>{btn.icon}</div>
                            {!activeTab && <div className="absolute right-full mr-3 px-2 py-1 bg-gray-900 text-white text-[10px] font-black rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">{btn.label}</div>}
                        </button>
                    ))}
                </div>

                {/* Content Panel */}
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
                    {activeTab === 'settings' && (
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
                                    <button onClick={() => confirm('정말 탈퇴하시겠습니까?') && handleLogout()} className="w-full p-4 bg-red-50/50 hover:bg-red-50 rounded-2xl flex items-center justify-between transition-colors group">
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