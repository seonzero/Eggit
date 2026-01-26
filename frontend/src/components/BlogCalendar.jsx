import { useState, useEffect } from 'react';
import axios from 'axios';
import { Calendar as CalendarIcon } from 'lucide-react';

const BlogCalendar = () => {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [blogPosts, setBlogPosts] = useState([]);
    const [hoveredDate, setHoveredDate] = useState(null);

    useEffect(() => {
        // Dummy data - 실제로는 백엔드 API에서 가져올 예정
        const dummyPosts = [
            { date: '2026-01-20', url: 'https://example.github.io/post1', color: '#3b82f6' },
            { date: '2026-01-21', url: 'https://example.github.io/post2', color: '#3b82f6' },
            { date: '2026-01-22', url: 'https://example.github.io/post3', color: '#3b82f6' },
            { date: '2026-01-25', url: 'https://example.github.io/post4', color: '#10b981' },
            { date: '2026-01-26', url: 'https://example.github.io/post5', color: '#10b981' },
        ];
        setBlogPosts(dummyPosts);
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

    const isConsecutive = (dateStr) => {
        const currentPosts = getPostsForDate(dateStr);
        if (currentPosts.length === 0) return { hasConsecutive: false };

        const date = new Date(dateStr);
        const prevDate = new Date(date);
        prevDate.setDate(prevDate.getDate() - 1);
        const nextDate = new Date(date);
        nextDate.setDate(nextDate.getDate() + 1);

        const prevDateStr = prevDate.toISOString().split('T')[0];
        const nextDateStr = nextDate.toISOString().split('T')[0];

        const hasPrev = getPostsForDate(prevDateStr).length > 0;
        const hasNext = getPostsForDate(nextDateStr).length > 0;

        return { hasConsecutive: hasPrev || hasNext, hasPrev, hasNext };
    };

    const renderCalendar = () => {
        const { daysInMonth, startingDayOfWeek } = getDaysInMonth(currentDate);
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();

        const days = [];

        // Empty cells before month starts
        for (let i = 0; i < startingDayOfWeek; i++) {
            days.push(<div key={`empty-${i}`} className="h-8"></div>);
        }

        // Days of the month
        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const posts = getPostsForDate(dateStr);
            const { hasConsecutive, hasPrev, hasNext } = isConsecutive(dateStr);

            days.push(
                <div
                    key={day}
                    className="h-8 relative flex items-center justify-center group cursor-pointer"
                    onMouseEnter={() => setHoveredDate(dateStr)}
                    onMouseLeave={() => setHoveredDate(null)}
                >
                    <span className={`text-xs ${posts.length > 0 ? 'font-bold text-gray-800' : 'text-gray-500'}`}>
                        {day}
                    </span>

                    {/* Blog post indicators */}
                    {posts.length > 0 && (
                        <div className="absolute bottom-0.5 left-1/2 transform -translate-x-1/2 flex flex-col gap-[1px]">
                            {posts.map((post, idx) => (
                                <div key={idx} className="relative flex items-center justify-center">
                                    {/* Line connecting to previous day */}
                                    {hasConsecutive && hasPrev && (
                                        <div
                                            className="absolute right-full w-4 h-[2px]"
                                            style={{ backgroundColor: post.color }}
                                        />
                                    )}

                                    {/* Dot or line */}
                                    <div
                                        className={`${hasConsecutive ? 'w-4 h-[2px]' : 'w-1.5 h-1.5 rounded-full'}`}
                                        style={{ backgroundColor: post.color }}
                                        onClick={() => window.open(post.url, '_blank')}
                                    />

                                    {/* Line connecting to next day */}
                                    {hasConsecutive && hasNext && (
                                        <div
                                            className="absolute left-full w-4 h-[2px]"
                                            style={{ backgroundColor: post.color }}
                                        />
                                    )}
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Tooltip */}
                    {hoveredDate === dateStr && posts.length > 0 && (
                        <div className="absolute top-full mt-2 bg-gray-900 text-white px-3 py-2 rounded-lg text-xs whitespace-nowrap z-50 shadow-xl">
                            <div className="space-y-1">
                                {posts.map((post, idx) => (
                                    <div key={idx} className="flex items-center gap-2 hover:text-blue-300 cursor-pointer" onClick={() => window.open(post.url, '_blank')}>
                                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: post.color }}></div>
                                        <span>포스트 {idx + 1}</span>
                                    </div>
                                ))}
                            </div>
                            <div className="absolute -top-1 left-1/2 transform -translate-x-1/2 w-2 h-2 bg-gray-900 rotate-45"></div>
                        </div>
                    )}
                </div>
            );
        }

        return days;
    };

    const prevMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
    };

    const nextMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
    };

    return (
        <div className="bg-white rounded-xl border-2 border-gray-200 p-4 shadow-sm">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <CalendarIcon size={16} className="text-gray-500" />
                    <span className="font-bold text-gray-700 text-sm">
                        {currentDate.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long' })}
                    </span>
                </div>
                <div className="flex gap-1">
                    <button onClick={prevMonth} className="px-2 py-1 text-gray-500 hover:bg-gray-100 rounded text-xs font-bold">
                        ←
                    </button>
                    <button onClick={nextMonth} className="px-2 py-1 text-gray-500 hover:bg-gray-100 rounded text-xs font-bold">
                        →
                    </button>
                </div>
            </div>

            {/* Weekday labels */}
            <div className="grid grid-cols-7 gap-1 mb-2">
                {['일', '월', '화', '수', '목', '금', '토'].map((day, idx) => (
                    <div key={idx} className="text-center text-xs font-bold text-gray-400">
                        {day}
                    </div>
                ))}
            </div>

            {/* Calendar grid */}
            <div className="grid grid-cols-7 gap-1">
                {renderCalendar()}
            </div>

            {/* Legend */}
            <div className="mt-4 pt-3 border-t border-gray-100">
                <div className="flex items-center gap-3 text-[10px] text-gray-500">
                    <div className="flex items-center gap-1">
                        <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                        <span>블로그 A</span>
                    </div>
                    <div className="flex items-center gap-1">
                        <div className="w-2 h-2 rounded-full bg-green-500"></div>
                        <span>블로그 B</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BlogCalendar;
