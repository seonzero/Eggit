import { useState, useEffect } from "react";
import { 
    GitBranch, Book, FolderOpen, RefreshCw, Edit, PenTool, Calendar, FileText, Sparkles, UploadCloud,
    Tag, Image as ImageIcon, Sliders, CheckSquare, PlusCircle 
} from "lucide-react";

export default function PostingSettings({
    // --- Global Props ---
    mode, setMode,
    isLoading, 

    // --- Data Lists ---
    blogList, sourceRepos, categories, existingPosts,

    // --- Selections ---
    selectedBlog, setSelectedBlog,
    targetRepo, setTargetRepo,
    
    category, setCategory,
    period, setPeriod,
    templateType, setTemplateType,

    // --- [New] Chirpy Metadata Props ---
    tags, setTags,                // string (comma separated)
    description, setDescription,  // string
    imageInfo, setImageInfo,      // { path: string, alt: string }
    options, setOptions,          // { math: bool, mermaid: bool, pin: bool }

    // --- AI Input ---
    userPrompt, setUserPrompt,

    // --- Actions ---
    onSelectPost, 
    onGenerate,
    onUpload,
    onAddImage // [New] 이미지 임시 추가 핸들러 (File -> BlobURL)
}) {
    // 블로그 변경 시 카테고리 초기화
    useEffect(() => {
        if (!selectedBlog) {
            setCategory("");
        }
    }, [selectedBlog, setCategory]);

    // 옵션 토글 핸들러
    const toggleOption = (key) => {
        setOptions(prev => ({ ...prev, [key]: !prev[key] }));
    };

    // [New] 헤더 이미지 파일 선택 핸들러
    const handleHeaderImageSelect = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // 1. 부모 컴포넌트 함수를 통해 Blob URL 생성 (서버 통신 X)
        const blobUrl = onAddImage(file);

        // 2. 상태 업데이트 (즉시 미리보기)
        setImageInfo({
            ...imageInfo,
            path: blobUrl,
            alt: file.name.split('.')[0] // 파일명을 기본 Alt 텍스트로 사용
        });
    };

    return (
        <div className="w-80 bg-white border-r border-gray-200 flex flex-col h-full shadow-lg z-10 font-sans">
            
            {/* Header: Mode Selection */}
            <div className="p-4 border-b border-gray-100 bg-gray-50">
                <div className="flex bg-gray-200 rounded-lg p-1">
                    <button
                        onClick={() => setMode('create')}
                        className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-bold transition-all ${
                            mode === 'create' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                        }`}
                        disabled={isLoading}
                    >
                        <PenTool size={14} /> New Post
                    </button>
                    <button
                        onClick={() => setMode('update')}
                        className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-bold transition-all ${
                            mode === 'update' ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                        }`}
                        disabled={isLoading}
                    >
                        <Edit size={14} /> Edit
                    </button>
                </div>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
                
                {/* 1. Target Blog (Common) */}
                <Section title="Target Blog" icon={Book} color="text-indigo-500">
                    <div className="relative">
                        <select
                            value={selectedBlog?.repo_name || ""}
                            onChange={(e) => {
                                const blog = blogList.find(b => b.repo_name === e.target.value);
                                setSelectedBlog(blog);
                            }}
                            className="w-full p-2.5 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-indigo-100 transition-all appearance-none"
                            disabled={isLoading}
                        >
                            <option value="">Select your blog...</option>
                            {blogList.map((blog) => (
                                <option key={blog.repo_name} value={blog.repo_name}>
                                    {blog.blog_title} ({blog.theme_type})
                                </option>
                            ))}
                        </select>
                        <div className="absolute right-3 top-3 pointer-events-none text-gray-400">
                            <Book size={14} />
                        </div>
                    </div>
                    
                    {/* Category Selection */}
                    {selectedBlog && (
                        <div className="mt-3 animate-fade-in">
                            <label className="text-xs font-bold text-gray-500 mb-1 block">Category</label>
                            <div className="relative">
                                <select
                                    value={category}
                                    onChange={(e) => setCategory(e.target.value)}
                                    className="w-full p-2 border border-gray-200 rounded-lg text-sm appearance-none"
                                    disabled={isLoading}
                                >
                                    {categories.length === 0 && <option>No categories found</option>}
                                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                                    <option value="__new__">+ New Category</option>
                                </select>
                                {isLoading && <RefreshCw size={14} className="absolute right-3 top-3 animate-spin text-gray-400"/>}
                            </div>
                            
                            {category === '__new__' && (
                                <input 
                                    type="text"
                                    placeholder="Enter category name"
                                    className="w-full mt-2 p-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-100"
                                    onBlur={(e) => setCategory(e.target.value)}
                                    disabled={isLoading}
                                />
                            )}
                        </div>
                    )}
                </Section>

                {/* 2. Create Mode Settings */}
                {mode === 'create' && (
                    <div className="space-y-6 animate-slide-in">
                        <Section title="Source Code" icon={GitBranch} color="text-green-500">
                             <select
                                value={targetRepo}
                                onChange={(e) => setTargetRepo(e.target.value)}
                                className="w-full p-2.5 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:bg-white"
                                disabled={isLoading}
                            >
                                <option value="">Select Source Repository</option>
                                {sourceRepos.map(repo => (
                                    <option key={repo.id} value={repo.full_name}>
                                        {repo.name}
                                    </option>
                                ))}
                            </select>
                        </Section>

                        <Section title="Analysis Period" icon={Calendar} color="text-orange-500">
                             <div className="grid grid-cols-3 gap-2">
                                {[1, 3, 7].map(d => (
                                    <button
                                        key={d}
                                        onClick={() => setPeriod(d)}
                                        disabled={isLoading}
                                        className={`py-2 text-xs font-bold rounded-lg border transition-all ${
                                            period === d 
                                            ? 'bg-orange-50 border-orange-200 text-orange-600' 
                                            : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'
                                        }`}
                                    >
                                        {d} Days
                                    </button>
                                ))}
                            </div>
                        </Section>

                        <Section title="Template" icon={FolderOpen} color="text-blue-500">
                             <div className="flex flex-col gap-2">
                                {[
                                    { id: 'tech_blog', label: 'Tech Blog (Chirpy)' },
                                    { id: 'docs', label: 'Documentation' }
                                ].map(t => (
                                    <label 
                                        key={t.id}
                                        className={`flex items-center gap-3 p-2.5 rounded-lg border cursor-pointer transition-all ${
                                            templateType === t.id 
                                            ? 'bg-blue-50 border-blue-200 ring-1 ring-blue-200' 
                                            : 'bg-white border-gray-200 hover:bg-gray-50'
                                        }`}
                                    >
                                        <input 
                                            type="radio" 
                                            name="template"
                                            checked={templateType === t.id}
                                            onChange={() => setTemplateType(t.id)}
                                            className="text-blue-600 focus:ring-blue-500"
                                            disabled={isLoading}
                                        />
                                        <span className="text-sm font-medium text-gray-700">{t.label}</span>
                                    </label>
                                ))}
                            </div>
                        </Section>

                        {/* [New] Chirpy Metadata Section - Tech Blog일 때만 노출 */}
                        {templateType === 'tech_blog' && (
                            <Section title="Post Metadata" icon={Sliders} color="text-pink-500">
                                
                                {/* Tags */}
                                <div className="mb-4">
                                    <div className="flex items-center gap-1.5 mb-1.5">
                                        <Tag size={12} className="text-gray-400"/>
                                        <span className="text-[10px] font-bold text-gray-500 uppercase">Tags</span>
                                    </div>
                                    <input 
                                        type="text" 
                                        value={tags}
                                        onChange={(e) => setTags(e.target.value)}
                                        placeholder="java, spring, backend (comma separated)"
                                        className="w-full p-2 border border-gray-200 rounded text-xs focus:ring-2 focus:ring-pink-100"
                                    />
                                </div>

                                {/* Options (Math, Mermaid, Pin) */}
                                <div className="grid grid-cols-3 gap-2 mb-4">
                                    {['Math', 'Mermaid', 'Pin'].map(opt => (
                                        <button
                                            key={opt}
                                            onClick={() => toggleOption(opt.toLowerCase())}
                                            className={`py-1.5 px-2 rounded text-[11px] font-bold border transition-colors flex items-center justify-center gap-1 ${
                                                options[opt.toLowerCase()]
                                                ? 'bg-pink-50 border-pink-200 text-pink-600'
                                                : 'bg-white border-gray-200 text-gray-400 hover:bg-gray-50'
                                            }`}
                                        >
                                            {options[opt.toLowerCase()] && <CheckSquare size={10} />}
                                            {opt}
                                        </button>
                                    ))}
                                </div>

                                {/* Image Settings (Improved) */}
                                <div className="space-y-2 mb-4 p-2 border border-gray-100 rounded bg-gray-50">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-1.5">
                                            <ImageIcon size={12} className="text-gray-400"/>
                                            <span className="text-[10px] font-bold text-gray-500 uppercase">Header Image</span>
                                        </div>
                                        
                                        {/* File Select Button */}
                                        <label className={`cursor-pointer text-[10px] text-blue-500 hover:underline flex items-center gap-1 ${!selectedBlog ? 'opacity-50 cursor-not-allowed' : ''}`}>
                                            <PlusCircle size={10} /> Select File
                                            <input 
                                                type="file" 
                                                className="hidden" 
                                                accept="image/*"
                                                onChange={handleHeaderImageSelect}
                                                disabled={!selectedBlog}
                                            />
                                        </label>
                                    </div>

                                    {/* Image Preview Area */}
                                    {imageInfo.path && (
                                        <div className="relative w-full h-24 bg-gray-100 rounded overflow-hidden border border-gray-200 group">
                                            <img 
                                                src={imageInfo.path} 
                                                alt="Header Preview" 
                                                className="w-full h-full object-cover"
                                            />
                                            {imageInfo.path.startsWith('blob:') && (
                                                <div className="absolute top-1 right-1 bg-black/50 text-white text-[9px] px-1.5 py-0.5 rounded backdrop-blur-sm">
                                                    Draft
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Path Input (ReadOnly if Blob) */}
                                    <input 
                                        type="text" 
                                        value={imageInfo.path}
                                        onChange={(e) => setImageInfo({...imageInfo, path: e.target.value})}
                                        placeholder="Image Path or URL"
                                        className={`w-full p-2 border border-gray-200 rounded text-xs focus:ring-2 focus:ring-pink-100 ${imageInfo.path.startsWith('blob:') ? 'text-gray-400 bg-gray-50' : ''}`}
                                        readOnly={imageInfo.path.startsWith('blob:')}
                                    />
                                    
                                    <input 
                                        type="text" 
                                        value={imageInfo.alt}
                                        onChange={(e) => setImageInfo({...imageInfo, alt: e.target.value})}
                                        placeholder="Alt Text"
                                        className="w-full p-2 border border-gray-200 rounded text-xs focus:ring-2 focus:ring-pink-100"
                                    />
                                </div>

                                {/* Description */}
                                <div>
                                    <span className="text-[10px] font-bold text-gray-500 uppercase mb-1.5 block">Description</span>
                                    <textarea 
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                        placeholder="Short summary for SEO..."
                                        rows={2}
                                        className="w-full p-2 border border-gray-200 rounded text-xs focus:ring-2 focus:ring-pink-100 resize-none"
                                    />
                                </div>
                            </Section>
                        )}

                        {/* AI Generation Trigger */}
                        <Section title="AI Actions" icon={Sparkles} color="text-purple-600">
                            <textarea 
                                value={userPrompt}
                                onChange={(e) => setUserPrompt(e.target.value)}
                                placeholder="Example: Focus on the JWT auth logic..."
                                className="w-full p-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-purple-100 min-h-[80px] resize-y mb-3"
                                disabled={isLoading}
                            />
                            
                            <div className="space-y-3">
                                {/* Generate Button */}
                                <button
                                    onClick={() => onGenerate()}
                                    disabled={isLoading || !targetRepo || !selectedBlog}
                                    className={`w-full py-3 rounded-lg text-sm font-bold text-white shadow-md flex items-center justify-center gap-2 transition-all ${
                                        isLoading || !targetRepo || !selectedBlog
                                        ? 'bg-gray-300 cursor-not-allowed'
                                        : 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 hover:shadow-lg transform active:scale-95'
                                    }`}
                                >
                                    {isLoading ? (
                                        <>
                                            <RefreshCw className="animate-spin" size={16} />
                                            Processing...
                                        </>
                                    ) : (
                                        <>
                                            <Sparkles size={16} />
                                            Generate Draft
                                        </>
                                    )}
                                </button>

                                {/* Publish Button */}
                                <button
                                    onClick={() => onUpload()}
                                    disabled={isLoading || !selectedBlog}
                                    className={`w-full py-3 rounded-lg text-sm font-bold text-white shadow-md flex items-center justify-center gap-2 transition-all ${
                                        isLoading || !selectedBlog
                                        ? 'bg-gray-300 cursor-not-allowed'
                                        : 'bg-teal-500 hover:bg-teal-600 hover:shadow-lg transform active:scale-95'
                                    }`}
                                >
                                    <UploadCloud size={16} />
                                    Publish to Blog
                                </button>
                            </div>
                        </Section>
                    </div>
                )}

                {/* 3. Update Mode List */}
                {mode === 'update' && (
                    <div className="space-y-6 animate-slide-in">
                        <Section title="Select Post" icon={FileText} color="text-purple-500">
                            {(!selectedBlog) ? (
                                <div className="text-center py-4 text-xs text-gray-400">Please select a blog first</div>
                            ) : (isLoading && existingPosts.length === 0) ? (
                                <div className="text-center py-4 text-xs text-gray-400 flex flex-col items-center gap-2">
                                    <RefreshCw className="animate-spin" size={16}/> Loading...
                                </div>
                            ) : (
                                <div className="max-h-[400px] overflow-y-auto -mx-2 px-2 space-y-1 custom-scrollbar">
                                    {existingPosts.length === 0 ? (
                                        <div className="text-center py-4 text-xs text-gray-400">No posts found.</div>
                                    ) : (
                                        existingPosts.map(post => (
                                            <button
                                                key={post.path}
                                                onClick={() => onSelectPost(post)}
                                                className="w-full text-left p-2.5 hover:bg-purple-50 rounded-lg group transition-colors border border-transparent hover:border-purple-100"
                                                disabled={isLoading}
                                            >
                                                <div className="text-sm font-medium text-gray-800 group-hover:text-purple-700 truncate">{post.title}</div>
                                                <div className="flex items-center justify-between mt-1">
                                                    <span className="text-[10px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">{post.category}</span>
                                                    <span className="text-[10px] text-gray-400">{post.date}</span>
                                                </div>
                                            </button>
                                        ))
                                    )}
                                </div>
                            )}
                        </Section>

                        {/* Update Button */}
                        <div className="pt-4 border-t border-gray-100">
                             <button
                                onClick={() => onUpload()}
                                disabled={isLoading || !selectedBlog}
                                className={`w-full py-3 rounded-lg text-sm font-bold text-white shadow-md flex items-center justify-center gap-2 transition-all ${
                                    isLoading || !selectedBlog
                                    ? 'bg-gray-300 cursor-not-allowed'
                                    : 'bg-teal-500 hover:bg-teal-600 hover:shadow-lg transform active:scale-95'
                                }`}
                            >
                                <UploadCloud size={16} />
                                Update Post
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

// Section 컴포넌트
const Section = ({ title, icon: Icon, color, children }) => (
    <div>
        <h4 className={`text-xs font-bold uppercase tracking-wider mb-3 flex items-center gap-1.5 ${color}`}>
            <Icon size={14} /> {title}
        </h4>
        {children}
    </div>
);