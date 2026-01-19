/**
 * 헤더 컴포넌트
 * eggit 로고 (구름 배경), 알림, 설정 아이콘
 */
const HeaderComponent = () => {
    return (
        <header className="w-full flex items-center justify-between px-6 py-3">
            {/* 왼쪽 여백 */}
            <div className="w-24"></div>

            {/* 로고 - 구름 배경 */}
            <div className="relative">
                {/* 구름 배경 */}
                <div className="absolute -inset-3 bg-white/80 rounded-full blur-md"></div>
                <div className="absolute -inset-2 bg-white/60 rounded-full"></div>

                {/* eggit 로고 */}
                <div className="relative bg-gradient-to-r from-white via-sky-50 to-white px-8 py-2 rounded-full border-2 border-sky-200 shadow-lg">
                    <h1
                        className="text-3xl font-black tracking-wide"
                        style={{
                            fontFamily: "'Comic Sans MS', 'Chalkboard', cursive",
                            background: 'linear-gradient(135deg, #06b6d4 0%, #14b8a6 50%, #06b6d4 100%)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                            textShadow: '2px 2px 4px rgba(0,0,0,0.1)'
                        }}
                    >
                        eggit
                    </h1>
                    {/* 반짝이 효과 */}
                    <span className="absolute -top-2 -left-1 text-yellow-400 text-sm animate-pulse">✦</span>
                    <span className="absolute -top-1 right-6 text-cyan-400 text-xs animate-pulse" style={{ animationDelay: '0.5s' }}>✦</span>
                    <span className="absolute -bottom-1 right-2 text-yellow-300 text-xs animate-pulse" style={{ animationDelay: '0.3s' }}>✦</span>
                    <span className="absolute top-1 -left-3 text-sky-300 text-[10px] animate-pulse" style={{ animationDelay: '0.7s' }}>✦</span>
                </div>
            </div>

            {/* 오른쪽 아이콘들 */}
            <div className="flex items-center gap-2">
                {/* 알림 아이콘 */}
                <button className="relative p-2.5 bg-gradient-to-br from-amber-100 to-amber-50 rounded-full hover:from-amber-200 hover:to-amber-100 transition-all duration-200 border-2 border-amber-200 shadow-md hover:scale-105">
                    <svg className="w-5 h-5 text-amber-500" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z" />
                    </svg>
                    {/* 알림 배지 */}
                    <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white animate-pulse"></span>
                </button>

                {/* 설정 아이콘 */}
                <button className="p-2.5 bg-gradient-to-br from-gray-100 to-gray-50 rounded-full hover:from-gray-200 hover:to-gray-100 transition-all duration-200 border-2 border-gray-200 shadow-md hover:scale-105">
                    <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                </button>
            </div>
        </header>
    );
};

export default HeaderComponent;
