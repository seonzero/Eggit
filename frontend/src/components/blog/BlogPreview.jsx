import React from 'react';
import { 
    Home, List, Tag, Archive, Info, 
    Github, Mail, Rss, Search, Menu, 
    Calendar, FolderOpen, MapPin, ChevronRight, ExternalLink, AlertCircle 
} from 'lucide-react';

export default function BlogPreview({
    blogTitle,
    blogDescription,
    customTheme,
    isLoading,
    nickname,
    blogTemplate = 'tech' // 'tech' or 'docs'
}) {
    
    // [ThemeStyles] 5가지 핵심 컬러를 CSS 변수로 매핑
    // Common Color(텍스트, 보더)는 고정값으로 시뮬레이션
    const ThemeStyles = () => (
        <style>
            {`
                @import url('${customTheme.font_import_url}');

                .preview-scope {
                    font-family: ${customTheme.font_family_base};
                    
                    /* --- [User Input] 5 Key Colors --- */
                    --main-bg:       ${customTheme.main_bg};       /* 1. 메인 배경 */
                    --sidebar-bg:    ${customTheme.sidebar_bg};    /* 2. 사이드바 배경 */
                    --sidebar-text:  ${customTheme.sidebar_text};  /* 3. 사이드바 텍스트 */
                    --active-color:  ${customTheme.active_color};  /* 4. 활성/포인트 (구 Primary) */
                    --card-bg:       ${customTheme.card_bg};       /* 5. 카드 배경 */

                    /* --- [Fixed] Common Colors (SCSS Default Simulation) --- */
                    --text-color:    #34343c;
                    --text-muted:    #757575;
                    --border-color:  rgba(52, 52, 60, 0.12); /* 텍스트 기반 자동 연산 시뮬레이션 */

                    /* --- Derived Colors (Simulation) --- */
                    /* 상단바: 메인 배경에 투명도 적용 (CSS trick for hex alpha) */
                    /* 실제로는 color-mix가 정확하지만, 여기선 메인 배경을 그대로 씁니다 */
                    --topbar-bg:     ${customTheme.main_bg}; 
                }

                /* Scrollbar 숨기기 */
                .preview-scope ::-webkit-scrollbar { display: none; }
                .preview-scope { -ms-overflow-style: none; scrollbar-width: none; }
            `}
        </style>
    );

    // =========================================================================
    // 1. CHIRPY (TECH BLOG) PREVIEW
    // =========================================================================
    const ChirpyPreview = () => (
        <div className="flex flex-1 overflow-hidden relative font-sans text-[#34343c]">
            {/* [SIDEBAR] Left Navigation */}
            <aside className="w-64 flex-shrink-0 flex flex-col p-6 transition-colors duration-300 z-20 relative"
                style={{ backgroundColor: 'var(--sidebar-bg)' }}>
                
                {/* Profile Section */}
                <div className="mb-8">
                    <div className="w-24 h-24 rounded-full bg-white/10 mb-4 overflow-hidden border-4 border-white/5 shadow-inner flex items-center justify-center text-4xl shadow-lg">
                        🐱
                    </div>
                    <h2 className="text-xl font-bold mb-1 break-words w-full tracking-tight" 
                        style={{ color: 'var(--sidebar-text)' }}>
                        {blogTitle || 'DevQuest'}
                    </h2>
                    <p className="text-sm font-light opacity-70 leading-relaxed" 
                       style={{ color: 'var(--sidebar-text)' }}>
                        {blogDescription || 'A technical blog about development.'}
                    </p>
                </div>

                {/* Navigation Menu */}
                <nav className="flex-grow w-full">
                    <ul className="space-y-4">
                        {/* Active Item (Home) */}
                        <li className="flex items-center gap-3 text-sm font-bold cursor-pointer" 
                            style={{ color: 'var(--active-color)' }}>
                            <Home size={18}/>
                            <span className="tracking-wide">HOME</span>
                        </li>
                        {/* Inactive Items */}
                        {['CATEGORIES', 'TAGS', 'ARCHIVES', 'ABOUT'].map((item, idx) => (
                            <li key={idx} className="flex items-center gap-3 text-sm font-medium cursor-pointer transition-opacity hover:opacity-100" 
                                style={{ color: 'var(--sidebar-text)', opacity: 0.7 }}>
                                {idx === 0 ? <List size={18}/> : idx === 1 ? <Tag size={18}/> : idx === 2 ? <Archive size={18}/> : <Info size={18}/>}
                                <span className="tracking-wide">{item}</span>
                            </li>
                        ))}
                    </ul>
                </nav>

                {/* Sidebar Footer */}
                <div className="flex gap-4 mt-auto pt-4 opacity-60" style={{ color: 'var(--sidebar-text)' }}>
                    <Github size={20} className="hover:text-[var(--active-color)] transition-colors cursor-pointer" />
                    <Mail size={20} className="hover:text-[var(--active-color)] transition-colors cursor-pointer" />
                    <Rss size={20} className="hover:text-[var(--active-color)] transition-colors cursor-pointer" />
                </div>
            </aside>

            {/* [MAIN WRAPPER] Right Content */}
            <div className="flex-1 flex flex-col relative overflow-y-auto scrollbar-hide transition-colors duration-300"
                style={{ backgroundColor: 'var(--main-bg)' }}>
                
                {/* [Topbar] Sticky Header */}
                <header className="h-16 px-8 flex items-center justify-between sticky top-0 z-10 backdrop-blur-md border-b"
                    style={{ 
                        backgroundColor: 'var(--topbar-bg)', /* 투명도 적용된 메인 배경 */
                        borderColor: 'var(--border-color)',
                        opacity: 0.95
                    }}>
                    <nav className="text-sm opacity-60 flex gap-2" style={{color: 'var(--text-muted)'}}>
                        <span>Home</span>
                    </nav>
                    <div className="flex items-center gap-4">
                        {/* Search Bar Simulation */}
                        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs w-40 transition-colors"
                             style={{ 
                                 backgroundColor: 'var(--card-bg)', /* 검색창은 카드 배경 따름 */
                                 borderColor: 'var(--border-color)',
                                 color: 'var(--text-muted)'
                             }}>
                            <Search size={12} />
                            <span>Search</span>
                        </div>
                    </div>
                </header>

                {/* [Main Content] Post List */}
                <main className="flex-1 px-6 sm:px-10 py-8 max-w-4xl w-full space-y-6">
                    {/* Pinned/Latest Post Card */}
                    <article className="p-6 flex flex-col gap-3 rounded-2xl shadow-sm border transition-transform hover:-translate-y-1 duration-300"
                        style={{ 
                            backgroundColor: 'var(--card-bg)',
                            borderColor: 'var(--border-color)',
                            boxShadow: `0 4px 6px -1px rgba(0, 0, 0, 0.05)`
                        }}>
                        <div className="flex items-center gap-2 mb-1">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded text-white" 
                                  style={{ backgroundColor: 'var(--active-color)' }}>
                                PINNED
                            </span>
                            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Jan 25, 2026</span>
                        </div>
                        
                        <h1 className="text-2xl font-bold cursor-pointer hover:underline decoration-2 underline-offset-4" 
                            style={{ color: 'var(--text-color)', textDecorationColor: 'var(--active-color)' }}>
                            Welcome to {blogTitle || 'Eggit'}!
                        </h1>
                        
                        <p className="text-sm leading-relaxed line-clamp-3" style={{ color: 'var(--text-muted)' }}>
                            This is a preview of your new technical blog. The theme uses a clean, responsive layout perfect for documentation and tutorials.
                            Colors are automatically generated based on your selection.
                        </p>
                        
                        <div className="mt-2 flex items-center text-xs gap-4 pt-2 border-t border-dashed" 
                             style={{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}>
                            <div className="flex items-center gap-1.5"><FolderOpen size={12}/><span>Blogging</span></div>
                            <div className="flex items-center gap-1.5"><Tag size={12}/><span>tutorial</span></div>
                        </div>
                    </article>

                    {/* Second Post Card */}
                    <article className="p-6 flex flex-col gap-3 rounded-2xl shadow-sm border"
                        style={{ 
                            backgroundColor: 'var(--card-bg)',
                            borderColor: 'var(--border-color)'
                        }}>
                        <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Jan 20, 2026</span>
                        </div>
                        <h1 className="text-xl font-bold cursor-pointer hover:underline decoration-2 underline-offset-4" 
                            style={{ color: 'var(--text-color)', textDecorationColor: 'var(--active-color)' }}>
                            Python Backend Architecture
                        </h1>
                        <p className="text-sm leading-relaxed line-clamp-2" style={{ color: 'var(--text-muted)' }}>
                            Exploring FastAPI, Celery, and Redis for asynchronous task processing.
                        </p>
                    </article>
                </main>

                {/* Footer */}
                <footer className="py-8 text-center text-xs border-t"
                    style={{ 
                        backgroundColor: 'var(--main-bg)', 
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-muted)'
                    }}>
                    <p>© 2026 {nickname || 'Author'}. Powered by Eggit.</p>
                </footer>
            </div>
        </div>
    );

    // =========================================================================
    // 2. JUST THE DOCS PREVIEW
    // =========================================================================
    const DocsPreview = () => (
        <div className="flex flex-1 overflow-hidden relative font-sans" style={{ color: 'var(--text-color)' }}>
            
            {/* [SIDEBAR] */}
            <aside className="w-64 flex-shrink-0 flex flex-col border-r transition-colors duration-300 overflow-y-auto z-20"
                style={{ 
                    backgroundColor: 'var(--sidebar-bg)',
                    borderColor: 'var(--border-color)'
                }}>
                
                <div className="p-6 pb-4">
                    <h2 className="text-lg font-bold leading-tight" style={{ color: 'var(--sidebar-text)' }}>
                        {blogTitle || 'Project Docs'}
                    </h2>
                </div>

                <nav className="flex-1 px-4 pb-6 text-sm">
                    <ul className="space-y-1">
                        <li>
                            <div className="block py-1.5 px-2 font-semibold rounded-md transition-colors"
                                 style={{ 
                                     color: 'var(--active-color)', 
                                     backgroundColor: `${customTheme.active_color}1A` // 10% opacity
                                 }}>
                                Home
                            </div>
                        </li>
                        <li>
                            <div className="block py-1.5 px-2 cursor-pointer transition-colors hover:bg-black/5 rounded-md"
                                 style={{ color: 'var(--sidebar-text)', opacity: 0.8 }}>
                                Installation
                            </div>
                        </li>
                        <li>
                            <div className="py-1.5 px-2 flex items-center justify-between cursor-pointer hover:bg-black/5 rounded-md"
                                 style={{ color: 'var(--sidebar-text)', opacity: 0.8 }}>
                                <span>Usage</span>
                                <ChevronRight size={14} className="opacity-50"/>
                            </div>
                        </li>
                    </ul>
                </nav>
            </aside>

            {/* [MAIN CONTENT] */}
            <div className="flex-1 flex flex-col relative overflow-y-auto transition-colors duration-300"
                style={{ backgroundColor: 'var(--main-bg)' }}>
                
                {/* Search Header */}
                <div className="px-8 py-4 flex items-center justify-between sticky top-0 z-10 border-b backdrop-blur-sm bg-opacity-90" 
                     style={{ 
                         backgroundColor: 'var(--main-bg)',
                         borderColor: 'var(--border-color)'
                     }}>
                    <div className="relative w-full max-w-md">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Search size={14} style={{ color: 'var(--text-muted)' }} />
                        </div>
                        <div className="block w-full pl-9 pr-3 py-1.5 border rounded-md text-sm"
                             style={{ 
                                 borderColor: 'var(--active-color)',
                                 backgroundColor: 'var(--card-bg)',
                                 color: 'var(--text-color)'
                             }}>
                            <span style={{ color: 'var(--text-muted)' }}>Search docs...</span>
                        </div>
                    </div>
                    <div className="flex items-center gap-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                        <span>GitHub</span><ExternalLink size={12} />
                    </div>
                </div>

                <main className="flex-1 px-8 py-10 max-w-3xl w-full mx-auto">
                    <nav className="text-xs mb-4 font-mono" style={{ color: 'var(--active-color)' }}>
                        Home
                    </nav>

                    <h1 className="text-3xl font-bold mb-6 tracking-tight" style={{ color: 'var(--text-color)' }}>
                        {blogTitle || 'Documentation'}
                    </h1>
                    
                    <p className="text-lg font-light mb-8 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                        {blogDescription || 'Welcome to the documentation. This theme is designed for documentation sites.'}
                    </p>

                    <div className="flex gap-3 mb-10">
                        <button className="px-5 py-2 rounded-md text-sm font-medium text-white shadow-sm"
                                style={{ backgroundColor: 'var(--active-color)' }}>
                            Get Started
                        </button>
                    </div>

                    <div className="p-4 mb-6 rounded-r-md border-l-4 text-sm leading-relaxed"
                        style={{ 
                            borderLeftColor: 'var(--active-color)',
                            backgroundColor: `${customTheme.active_color}10`, // Very light tint
                            color: 'var(--text-color)'
                        }}>
                        <div className="flex gap-2">
                            <AlertCircle size={16} style={{ color: 'var(--active-color)' }} />
                            <div>
                                <strong>Tip:</strong> You can customize this color using the "Brand Color" setting.
                            </div>
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );

    return (
        <div className="flex-1 bg-gray-200 p-4 h-full flex flex-col relative overflow-hidden">
            <ThemeStyles />

            {/* Browser Window Frame */}
            <div className="flex-1 bg-white rounded-xl shadow-2xl border border-gray-300 flex flex-col overflow-hidden preview-scope transition-all duration-300">
                {/* Browser Toolbar */}
                <div className="bg-gray-100 border-b border-gray-300 px-4 py-2 flex items-center gap-2 z-20">
                    <div className="flex gap-1.5">
                        <div className="w-3 h-3 rounded-full bg-red-400"></div>
                        <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
                        <div className="w-3 h-3 rounded-full bg-green-400"></div>
                    </div>
                    <div className="flex-1 bg-white border border-gray-200 rounded-md px-3 py-1 text-[10px] text-gray-500 text-center mx-4 truncate font-mono">
                        http://{customTheme.username || 'user'}.github.io
                    </div>
                </div>

                {/* Content Render */}
                {blogTemplate === 'docs' ? <DocsPreview /> : <ChirpyPreview />}
            </div>

            {/* Loading Overlay */}
            {isLoading && (
                <div className="absolute inset-0 bg-black/40 backdrop-blur-sm flex flex-col items-center justify-center text-white z-50 rounded-xl">
                    <div className="animate-spin rounded-full h-12 w-12 border-4 border-white border-t-transparent mb-4"></div>
                    <p className="text-lg font-semibold animate-pulse">Building your blog...</p>
                </div>
            )}
        </div>
    );
}