import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Bell, Settings, Send as SendIcon, LogOut, UserX, BarChart2, Globe, ArrowRight, X } from 'lucide-react';
import { Panel } from './CommonUI';
import ChatSidebar from './ChatSidebar';

const RightSidePanel = () => {
    const navigate = useNavigate();
    const [quests, setQuests] = useState([]);
    const [analytics, setAnalytics] = useState({ totalCommits: 0, totalPosts: 0, weeklyVisitors: 84 });
    const [activeTab, setActiveTab] = useState(null); // 'alarm', 'settings', 'chat', null
    const [toast, setToast] = useState({ show: false, message: '', icon: '' });
    const [blogUrl, setBlogUrl] = useState('');

    const loadData = () => {
        const token = localStorage.getItem('access_token');
        if (!token) return;

        axios.get(`${import.meta.env.VITE_API_URL}/quests`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(res => setQuests(res.data)).catch(err => console.error(err));

        axios.get(`${import.meta.env.VITE_API_URL}/analytics`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(res => setAnalytics(prev => ({ ...prev, ...res.data }))).catch(e => console.error(e));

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

    const dailyQuests = quests.filter(q => q.type !== 'WEEKLY');
    const weeklyQuests = quests.filter(q => q.type === 'WEEKLY');

    // Tab buttons list
    const buttons = [
        { id: 'alarm', icon: <Bell size={24} />, color: 'text-yellow-500', activeBg: 'bg-yellow-500', label: 'ALARM' },
        { id: 'settings', icon: <Settings size={24} />, color: 'text-gray-400', activeBg: 'bg-indigo-600', label: 'SETTINGS' },
        { id: 'chat', icon: <SendIcon size={24} />, color: 'text-blue-500', activeBg: 'bg-blue-500', label: 'CHAT' },
    ];

    const toggleTab = (id) => {
        setActiveTab(current => current === id ? null : id);
    };

    return (
        <div className="h-full flex flex-col space-y-2.5 pr-1 relative">
            {/* Dashboard (WEEKLY) */}
            <Panel className="flex-shrink-0 bg-white p-2 border-gray-200 rounded-2xl shadow-sm">
                <div className="grid grid-cols-2 gap-2">
                    <div className="bg-gray-50 rounded-lg p-2 flex flex-col justify-center border border-gray-100">
                        <span className="text-[9px] font-bold text-gray-400 mb-0.5 uppercase tracking-tighter">Commit</span>
                        <div className="flex items-baseline gap-0.5">
                            <span className="text-xl font-black text-gray-800">{analytics.totalCommits}</span>
                            <span className="text-[9px] text-gray-400 font-bold">회</span>
                        </div>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-2 flex flex-col justify-center border border-gray-100">
                        <span className="text-[9px] font-bold text-gray-400 mb-0.5 uppercase tracking-tighter">Posting</span>
                        <div className="flex items-baseline gap-0.5">
                            <span className="text-xl font-black text-gray-800">{analytics.totalPosts}</span>
                            <span className="text-[9px] text-gray-400 font-bold">건</span>
                        </div>
                    </div>
                    <div className="col-span-2 bg-gray-50 rounded-lg p-2 border border-gray-100 flex items-center justify-between">
                        <div>
                            <span className="text-[9px] font-bold text-gray-400 mb-0.5 uppercase tracking-widest block">VIEW</span>
                            <div className="flex items-baseline gap-1.5">
                                <span className="text-2xl font-black text-blue-500">{analytics.weeklyVisitors || 0}</span>
                                <span className="text-[9px] font-bold text-gray-400 uppercase tracking-tighter">Visitors</span>
                            </div>
                        </div>
                        <div className="text-gray-200"><BarChart2 size={24} /></div>
                    </div>
                </div>
            </Panel>

            {/* Quest Board */}
            <Panel className="flex-1 min-h-0 flex flex-col shadow-sm p-3 overflow-hidden bg-white border-gray-200 rounded-2xl">
                <div className="flex-1 flex flex-col min-h-0 mb-3">
                    <div className="flex items-center justify-between text-[9px] font-black text-blue-500 uppercase tracking-widest mb-1.5 px-1">
                        <span>Daily Quests</span>
                        <span className="text-gray-400">{dailyQuests.filter(q => q.done).length}/{dailyQuests.length}</span>
                    </div>
                    <div className="flex-1 overflow-y-auto space-y-1 pr-0.5 custom-scrollbar transition-all font-sans">
                        {dailyQuests.map((q) => (
                            <div key={q.id} className={`p-2 rounded-lg border transition-all flex items-center justify-between ${q.done ? 'bg-green-50 border-green-100 opacity-60' : 'bg-white border-gray-100'}`}>
                                <p className={`font-bold text-[11px] truncate flex-1 pr-1 ${q.done ? 'text-green-700 line-through' : 'text-gray-700'}`}>{q.text}</p>
                                {q.done && <span className="text-green-500 text-xs font-black">✓</span>}
                            </div>
                        ))}
                    </div>
                </div>

                <div className="flex-1 flex flex-col min-h-0 pt-2 border-t border-gray-50">
                    <div className="flex items-center justify-between text-[9px] font-black text-indigo-500 uppercase tracking-widest mb-1.5 px-1">
                        <span>Weekly Challenges</span>
                        <span className="text-gray-400">{weeklyQuests.filter(q => q.done).length}/{weeklyQuests.length}</span>
                    </div>
                    <div className="flex-1 overflow-y-auto space-y-1 pr-0.5 custom-scrollbar">
                        {weeklyQuests.map((q) => (
                            <div key={q.id} className={`p-2 rounded-lg border-2 border-dashed transition-all flex items-center justify-between ${q.done ? 'bg-indigo-50 border-indigo-100 opacity-60' : 'bg-white border-gray-200'}`}>
                                <p className={`font-bold text-[11px] truncate flex-1 pr-1 ${q.done ? 'text-indigo-700 line-through' : 'text-gray-700'}`}>{q.text}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </Panel>

            {/* Sidebars and Index Bar Container - Exactly at right-0, no right padding */}
            <div className={`fixed top-0 right-0 h-full flex z-[150] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${activeTab ? 'translate-x-0' : 'translate-x-[384px]'}`}>
                {/* 1. The Index Buttons - Pushed to the very right of their container to touch edge */}
                <div className="w-14 flex flex-col py-10 space-y-5 items-end flex-shrink-0">
                    {buttons.map((btn) => (
                        <button
                            key={btn.id}
                            onClick={() => toggleTab(btn.id)}
                            className={`w-14 h-14 border-2 border-r-0 rounded-l-xl flex items-center justify-center shadow-[-4px_0_15px_rgba(0,0,0,0.1)] transition-all relative group
                                ${activeTab === btn.id ? `${btn.activeBg} text-white border-transparent z-20` : `bg-white ${btn.color} border-gray-200 hover:bg-gray-50 z-10`}
                            `}
                        >
                            <div className={`${activeTab === btn.id ? '' : 'translate-x-[-1px]'}`}>
                                {btn.icon}
                            </div>
                            {!activeTab && (
                                <div className="absolute right-full mr-3 px-2 py-1 bg-gray-900 text-white text-[10px] font-black rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                                    {btn.label}
                                </div>
                            )}
                        </button>
                    ))}
                </div>

                {/* 2. The Panels (w-96 = 384px) */}
                <div className="w-96 h-full bg-white border-l-4 border-gray-300 shadow-2xl flex flex-col overflow-hidden">
                    {activeTab === 'alarm' && (
                        <div className="flex flex-col h-full animate-fade-in font-sans">
                            <div className="px-6 py-5 border-b-2 border-gray-100 flex justify-between items-center bg-gray-50 flex-shrink-0">
                                <h3 className="text-xl font-black text-gray-800 flex items-center gap-3"><Bell className="text-yellow-500" /> NOTIFICATIONS</h3>
                                <button onClick={() => setActiveTab(null)} className="p-2 hover:bg-white rounded-xl transition-all"><X size={24} /></button>
                            </div>
                            <div className="flex-1 p-6 flex flex-col items-center justify-center text-center opacity-30">
                                <div className="text-5xl mb-4">🔔</div>
                                <p className="text-xs font-black uppercase tracking-widest leading-loose">No active<br />notifications</p>
                            </div>
                        </div>
                    )}

                    {activeTab === 'settings' && (
                        <div className="flex flex-col h-full animate-fade-in font-sans">
                            <div className="px-6 py-5 border-b-2 border-gray-100 flex justify-between items-center bg-gray-50 flex-shrink-0">
                                <h3 className="text-xl font-black text-gray-800 flex items-center gap-3"><Globe className="text-indigo-600" /> MY PAGE</h3>
                                <button onClick={() => setActiveTab(null)} className="p-2 hover:bg-white rounded-xl transition-all"><X size={24} /></button>
                            </div>
                            <div className="flex-1 p-8 space-y-8 overflow-y-auto custom-scrollbar">
                                <div className="space-y-3">
                                    <label className="text-xs font-black text-gray-400 uppercase tracking-widest block">대표 블로그 URL 세팅</label>
                                    <div className="flex gap-2">
                                        <input type="text" value={blogUrl} onChange={(e) => setBlogUrl(e.target.value)} placeholder="https://yourname.github.io" className="flex-1 px-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-xl font-black outline-none focus:border-blue-500 transition-colors" />
                                        <button onClick={handleSaveBlogUrl} className="px-5 bg-blue-500 text-white rounded-xl font-black hover:bg-blue-600 transition-all">저장</button>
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

                    {activeTab === 'chat' && (
                        <ChatSidebar isOpen={true} onClose={() => setActiveTab(null)} />
                    )}
                </div>
            </div>

            {/* Notification Toast */}
            {toast.show && (
                <div className="fixed bottom-10 right-20 bg-white border-4 border-gray-900 px-6 py-4 rounded-3xl shadow-2xl flex items-center gap-4 animate-slide-up z-[200]">
                    <span className="text-2xl">{toast.icon}</span>
                    <span className="text-sm font-black text-gray-900 uppercase tracking-tight">{toast.message}</span>
                </div>
            )}
        </div>
    );
};

export default RightSidePanel;
