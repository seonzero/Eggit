import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { BarChart2, MessageCircle, Calendar, Bell, Settings, FileText, Send, LogOut, UserX } from 'lucide-react';
import { Panel } from './CommonUI';

const RightSidePanel = () => {
    const navigate = useNavigate();
    const [quests, setQuests] = useState([]);
    const [analytics, setAnalytics] = useState({ totalCommits: 0, totalPosts: 0 });
    const [activity, setActivity] = useState([]);
    const [toast, setToast] = useState({ show: false, message: '', icon: '' });
    const [showSettingsDropdown, setShowSettingsDropdown] = useState(false);
    const settingsRef = useRef(null);

    useEffect(() => {
        const token = localStorage.getItem('access_token');
        if (!token) return;

        const endpoints = [
            `${import.meta.env.VITE_API_URL}/quests`,
            `${import.meta.env.VITE_API_URL}/analytics`,
            `${import.meta.env.VITE_API_URL}/activity`
        ];

        Promise.all(endpoints.map(url =>
            axios.get(url, { headers: { Authorization: `Bearer ${token}` } }).catch(e => ({ data: null }))
        ))
            .then(([questsRes, analyticsRes, activityRes]) => {
                if (questsRes?.data) setQuests(questsRes.data);
                if (analyticsRes?.data) setAnalytics(analyticsRes.data);
                if (activityRes?.data) setActivity(activityRes.data);
            })
            .catch(err => console.error("RightPanel API Error:", err));
    }, []);

    // 드롭다운 외부 클릭 감지
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (settingsRef.current && !settingsRef.current.contains(event.target)) {
                setShowSettingsDropdown(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const showToast = (message, icon) => {
        setToast({ show: true, message, icon });
        setTimeout(() => setToast({ show: false, message: '', icon: '' }), 3000);
    };

    const handleLogout = () => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        navigate('/login');
    };

    const handleDeleteAccount = () => {
        const confirmMessage = "정말로 회원 탈퇴를 하시겠습니까?\n\n탈퇴 시 모든 데이터가 영구적으로 삭제됩니다.\n이 작업은 되돌릴 수 없습니다.";

        if (!confirm(confirmMessage)) {
            return;
        }

        const token = localStorage.getItem('access_token');
        axios.delete(`${import.meta.env.VITE_API_URL}/users/me`, {
            headers: { Authorization: `Bearer ${token}` }
        })
            .then((response) => {
                alert(response.data.message || "회원 탈퇴가 완료되었습니다.");
                localStorage.removeItem('access_token');
                localStorage.removeItem('refresh_token');
                navigate('/login');
            })
            .catch(err => {
                console.error("회원 탈퇴 에러:", err);
                alert("회원 탈퇴 실패: " + (err.response?.data?.detail || "알 수 없는 오류"));
            });

        setShowSettingsDropdown(false);
    };

    const completedCount = quests.filter(q => q.done).length;

    return (
        <div className="flex flex-col h-full space-y-4">
            {/* Utility Buttons */}
            <div className="flex-shrink-0 h-14 bg-white border-2 border-gray-200 rounded-xl shadow-sm flex items-center justify-around px-2">
                <button
                    onClick={() => showToast('알림 기능은 개발 중입니다!', '🔔')}
                    className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors"
                    title="알림">
                    <Bell size={20} />
                </button>

                {/* Settings Dropdown */}
                <div className="relative" ref={settingsRef}>
                    <button
                        onClick={() => setShowSettingsDropdown(!showSettingsDropdown)}
                        className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors"
                        title="설정">
                        <Settings size={20} />
                    </button>

                    {showSettingsDropdown && (
                        <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 w-48 bg-white border-2 border-gray-200 rounded-lg shadow-lg z-50">
                            <button
                                onClick={() => {
                                    handleLogout();
                                    setShowSettingsDropdown(false);
                                }}
                                className="w-full px-4 py-3 text-left text-sm font-medium text-gray-700 hover:bg-gray-50 flex items-center gap-2 border-b border-gray-200"
                            >
                                <LogOut size={16} />
                                로그아웃
                            </button>
                            <button
                                onClick={handleDeleteAccount}
                                className="w-full px-4 py-3 text-left text-sm font-medium text-red-600 hover:bg-red-50 flex items-center gap-2"
                            >
                                <UserX size={16} />
                                회원 탈퇴
                            </button>
                        </div>
                    )}
                </div>

                <button
                    onClick={() => showToast('피드백을 보내주세요! 이메일: feedback@eggit.dev', '📨')}
                    className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors"
                    title="개발자 피드백">
                    <Send size={20} />
                </button>
                <button onClick={() => navigate('/test')} className="p-2 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-full transition-colors" title="개발자 성향 테스트">
                    <FileText size={20} />
                </button>
            </div>

            {/* Quest Board */}
            <Panel title="Quest Board" className="flex-1 rounded-xl min-h-[300px]">
                <div className="flex flex-col h-full space-y-4">
                    <div className="space-y-3">
                        <div className="flex items-center justify-between text-sm text-gray-500 mb-1">
                            <span>Daily Missions</span>
                            <span>{completedCount}/{quests.length} Completed</span>
                        </div>
                        {quests.map((q) => (
                            <div key={q.id} className={`p-3 rounded-lg border-2 flex items-center justify-between
                                ${q.done ? 'bg-green-50 border-green-200' : 'bg-white border-gray-200'}
                            `}>
                                <div className="flex-1">
                                    <p className={`font-semibold text-sm ${q.done ? 'text-green-700' : 'text-gray-800'}`}>
                                        {q.text}
                                    </p>
                                    <span className="text-xs font-medium text-blue-600">+{q.exp} EXP</span>
                                </div>

                                {q.done && (
                                    <div className="ml-2">
                                        <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                        </svg>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </Panel>

            {/* Analytics */}
            <Panel title="My Analytics" className="flex-shrink-0 h-auto rounded-xl">
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-2">
                        <div className="bg-gray-50 rounded p-3 text-center border border-gray-200">
                            <div className="text-gray-500 text-xs flex justify-center items-center mb-1">
                                <BarChart2 size={12} className="mr-1" /> Commits
                            </div>
                            <div className="font-black text-xl text-gray-800">{analytics.totalCommits.toLocaleString()}</div>
                        </div>
                        <div className="bg-gray-50 rounded p-3 text-center border border-gray-200">
                            <div className="text-gray-500 text-xs flex justify-center items-center mb-1">
                                <MessageCircle size={12} className="mr-1" /> Posts
                            </div>
                            <div className="font-black text-xl text-gray-800">{analytics.totalPosts}</div>
                        </div>
                    </div>

                    <div className="border border-gray-200 rounded p-3 bg-white">
                        <div className="text-xs font-bold text-gray-600 mb-2 flex items-center">
                            <Calendar size={12} className="mr-1" /> Activity
                        </div>
                        <div className="flex justify-center flex-wrap gap-1">
                            {activity.map((day, i) => {
                                const intensity =
                                    day.level === 0 ? 'bg-gray-100' :
                                        day.level === 1 ? 'bg-green-200' :
                                            day.level === 2 ? 'bg-green-300' :
                                                day.level === 3 ? 'bg-green-400' : 'bg-green-500';
                                return <div key={i} className={`w-2.5 h-2.5 rounded-sm ${intensity}`} title={day.date}></div>;
                            })}
                        </div>
                    </div>
                </div>
            </Panel>

            {/* Toast Notification */}
            {toast.show && (
                <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 animate-fade-in">
                    <div className="bg-white rounded-xl shadow-2xl border-2 border-gray-300 px-6 py-4 flex items-center gap-3 max-w-md">
                        <span className="text-3xl">{toast.icon}</span>
                        <p className="text-gray-800 font-medium">{toast.message}</p>
                    </div>
                </div>
            )}
        </div>
    );
};

export default RightSidePanel;
