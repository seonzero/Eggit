import { useEffect } from 'react';
import useRepoStore from '../../store/useRepoStore';
import { RefreshCw, Palette } from 'lucide-react';

export default function BlogCreationSettings({
    repositoryName,
    setRepositoryName,
    blogTemplate,
    setBlogTemplate,
    nickname,
    setNickname,
    blogTitle,
    setBlogTitle,
    blogDescription,
    setBlogDescription,
    blogTagline,
    setBlogTagline,
    email,
    setEmail,
    username,
    customTheme,
    setCustomTheme,
    onDeploy,
    isLoading
}) {
    const { repos, fetchRepos, isLoading: isRepoLoading } = useRepoStore();

    // [개선] 자식 컴포넌트에서는 레포지토리 데이터 로드만 담당 (색상 프리셋은 부모에서 처리)
    useEffect(() => {
        if (blogTemplate === 'docs') {
            fetchRepos();
        }
    }, [blogTemplate, fetchRepos]);

    const handleRepoSelect = (e) => {
        const selectedFullName = e.target.value;
        if (!selectedFullName) return;
        setRepositoryName(selectedFullName);
        const selectedRepo = repos.find(r => r.full_name === selectedFullName);
        if (selectedRepo) {
            if (!blogTitle) setBlogTitle(selectedRepo.name);
            if (!blogDescription && selectedRepo.description) {
                setBlogDescription(selectedRepo.description);
            }
        }
    };

    const handleThemeChange = (key, value) => {
        setCustomTheme(prev => ({ ...prev, [key]: value }));
    };

    const fontOptions = [
        { label: "Noto Sans KR (Standard)", family: "'Noto Sans KR', sans-serif", url: "https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;700&display=swap" },
        { label: "Nanum Gothic (Friendly)", family: "'Nanum Gothic', sans-serif", url: "https://fonts.googleapis.com/css2?family=Nanum+Gothic:wght@400;700;800&display=swap" },
        { label: "Nanum Myeongjo (Classic)", family: "'Nanum Myeongjo', serif", url: "https://fonts.googleapis.com/css2?family=Nanum+Myeongjo:wght@400;700&display=swap" },
    ];

    return (
        <div className="w-96 bg-gray-50 p-6 flex flex-col gap-6 h-full overflow-y-auto border-r border-gray-200 scrollbar-hide font-sans">
            
            {/* 1. Template Selection */}
            <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-200">
                <h3 className="font-bold text-lg mb-4 text-gray-800 flex items-center gap-2">
                    🛠 Blog Template
                </h3>
                <div className="space-y-3">
                    <label className={`flex items-start gap-3 cursor-pointer p-3 rounded-lg border transition-all ${blogTemplate === 'tech' ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500' : 'hover:bg-gray-50 border-gray-200'}`}>
                        <input type="radio" name="template" value="tech" checked={blogTemplate === 'tech'} onChange={(e) => setBlogTemplate(e.target.value)} className="mt-1 w-4 h-4 text-blue-600 focus:ring-blue-500" />
                        <div><span className="font-medium text-gray-900 block">Personal Tech Blog</span><span className="text-xs text-gray-500">Chirpy Theme • Main Blog</span></div>
                    </label>
                    <label className={`flex items-start gap-3 cursor-pointer p-3 rounded-lg border transition-all ${blogTemplate === 'docs' ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500' : 'hover:bg-gray-50 border-gray-200'}`}>
                        <input type="radio" name="template" value="docs" checked={blogTemplate === 'docs'} onChange={(e) => { setBlogTemplate(e.target.value); setRepositoryName(""); }} className="mt-1 w-4 h-4 text-blue-600 focus:ring-blue-500" />
                        <div><span className="font-medium text-gray-900 block">Project Docs</span><span className="text-xs text-gray-500">Just-the-docs • Sub Blog</span></div>
                    </label>
                </div>
            </div>

            {/* 2. Settings Form */}
            <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-200 flex-1">
                <h3 className="font-bold text-lg mb-4 text-gray-800">
                    {blogTemplate === 'tech' ? 'Tech Blog Settings' : 'Documentation Settings'}
                </h3>

                <div className="space-y-4">
                    {/* Repository Select (Docs Only) */}
                    {blogTemplate === 'docs' ? (
                        <div>
                            <label className="block text-sm font-semibold mb-1 text-gray-700">Target Repository</label>
                            <div className="relative">
                                <select onChange={handleRepoSelect} value={repositoryName} className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-sm" defaultValue="">
                                    <option value="" disabled>{isRepoLoading ? "Loading..." : "Select a repository"}</option>
                                    {!isRepoLoading && repos.map((repo) => (<option key={repo.id} value={repo.full_name}>{repo.name}</option>))}
                                </select>
                                <button onClick={() => fetchRepos()} className="absolute right-2 top-2.5 text-gray-400 hover:text-blue-500" disabled={isRepoLoading}><RefreshCw size={16} className={isRepoLoading ? "animate-spin" : ""} /></button>
                            </div>
                        </div>
                    ) : (
                        <div className="px-3 py-2 bg-gray-100 border border-gray-300 rounded-lg text-gray-500 text-sm mb-4">🔗 {username}.github.io <span className="text-xs ml-2 text-blue-500">(Auto-generated)</span></div>
                    )}

                    <div>
                        <label className="block text-sm font-semibold mb-1 text-gray-700">Project Name <span className="text-red-500">*</span></label>
                        <input type="text" value={blogTitle} onChange={(e) => setBlogTitle(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-blue-500 outline-none" />
                    </div>
                    
                    {blogTemplate === 'tech' && (
                        <div>
                            <label className="block text-sm font-semibold mb-1 text-gray-700">Tagline</label>
                            <input type="text" value={blogTagline} onChange={(e) => setBlogTagline(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-blue-500 outline-none" />
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-semibold mb-1 text-gray-700">Description</label>
                        <textarea value={blogDescription} onChange={(e) => setBlogDescription(e.target.value)} rows={2} className="w-full px-3 py-2 border border-gray-300 rounded-lg resize-none focus:ring-1 focus:ring-blue-500 outline-none" />
                    </div>

                    {/* Theme Customization */}
                    <div className="border-t border-gray-100 mt-4 pt-4">
                        <h4 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
                            <Palette size={16} /> Theme Customization
                        </h4>
                        
                        <div className="mb-4">
                            <label className="block text-xs font-semibold text-gray-600 mb-1">Font Style</label>
                            <select 
                                className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md bg-white"
                                value={customTheme.font_family_base}
                                onChange={(e) => {
                                    const selected = fontOptions.find(f => f.family === e.target.value);
                                    if (selected) {
                                        handleThemeChange('font_family_base', selected.family);
                                        handleThemeChange('font_import_url', selected.url);
                                    }
                                }}
                            >
                                {fontOptions.map((f, i) => (
                                    <option key={i} value={f.family}>{f.label}</option>
                                ))}
                            </select>
                        </div>

                        {/* Color Selection 분기 처리 */}
                        {blogTemplate === 'docs' ? (
                            /* [Docs] 3개 핵심 컬러 모드 */
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-[10px] font-semibold text-gray-500 mb-1 uppercase tracking-wider">사이드바 배경</label>
                                    <div className="flex items-center gap-3">
                                        <input type="color" className="w-10 h-10 cursor-pointer rounded border-0 p-0 overflow-hidden" value={customTheme.sidebar_bg} onChange={(e) => handleThemeChange('sidebar_bg', e.target.value)} />
                                        <span className="text-xs font-mono text-gray-400 uppercase">{customTheme.sidebar_bg}</span>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-semibold text-gray-500 mb-1 uppercase tracking-wider">메인 배경</label>
                                    <div className="flex items-center gap-3">
                                        <input type="color" className="w-10 h-10 cursor-pointer rounded border-0 p-0 overflow-hidden" value={customTheme.main_bg} onChange={(e) => handleThemeChange('main_bg', e.target.value)} />
                                        <span className="text-xs font-mono text-gray-400 uppercase">{customTheme.main_bg}</span>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-semibold text-gray-500 mb-1 uppercase tracking-wider">링크 및 강조 색상</label>
                                    <div className="flex items-center gap-3">
                                        <input type="color" className="w-10 h-10 cursor-pointer rounded border-0 p-0 overflow-hidden" value={customTheme.active_color} onChange={(e) => handleThemeChange('active_color', e.target.value)} />
                                        <span className="text-xs font-mono text-gray-400 uppercase">{customTheme.active_color}</span>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            /* [Tech] 5개 핵심 컬러 모드 */
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-[10px] font-semibold text-gray-500 mb-1">Main BG</label>
                                    <div className="flex items-center gap-2">
                                        <input type="color" className="w-8 h-8 cursor-pointer rounded border-0 p-0" value={customTheme.main_bg} onChange={(e) => handleThemeChange('main_bg', e.target.value)} />
                                        <span className="text-[10px] text-gray-400 uppercase shrink-0">{customTheme.main_bg}</span>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-semibold text-gray-500 mb-1">Sidebar BG</label>
                                    <div className="flex items-center gap-2">
                                        <input type="color" className="w-8 h-8 cursor-pointer rounded border-0 p-0" value={customTheme.sidebar_bg} onChange={(e) => handleThemeChange('sidebar_bg', e.target.value)} />
                                        <span className="text-[10px] text-gray-400 uppercase shrink-0">{customTheme.sidebar_bg}</span>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-semibold text-gray-500 mb-1">Sidebar Text</label>
                                    <div className="flex items-center gap-2">
                                        <input type="color" className="w-8 h-8 cursor-pointer rounded border-0 p-0" value={customTheme.sidebar_text} onChange={(e) => handleThemeChange('sidebar_text', e.target.value)} />
                                        <span className="text-[10px] text-gray-400 uppercase shrink-0">{customTheme.sidebar_text}</span>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-semibold text-gray-500 mb-1">Active Point</label>
                                    <div className="flex items-center gap-2">
                                        <input type="color" className="w-8 h-8 cursor-pointer rounded border-0 p-0" value={customTheme.active_color} onChange={(e) => handleThemeChange('active_color', e.target.value)} />
                                        <span className="text-[10px] text-gray-400 uppercase shrink-0">{customTheme.active_color}</span>
                                    </div>
                                </div>
                                <div className="col-span-2">
                                    <label className="block text-[10px] font-semibold text-gray-500 mb-1">Card BG</label>
                                    <div className="flex items-center gap-2">
                                        <input type="color" className="w-8 h-8 cursor-pointer rounded border-0 p-0" value={customTheme.card_bg} onChange={(e) => handleThemeChange('card_bg', e.target.value)} />
                                        <span className="text-[10px] text-gray-400 uppercase shrink-0">{customTheme.card_bg}</span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Author Info (Tech Only) */}
                    {blogTemplate === 'tech' && (
                        <div className="border-t border-gray-100 mt-4 pt-4">
                            <p className="text-xs font-bold text-gray-400 uppercase mb-3">Author Info</p>
                            <input type="text" value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="Display Name" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mb-2 focus:ring-1 focus:ring-blue-500 outline-none" />
                            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-1 focus:ring-blue-500 outline-none" />
                        </div>
                    )}
                </div>

                <div className="mt-8">
                    <button 
                        onClick={onDeploy} 
                        disabled={isLoading || !blogTitle} 
                        className={`w-full py-3 px-4 rounded-xl font-bold text-white shadow-lg transition-all ${isLoading ? 'bg-gray-400' : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:scale-[1.02] active:scale-[0.98]'}`}
                    >
                        {isLoading ? 'Creating...' : '🚀 Create Blog'}
                    </button>
                </div>
            </div>
        </div>
    );
}