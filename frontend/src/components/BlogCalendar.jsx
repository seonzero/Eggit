import { useState, useEffect, useMemo, useRef } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, BookOpen, FileText, ExternalLink, RefreshCw, X } from 'lucide-react';
import apiClient from '../utils/apiClient';

const BlogCalendar = () => {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(false);
    
    // [State] 팝오버가 열린 날짜 ("YYYY-MM-DD" 문자열)
    const [openDate, setOpenDate] = useState(null);
    const calendarRef = useRef(null);

    // [Helper] 날짜 변환
    const toDateString = (date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    // 1. 데이터 로드
    const fetchEvents = async () => {
        setLoading(true);
        try {
            const res = await apiClient.get('/calendar/events');
            setEvents(res.data);
        } catch (err) {
            console.error("캘린더 데이터 로드 실패:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchEvents();
        const handleRefresh = () => fetchEvents();
        window.addEventListener('calendarUpdate', handleRefresh);
        
        const handleClickOutside = (event) => {
            if (calendarRef.current && !calendarRef.current.contains(event.target)) {
                setOpenDate(null);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);

        return () => {
            window.removeEventListener('calendarUpdate', handleRefresh);
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    // 2. 달력 계산
    const getDaysInMonth = (date) => {
        const year = date.getFullYear();
        const month = date.getMonth();
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        
        return {
            year,
            month,
            daysInMonth: lastDay.getDate(),
            startingDayOfWeek: firstDay.getDay()
        };
    };

    const prevMonth = () => {
        setOpenDate(null);
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    };
    const nextMonth = () => {
        setOpenDate(null);
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    };

    // 3. 렌더링 로직 (팝오버 위치 자동 조정 추가)
    const renderCalendarGrid = () => {
        const { year, month, daysInMonth, startingDayOfWeek } = getDaysInMonth(currentDate);
        const todayStr = toDateString(new Date());

        const days = [];

        // 빈 칸 (지난달)
        for (let i = 0; i < startingDayOfWeek; i++) {
            days.push(<div key={`empty-start-${i}`} className="flex-1"></div>);
        }

        // 날짜 칸
        for (let day = 1; day <= daysInMonth; day++) {
            const currentRenderDateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const dailyEvents = events.filter(e => e.date === currentRenderDateStr);
            const isToday = currentRenderDateStr === todayStr;
            const isOpen = openDate === currentRenderDateStr;

            // [Logic] 현재 날짜가 주(Week)의 어디쯤 있는지 계산 (0:일요일 ~ 6:토요일)
            // 빈 칸 개수(startingDayOfWeek)를 더한 뒤 7로 나눈 나머지를 구함
            const dayIndex = (startingDayOfWeek + day - 1) % 7;
            
            // [Style] 팝오버 위치 결정 클래스
            let popoverClass = "left-1/2 -translate-x-1/2 origin-bottom"; // 기본: 중앙 정렬
            let tailClass = "left-1/2 -translate-x-1/2"; // 기본: 꼬리 중앙

            if (dayIndex === 0 || dayIndex === 1) { 
                // 일, 월요일 (왼쪽 끝): 팝오버를 오른쪽으로 붙임
                popoverClass = "left-0 origin-bottom-left";
                tailClass = "left-4"; // 꼬리도 왼쪽으로 이동
            } else if (dayIndex === 5 || dayIndex === 6) { 
                // 금, 토요일 (오른쪽 끝): 팝오버를 왼쪽으로 붙임
                popoverClass = "right-0 origin-bottom-right";
                tailClass = "right-4"; // 꼬리도 오른쪽으로 이동
            }

            days.push(
                <div
                    key={day}
                    onClick={(e) => {
                        e.stopPropagation();
                        if (dailyEvents.length > 0) {
                            setOpenDate(isOpen ? null : currentRenderDateStr);
                        } else {
                            setOpenDate(null);
                        }
                    }}
                    className={`
                        flex-1 relative flex flex-col items-center justify-start pt-1 cursor-pointer rounded-lg transition-all h-full min-h-[36px]
                        ${isOpen ? 'bg-indigo-50/80 ring-1 ring-indigo-200 z-20' : 'hover:bg-gray-50'}
                        ${isToday && !isOpen ? 'bg-blue-50/30' : ''}
                    `}
                >
                    <span className={`
                        text-[10px] w-5 h-5 flex items-center justify-center rounded-full mb-0.5 z-10 
                        ${isToday ? 'bg-blue-500 text-white font-bold' : ''}
                        ${isOpen && !isToday ? 'text-indigo-600 font-extrabold' : 'text-gray-500'}
                    `}>
                        {day}
                    </span>

                    {dailyEvents.length > 0 && (
                        <div className="flex gap-0.5 flex-wrap justify-center px-1">
                            {dailyEvents.slice(0, 4).map((evt, idx) => (
                                <div
                                    key={`dot-${evt.id}-${idx}`}
                                    className={`w-1 h-1 rounded-full ${
                                        evt.type === 'chirpy' ? 'bg-indigo-500' : 'bg-emerald-500'
                                    }`}
                                />
                            ))}
                            {dailyEvents.length > 4 && <div className="w-1 h-1 rounded-full bg-gray-300" />}
                        </div>
                    )}

                    {/* 🚀 [Modal/Popover] 동적 위치 적용 */}
                    {isOpen && (
                        <div 
                            className={`absolute bottom-full mb-2 w-48 bg-white border border-gray-200 rounded-xl shadow-xl z-50 animate-scale-in ${popoverClass}`}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex items-center justify-between px-3 py-2 border-b border-gray-100 bg-gray-50/50 rounded-t-xl">
                                <span className="text-[10px] font-bold text-gray-600">
                                    {month + 1}월 {day}일 ({dailyEvents.length})
                                </span>
                                <button onClick={() => setOpenDate(null)} className="text-gray-400 hover:text-red-500">
                                    <X size={12} />
                                </button>
                            </div>

                            <div className="p-1 max-h-40 overflow-y-auto custom-scrollbar">
                                {dailyEvents.map((evt) => (
                                    <a
                                        key={evt.id}
                                        href={evt.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex flex-col gap-0.5 p-2 rounded-lg hover:bg-indigo-50 group transition-colors"
                                    >
                                        <div className="flex items-center gap-1.5">
                                            {evt.type === 'chirpy' ? (
                                                <BookOpen size={10} className="text-indigo-500" />
                                            ) : (
                                                <FileText size={10} className="text-emerald-500" />
                                            )}
                                            <span className={`text-[8px] font-black px-1 rounded ${
                                                evt.type === 'chirpy' ? 'bg-indigo-100 text-indigo-600' : 'bg-emerald-100 text-emerald-600'
                                            }`}>
                                                {evt.type === 'chirpy' ? 'BLOG' : 'DOCS'}
                                            </span>
                                        </div>
                                        <span className="text-[10px] font-bold text-gray-700 leading-tight group-hover:text-indigo-600 line-clamp-2">
                                            {evt.title}
                                        </span>
                                        <span className="text-[8px] text-gray-400 truncate">
                                            {evt.repo_name}
                                        </span>
                                    </a>
                                ))}
                            </div>

                            {/* 말풍선 꼬리 (동적 위치) */}
                            <div className={`absolute -bottom-1.5 w-3 h-3 bg-white border-b border-r border-gray-200 rotate-45 transform ${tailClass}`}></div>
                        </div>
                    )}
                </div>
            );
        }

        // 남은 칸 채우기
        const totalCells = 42;
        const remainingCells = totalCells - days.length;
        for (let i = 0; i < remainingCells; i++) {
            days.push(<div key={`empty-end-${i}`} className="flex-1"></div>);
        }

        return days;
    };

    return (
        <div className="flex flex-col h-full overflow-visible" ref={calendarRef}>
            <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm h-full flex flex-col">
                <div className="flex items-center justify-between mb-2 shrink-0">
                    <div className="flex items-center gap-2">
                        <CalendarIcon size={16} className="text-indigo-600" />
                        <span className="font-bold text-gray-800 text-sm">
                            {currentDate.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long' })}
                        </span>
                        {loading && <RefreshCw size={12} className="animate-spin text-gray-400" />}
                    </div>
                    <div className="flex gap-1">
                        <button onClick={prevMonth} className="p-1 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded transition-colors">
                            <ChevronLeft size={16} />
                        </button>
                        <button onClick={nextMonth} className="p-1 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded transition-colors">
                            <ChevronRight size={16} />
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-7 gap-1 mb-1 shrink-0">
                    {['일', '월', '화', '수', '목', '금', '토'].map((day, idx) => (
                        <div key={idx} className={`text-center text-[10px] font-black ${idx === 0 ? 'text-red-400' : idx === 6 ? 'text-blue-400' : 'text-gray-300'}`}>
                            {day}
                        </div>
                    ))}
                </div>

                <div className="grid grid-cols-7 grid-rows-6 gap-1 flex-1 relative">
                    {renderCalendarGrid()}
                </div>

                <div className="mt-2 flex items-center justify-end gap-3 border-t border-gray-50 pt-2 shrink-0">
                    <div className="flex items-center gap-1.5">
                        <div className="w-1.5 h-1.5 rounded-full bg-indigo-500"></div>
                        <span className="text-[9px] font-bold text-gray-500 uppercase">Blog</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                        <span className="text-[9px] font-bold text-gray-500 uppercase">Docs</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BlogCalendar;