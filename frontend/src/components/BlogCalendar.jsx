import { useState, useEffect } from 'react';
import axios from 'axios';
import { Calendar as CalendarIcon } from 'lucide-react';

const BlogCalendar = () => {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [blogPosts, setBlogPosts] = useState([]);
    const [hoveredDate, setHoveredDate] = useState(null);

    useEffect(() => {
        const token = localStorage.getItem('access_token');
        if (!token) return;

        axios.get(`${import.meta.env.VITE_API_URL}/activity`, {
            headers: { Authorization: `Bearer ${token}` }
        })
            .then(res => {
                // 백엔드 데이터 형식에 맞춰 변환 (date, url, color 등)
                // 만약 백엔드에서 [{ date: '2026-01-20', post_count: 2, posts: [...] }] 형태로 온다면 이에 맞춰 매핑 필요
                setBlogPosts(res.data);
            })
            .catch(e => {
                // Silently fail if endpoint not implemented yet (404)
                if (e.response?.status !== 404) {
                    console.error('Calendar Activity Load Error:', e);
                }
                setBlogPosts([]);
            });
    }, []);

    const getDaysInMonth = (date) => {
        const year = date.getFullYear();
        const month = date.getMonth();
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const daysInMonth = lastDay.getDate();
        const startingDayOfWeek = firstDay.getDay();

        return { daysInMonth, startingDayOfWeek };
    };

    const getPostsForDate = (dateStr) => {
        return blogPosts.filter(post => post.date === dateStr);
    };

    const renderCalendar = () => {
        const { daysInMonth, startingDayOfWeek } = getDaysInMonth(currentDate);
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();

        const days = [];

        // Empty cells before month starts
        for (let i = 0; i < startingDayOfWeek; i++) {
            days.push(<div key={`empty-${i}`} className="flex-1 flex items-center justify-center"></div>);
        }

        // Days of the month
        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const posts = getPostsForDate(dateStr);

            days.push(
                <div
                    key={day}
                    className="flex-1 relative flex flex-col items-center justify-center group cursor-pointer border-[0.5px] border-gray-100 hover:bg-blue-50/50 transition-colors"
                    onMouseEnter={() => setHoveredDate(dateStr)}
                    onMouseLeave={() => setHoveredDate(null)}
                >
                    <span className={`text-base mb-0.5 z-10 ${posts.length > 0 ? 'font-bold text-gray-800' : 'text-gray-400'}`}>
                        {day}
                    </span>

                    {/* Blog post indicators - Enhanced Visibility */}
                    {posts.length > 0 && (
                        <div className="absolute inset-x-1.5 bottom-1 flex flex-col gap-[2px]">
                            {posts.map((post, idx) => (
                                <div
                                    key={idx}
                                    className="h-[4px] w-full rounded-full shadow-sm"
                                    style={{ backgroundColor: post.color }}
                                    title="작성된 포스트 있음"
                                />
                            ))}
                        </div>
                    )}

                    {/* Tooltip */}
                    {hoveredDate === dateStr && posts.length > 0 && (
                        <div className="absolute bottom-full mb-1.5 bg-gray-900 text-white px-3 py-1.5 rounded-lg text-[9px] whitespace-nowrap z-50 shadow-xl">
                            <div className="space-y-1">
                                {posts.map((post, idx) => (
                                    <div key={idx} className="flex items-center gap-1.5">
                                        <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: post.color }}></div>
                                        <span>Post #{idx + 1}</span>
                                    </div>
                                ))}
                            </div>
                            <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-1.5 h-1.5 bg-gray-900 rotate-45"></div>
                        </div>
                    )}
                </div>
            );
        }

        const totalCells = 42;
        const remainingCells = totalCells - days.length;
        for (let i = 0; i < remainingCells; i++) {
            days.push(<div key={`empty-end-${i}`} className="flex-1 flex items-center justify-center"></div>);
        }

        return days;
    };

    const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
    const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));

    return (
        <div className="bg-white rounded-xl border-2 border-gray-200 p-4 shadow-sm flex flex-col h-full flex-1">
            {/* Header */}
            <div className="flex items-center justify-between mb-4 flex-shrink-0">
                <div className="flex items-center gap-2">
                    <CalendarIcon size={16} className="text-gray-500" />
                    <span className="font-bold text-gray-700 text-sm">
                        {currentDate.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long' })}
                    </span>
                </div>
                <div className="flex gap-1">
                    <button onClick={prevMonth} className="px-2 py-1 text-gray-500 hover:bg-gray-100 rounded text-xs font-bold transition-colors">
                        ←
                    </button>
                    <button onClick={nextMonth} className="px-2 py-1 text-gray-500 hover:bg-gray-100 rounded text-xs font-bold transition-colors">
                        →
                    </button>
                </div>
            </div>

            {/* Weekday labels */}
            <div className="grid grid-cols-7 gap-1 mb-2 flex-shrink-0">
                {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((day, idx) => (
                    <div key={idx} className={`text-center text-[10px] font-bold ${idx === 0 ? 'text-red-300' : idx === 6 ? 'text-blue-300' : 'text-gray-300'}`}>
                        {day}
                    </div>
                ))}
            </div>

            {/* Calendar grid */}
            <div className="flex-1 grid grid-cols-7 grid-rows-6 gap-1 min-h-0">
                {renderCalendar()}
            </div>

            {/* Legend */}
            <div className="mt-4 pt-3 border-t border-gray-50 flex-shrink-0">
                <div className="flex items-center gap-4 text-[9px] text-gray-400 font-bold uppercase tracking-widest">
                    <div className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                        <span>Blog A</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full bg-green-500"></div>
                        <span>Blog B</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BlogCalendar;
