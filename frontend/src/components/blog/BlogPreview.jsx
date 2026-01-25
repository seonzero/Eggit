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
    blogTemplate = 'tech' // 'tech' or 'docs'
}) {
    
    // [ThemeStyles] 사용자가 설정한 테마 값을 CSS 변수로 변환
    const ThemeStyles = () => (
        <style>
            {`
                @import url('${customTheme.font_import_url}');

                .preview-scope {
                    font-family: ${customTheme.font_family_base};
                    
                    /* 공통 변수 */
                    --main-bg: ${customTheme.main_bg};
                    --sidebar-bg: ${customTheme.sidebar_bg};
                    --sidebar-text: ${customTheme.sidebar_text}; 
                    --accent-color: ${customTheme.sidebar_active_color}; /* JtD 포인트 컬러 */
                    
                    /* Tech(Chirpy) 전용 */
                    --text-color: ${customTheme.text_color};
                    --heading-color: ${customTheme.heading_color};
                    --card-bg: ${customTheme.card_bg};
                    --link-color: ${customTheme.link_color || '#007bff'};
                }

                /* Scrollbar 숨기기 */
                .scrollbar-hide::-webkit-scrollbar { display: none; }
                .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
            `}
        </style>
    );

    // =========================================================================
    // 1. CHIRPY (TECH BLOG) PREVIEW
    // =========================================================================
    const ChirpyPreview = () => (
        <div className="flex flex-1 overflow-hidden relative">
            {/* Sidebar */}
            <aside className="w-64 flex-shrink-0 flex flex-col justify-between p-6 transition-colors duration-300 z-10 relative"
                style={{ backgroundColor: 'var(--sidebar-bg)', color: 'var(--sidebar-text)' }}>
                
                <header className="flex flex-col items-end text-right mb-6">
                    <div className="w-20 h-20 rounded-full bg-white/20 mb-4 overflow-hidden border-4 border-white/10 shadow-inner flex items-center justify-center mx-auto md:mx-0 md:ml-auto">
                        <span className="text-3xl">🐱</span>
                    </div>
                    <h2 className="text-xl font-bold mb-1 break-words w-full" style={{color: 'var(--sidebar-text)'}}>
                        {blogTitle || 'Blog Title'}
                    </h2>
                    <p className="text-xs italic opacity-70" style={{color: 'var(--sidebar-text)'}}>
                        {blogDescription || 'Your awesome tagline'}
                    </p>
                </header>

                <nav className="flex-grow w-full mt-4">
                    <ul className="space-y-3">
                        <li className="flex items-center justify-end gap-3 text-sm font-medium cursor-pointer" style={{color: 'var(--accent-color)'}}>
                            <span>HOME</span><Home size={16}/>
                        </li>
                        {['CATEGORIES', 'TAGS', 'ARCHIVES', 'ABOUT'].map((item, idx) => (
                            <li key={idx} className="flex items-center justify-end gap-3 text-sm font-medium cursor-pointer opacity-80 hover:opacity-100" style={{color: 'var(--sidebar-text)'}}>
                                <span>{item}</span>
                                {idx === 0 ? <List size={16}/> : idx === 1 ? <Tag size={16}/> : idx === 2 ? <Archive size={16}/> : <Info size={16}/>}
                            </li>
                        ))}
                    </ul>
                </nav>

                <div className="flex justify-end gap-4 mt-auto pt-4 opacity-70" style={{color: 'var(--sidebar-text)'}}>
                    <Github size={18} /><Mail size={18} /><Rss size={18} />
                </div>
            </aside>

            {/* Main Wrapper */}
            <div className="flex-1 flex flex-col relative overflow-y-auto scrollbar-hide transition-colors duration-300"
                style={{ backgroundColor: 'var(--main-bg)', color: 'var(--text-color)' }}>
                
                <header className="h-16 px-6 flex items-center justify-between sticky top-0 z-10" style={{backgroundColor: 'var(--main-bg)'}}>
                    <nav className="text-sm opacity-60 flex gap-2"><span>Home</span></nav>
                    <div className="flex items-center gap-4 text-gray-400">
                        <div className="hidden sm:flex items-center gap-2 bg-black/5 px-2 py-1 rounded-full text-xs w-32 border border-transparent">
                            <Search size={12} /><span>Search...</span>
                        </div>
                    </div>
                </header>

                <main className="flex-1 px-4 sm:px-8 py-6 max-w-4xl mx-auto w-full space-y-4">
                    <article className="p-5 flex flex-col md:flex-row gap-4 transition-colors duration-300 rounded-xl shadow-sm"
                        style={{ backgroundColor: 'var(--card-bg)' }}>
                        <div className="flex-1 flex flex-col">
                            <h1 className="text-xl sm:text-2xl font-bold mb-3 cursor-pointer hover:underline" style={{color: 'var(--heading-color)'}}>
                                Welcome to Jekyll!
                            </h1>
                            <div className="text-sm leading-relaxed mb-3 line-clamp-3 opacity-80">
                                Welcome to your new Jekyll site! You can edit this line in _config.yml. It will appear in your document head meta.
                            </div>
                            <div className="mt-auto flex items-center text-xs text-gray-400 gap-4 pt-2">
                                <div className="flex items-center gap-1.5"><Calendar size={12}/><span>Jan 25, 2026</span></div>
                                <div className="flex items-center gap-1.5"><FolderOpen size={12}/><span>Blogging</span></div>
                            </div>
                        </div>
                    </article>
                </main>

                <footer className="py-6 text-center text-xs text-gray-400 opacity-70">
                    <p>© 2026 {blogTitle || 'Author'}. Some rights reserved.</p>
                </footer>
            </div>
        </div>
    );

    // =========================================================================
    // 2. JUST THE DOCS PREVIEW (HTML Structure Based)
    // =========================================================================
    const DocsPreview = () => (
        <div className="flex flex-1 overflow-hidden relative font-sans text-gray-800">
            
            {/* [SIDE BAR] - Left Navigation */}
            <aside className="w-64 flex-shrink-0 flex flex-col border-r border-gray-200/50 transition-colors duration-300 overflow-y-auto z-20"
                style={{ backgroundColor: 'var(--sidebar-bg)' }}>
                
                {/* Site Header (Logo) */}
                <div className="p-6 pb-4">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold leading-tight" style={{ color: 'var(--sidebar-text)' }}>
                            {blogTitle || 'Just the Docs'}
                        </h2>
                        {/* Mobile Menu Toggle (Mock) */}
                        <button className="md:hidden text-gray-500">
                            <Menu size={20} />
                        </button>
                    </div>
                </div>

                {/* Nav List (Text Based, No Icons) */}
                <nav className="flex-1 px-4 pb-6 text-sm">
                    <ul className="space-y-0.5">
                        {/* Active Item */}
                        <li>
                            <div className="block py-1.5 px-2 font-semibold rounded-sm transition-colors"
                                 style={{ 
                                     color: 'var(--accent-color)', // 포인트 컬러
                                     backgroundColor: 'rgba(0,0,0,0.03)' // Active bg hint
                                 }}>
                                Home
                            </div>
                        </li>
                        
                        <li>
                            <div className="block py-1.5 px-2 text-gray-600 hover:text-blue-600 cursor-pointer transition-colors"
                                 style={{ color: 'var(--sidebar-text)', opacity: 0.8 }}>
                                Configuration
                            </div>
                        </li>
                        
                        {/* Tree Item */}
                        <li>
                            <div className="py-1.5 px-2 text-gray-600 flex items-center justify-between cursor-pointer group"
                                 style={{ color: 'var(--sidebar-text)', opacity: 0.8 }}>
                                <span>UI Components</span>
                                <ChevronRight size={14} className="opacity-50 group-hover:opacity-100"/>
                            </div>
                            {/* Submenu */}
                            <ul className="pl-4 border-l border-gray-200 ml-2 mt-1 mb-1 space-y-1">
                                <li className="py-1 px-2 text-gray-500 hover:text-gray-900 cursor-pointer">Typography</li>
                                <li className="py-1 px-2 text-gray-500 hover:text-gray-900 cursor-pointer">Buttons</li>
                            </ul>
                        </li>

                        <li>
                            <div className="block py-1.5 px-2 text-gray-600 hover:text-blue-600 cursor-pointer"
                                 style={{ color: 'var(--sidebar-text)', opacity: 0.8 }}>
                                Utilities
                            </div>
                        </li>
                    </ul>
                </nav>

                {/* Sidebar Footer */}
                <div className="mt-auto p-6 text-[10px] text-gray-400 border-t border-gray-200/50">
                    <p>This site uses <span className="underline">Just the Docs</span>.</p>
                </div>
            </aside>

            {/* [MAIN WRAPPER] - Right Content Area */}
            <div className="flex-1 flex flex-col relative overflow-y-auto transition-colors duration-300"
                style={{ backgroundColor: 'var(--main-bg)' }}>
                
                {/* [Main Header] - Search Bar Area (Sticky Top) */}
                <div className="px-4 py-3 md:px-8 md:py-4 flex items-center justify-between sticky top-0 z-10 border-b border-gray-200/30 backdrop-blur-sm bg-opacity-90" 
                     style={{ backgroundColor: 'var(--main-bg)' }}>
                    
                    {/* Search Input (JtD Style: Simple Box) */}
                    <div className="relative w-full max-w-lg">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Search size={15} className="text-gray-400" />
                        </div>
                        <div className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-[4px] leading-5 bg-white text-gray-900 placeholder-gray-500 focus:outline-none text-sm transition duration-150 ease-in-out"
                             style={{ 
                                 boxShadow: `0 0 0 1px var(--accent-color) inset`, // Focus color simulation
                                 borderColor: 'var(--accent-color)'
                             }}>
                            <span className="text-gray-400">Search docs...</span>
                        </div>
                    </div>

                    {/* Aux Nav (Github Link) */}
                    <div className="hidden md:flex items-center ml-4 text-xs font-medium text-gray-500 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 cursor-pointer hover:text-blue-600 transition-colors">
                            <span>Just the Docs on GitHub</span>
                            <ExternalLink size={12} />
                        </div>
                    </div>
                </div>

                {/* [Main Content] - No Cards, Flat Layout */}
                <main className="flex-1 px-4 md:px-8 py-8 max-w-[900px] w-full mx-auto">
                    
                    {/* Breadcrumb */}
                    <nav className="text-xs text-blue-600 mb-4 font-mono" style={{ color: 'var(--accent-color)' }}>
                        Home
                    </nav>

                    <h1 className="text-3xl md:text-4xl font-normal mb-6 text-gray-900 tracking-tight">
                        {blogTitle || 'Focus on writing good documentation'}
                    </h1>
                    
                    <p className="text-lg font-light text-gray-600 mb-6 leading-relaxed">
                        {blogDescription || 'Just the Docs is a responsive Jekyll theme with built-in search that is easily customizable and hosted on GitHub Pages.'}
                    </p>

                    {/* Action Buttons (Primary Button uses Accent Color) */}
                    <div className="flex flex-wrap gap-3 mb-10">
                        <button className="px-5 py-2.5 rounded-[4px] text-sm font-medium text-white shadow-sm transition-opacity hover:opacity-90"
                                style={{ backgroundColor: 'var(--accent-color)' }}>
                            Get started now
                        </button>
                        <button className="px-5 py-2.5 rounded-[4px] text-sm font-medium bg-transparent border hover:bg-gray-50 transition-colors"
                                style={{ color: 'var(--accent-color)', borderColor: 'var(--accent-color)' }}>
                            View on GitHub
                        </button>
                    </div>

                    <hr className="border-gray-200 mb-8" />

                    {/* JtD Callout (Warning/Note Box) */}
                    <blockquote className="p-4 mb-6 rounded-r-md border-l-4 bg-gray-50 text-gray-700 text-sm leading-relaxed"
                        style={{ borderLeftColor: 'var(--accent-color)' }}>
                        <div className="flex gap-2">
                            <AlertCircle size={16} style={{ color: 'var(--accent-color)' }} />
                            <div>
                                <strong>Note:</strong> This website describes the functionality of the <code className="text-xs bg-gray-200 px-1 py-0.5 rounded border border-gray-300">main</code> branch.
                            </div>
                        </div>
                    </blockquote>

                    <p className="text-gray-700 leading-7 mb-4">
                        Just the Docs is a theme for <a href="#" className="underline decoration-1 underline-offset-2 hover:decoration-2" style={{color: 'var(--accent-color)'}}>Jekyll</a>, a static site generator. 
                        You can write your web page source files in <a href="#" className="underline decoration-1 underline-offset-2 hover:decoration-2" style={{color: 'var(--accent-color)'}}>Markdown</a>.
                    </p>

                    <h2 className="text-2xl font-semibold mt-10 mb-4 text-gray-800 flex group cursor-pointer border-b border-gray-100 pb-2">
                        Getting Started
                        <a href="#" className="ml-2 text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity">#</a>
                    </h2>

                    <p className="text-gray-700 leading-7">
                        The <a href="#" className="underline decoration-1 underline-offset-2" style={{color: 'var(--accent-color)'}}>Just the Docs Template</a> provides the simplest way to create a new website.
                    </p>

                </main>

                <footer className="px-8 py-8 mt-12 text-xs text-gray-500 border-t border-gray-200 text-center md:text-left">
                    <p>Copyright © 2017-2026. Just the Docs.</p>
                    <p className="mt-1">Distributed by Eggit.</p>
                </footer>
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
                    <div className="flex-1 bg-white border border-gray-200 rounded px-3 py-1 text-[10px] text-gray-500 text-center mx-4 truncate font-mono">
                        http://localhost:4000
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