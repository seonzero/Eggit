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

    // 템플릿 변경 시 기본 테마 색상 리셋
    useEffect(() => {
        if (blogTemplate === 'docs') {
            fetchRepos();
            // [Docs 기본값]
            setCustomTheme(prev => ({
                ...prev,
                main_bg: "#ffffff",
                sidebar_bg: "#f5f6fa",
                sidebar_active_color: "#7253ed", // Just the Docs Purple
                // Docs는 텍스트/카드 색상 사용 안함 (기본값 유지)
            }));
        } else {
            // [Tech 기본값]
            setCustomTheme(prev => ({
                ...prev,
                main_bg: "#f0f8ff",
                sidebar_bg: "#2c3e50",
                sidebar_active_color: "#00d2d3"
            }));
        }
    }, [blogTemplate, fetchRepos, setCustomTheme]);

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

    // 폰트 옵션
    const fontOptions = [
        { label: "Noto Sans KR (Standard)", family: "'Noto Sans KR', sans-serif", url: "https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;700&display=swap" },
        { label: "Nanum Gothic (Friendly)", family: "'Nanum Gothic', sans-serif", url: "https://fonts.googleapis.com/css2?family=Nanum+Gothic:wght@400;700;800&display=swap" },
        { label: "Nanum Myeongjo (Classic)", family: "'Nanum Myeongjo', serif", url: "https://fonts.googleapis.com/css2?family=Nanum+Myeongjo:wght@400;700&display=swap" },
    ];

    return (
        <div className="w-96 bg-gray-50 p-6 flex flex-col gap-6 h-full overflow-y-auto border-r border-gray-200 scrollbar-hide">
            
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
                                <select onChange={handleRepoSelect} className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-sm" defaultValue="">
                                    <option value="" disabled>{isRepoLoading ? "Loading..." : "Select a repository"}</option>
                                    {!isRepoLoading && repos.map((repo) => (<option key={repo.id} value={repo.full_name}>{repo.name}</option>))}
                                </select>
                                <button onClick={() => fetchRepos()} className="absolute right-2 top-2.5 text-gray-400 hover:text-blue-500" disabled={isRepoLoading}><RefreshCw size={16} /></button>
                            </div>
                        </div>
                    ) : (
                        <div className="px-3 py-2 bg-gray-100 border border-gray-300 rounded-lg text-gray-500 text-sm mb-4">🔗 {username}.github.io <span className="text-xs ml-2 text-blue-500">(Auto-generated)</span></div>
                    )}

                    <div>
                        <label className="block text-sm font-semibold mb-1 text-gray-700">Project Name <span className="text-red-500">*</span></label>
                        <input type="text" value={blogTitle} onChange={(e) => setBlogTitle(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg" />
                    </div>
                    
                    {blogTemplate === 'tech' && (
                        <div>
                            <label className="block text-sm font-semibold mb-1 text-gray-700">Tagline</label>
                            <input type="text" value={blogTagline} onChange={(e) => setBlogTagline(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg" />
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-semibold mb-1 text-gray-700">Description</label>
                        <textarea value={blogDescription} onChange={(e) => setBlogDescription(e.target.value)} rows={2} className="w-full px-3 py-2 border border-gray-300 rounded-lg resize-none" />
                    </div>

                    {/* Theme Customization */}
                    <div className="border-t border-gray-100 mt-4 pt-4">
                        <h4 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
                            <Palette size={16} /> Theme Customization
                        </h4>
                        
                        {/* 폰트 선택 공통 */}
                        <div className="mb-4">
                            <label className="block text-xs font-semibold text-gray-600 mb-1">Font Style</label>
                            <select 
                                className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md"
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

                        {blogTemplate === 'docs' ? (
                            // [Docs 전용] 심플한 3개 설정
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-xs font-semibold text-gray-600 mb-1">Main Background</label>
                                    <div className="flex items-center gap-2">
                                        <input type="color" value={customTheme.main_bg} onChange={(e) => handleThemeChange('main_bg', e.target.value)} className="w-8 h-8 rounded cursor-pointer border-0 p-0" />
                                        <span className="text-xs text-gray-500">{customTheme.main_bg}</span>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-gray-600 mb-1">Sidebar Background</label>
                                    <div className="flex items-center gap-2">
                                        <input type="color" value={customTheme.sidebar_bg} onChange={(e) => handleThemeChange('sidebar_bg', e.target.value)} className="w-8 h-8 rounded cursor-pointer border-0 p-0" />
                                        <span className="text-xs text-gray-500">{customTheme.sidebar_bg}</span>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-gray-600 mb-1">Theme Accent Color</label>
                                    <div className="flex items-center gap-2">
                                        <input type="color" value={customTheme.sidebar_active_color} onChange={(e) => handleThemeChange('sidebar_active_color', e.target.value)} className="w-8 h-8 rounded cursor-pointer border-0 p-0" />
                                        <span className="text-xs text-gray-500">Links & Active</span>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            // [Tech 전용] 상세 설정 (Card Bg 등 포함)
                            <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-[10px] font-semibold text-gray-500 mb-1">Sidebar Bg</label>
                                        <input type="color" className="w-full h-8 cursor-pointer rounded" value={customTheme.sidebar_bg} onChange={(e) => handleThemeChange('sidebar_bg', e.target.value)} />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-semibold text-gray-500 mb-1">Main Bg</label>
                                        <input type="color" className="w-full h-8 cursor-pointer rounded" value={customTheme.main_bg} onChange={(e) => handleThemeChange('main_bg', e.target.value)} />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-semibold text-gray-500 mb-1">Card Bg</label>
                                        <input type="color" className="w-full h-8 cursor-pointer rounded" value={customTheme.card_bg} onChange={(e) => handleThemeChange('card_bg', e.target.value)} />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-semibold text-gray-500 mb-1">Accent</label>
                                        <input type="color" className="w-full h-8 cursor-pointer rounded" value={customTheme.sidebar_active_color} onChange={(e) => handleThemeChange('sidebar_active_color', e.target.value)} />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Author Info (Tech Only) */}
                    {blogTemplate === 'tech' && (
                        <div className="border-t border-gray-100 mt-4 pt-4">
                            <p className="text-xs font-bold text-gray-400 uppercase mb-3">Author Info</p>
                            <input type="text" value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="Display Name" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mb-2" />
                            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                        </div>
                    )}
                </div>

                <div className="mt-8">
                    <button onClick={onDeploy} disabled={isLoading || !blogTitle} className={`w-full py-3 px-4 rounded-xl font-bold text-white shadow-lg transition-all ${isLoading ? 'bg-gray-400' : 'bg-gradient-to-r from-blue-600 to-indigo-600'}`}>
                        {isLoading ? 'Creating...' : '🚀 Create Blog'}
                    </button>
                </div>
            </div>
        </div>
    );
}