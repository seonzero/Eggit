import { 
    GitBranch, Book, FolderOpen, RefreshCw, Edit, PenTool, Calendar, FileText, Sparkles, UploadCloud,
    Tag, Image as ImageIcon, CheckSquare, PlusCircle 
} from "lucide-react";

export default function PostingSettings({
    // --- Global ---
    mode, setMode, isLoading, 

    // --- Data Lists ---
    blogList, categories, posts, sourceRepos,

    // --- Selections ---
    selectedBlog, setSelectedBlog,
    selectedCategory, setSelectedCategory,

    // --- Create Mode Inputs ---
    targetRepo, setTargetRepo,
    period, setPeriod,
    templateType, setTemplateType,
    userPrompt, setUserPrompt,

    // --- Metadata Inputs ---
    tags, setTags,
    description, setDescription,
    imageInfo, setImageInfo,
    options, setOptions,

    // --- Actions ---
    onSelectPost, onGenerate, onUpload, onAddImage
}) {
    
    // 테마 라벨 헬퍼
    const getThemeLabel = (theme) => theme === 'docs' ? 'Docs Site' : 'Tech Blog';

    // 옵션 토글
    const toggleOption = (key) => setOptions(prev => ({ ...prev, [key]: !prev[key] }));

    // 이미지 선택
    const handleHeaderImageSelect = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const blobUrl = onAddImage(file);
        setImageInfo({ ...imageInfo, path: blobUrl, alt: file.name.split('.')[0] });
    };

    return (
        <div className="w-80 bg-white border-r border-gray-200 flex flex-col h-full shadow-lg z-10 font-sans">
            
            {/* 1. Header: Mode Switch */}
            <div className="p-4 border-b border-gray-100 bg-gray-50">
                <div className="flex bg-gray-200 rounded-lg p-1">
                    <button
                        onClick={() => setMode('create')}
                        disabled={isLoading}
                        className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-bold transition-all ${
                            mode === 'create' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                        }`}
                    >
                        <PenTool size={14} /> New
                    </button>
                    <button
                        onClick={() => setMode('update')}
                        disabled={isLoading}
                        className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-bold transition-all ${
                            mode === 'update' ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                        }`}
                    >
                        <Edit size={14} /> Edit
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
                
                {/* 2. Step 1: Select Blog (Always Visible) */}
                <Section title="1. Select Blog" icon={Book} color="text-indigo-500">
                    <select
                        value={selectedBlog?.repo_name || ""}
                        onChange={(e) => setSelectedBlog(blogList.find(b => b.repo_name === e.target.value))}
                        disabled={isLoading}
                        className="w-full p-2.5 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                    >
                        <option value="">Choose a blog...</option>
                        {blogList.map((blog) => (
                            <option key={blog.repo_name} value={blog.repo_name}>
                                {blog.blog_title} ({getThemeLabel(blog.theme_type)})
                            </option>
                        ))}
                    </select>
                </Section>

                {/* 3. Step 2: Select Category (Requires Blog) */}
                {selectedBlog && (
                    <div className="animate-fade-in">
                        <Section title="2. Select Category" icon={FolderOpen} color="text-blue-500">
                            <select
                                value={selectedCategory}
                                onChange={(e) => setSelectedCategory(e.target.value)}
                                disabled={isLoading}
                                className="w-full p-2.5 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:bg-white"
                            >
                                <option value="">Select Category...</option>
                                {categories.map(c => <option key={c} value={c}>{c}</option>)}
                                {mode === 'create' && <option value="__new__">+ New Category</option>}
                            </select>

                            {mode === 'create' && selectedCategory === '__new__' && (
                                <input 
                                    type="text" 
                                    placeholder="Enter new category name"
                                    className="w-full mt-2 p-2 border border-gray-200 rounded-lg text-sm"
                                    onBlur={(e) => setSelectedCategory(e.target.value)}
                                />
                            )}
                        </Section>
                    </div>
                )}

                {/* 4. Step 3 (Update Mode): Select Post */}
                {mode === 'update' && selectedBlog && selectedCategory && selectedCategory !== '__new__' && (
                    <div className="animate-fade-in">
                        <Section title="3. Select Post" icon={FileText} color="text-purple-500">
                            {isLoading ? (
                                <div className="text-center py-4 text-gray-400 text-xs flex items-center justify-center gap-2">
                                    <RefreshCw className="animate-spin" size={14}/> Loading files...
                                </div>
                            ) : posts.length === 0 ? (
                                <div className="text-center py-4 text-gray-400 text-xs border border-dashed rounded">
                                    No posts found.
                                </div>
                            ) : (
                                <div className="space-y-1 max-h-[300px] overflow-y-auto">
                                    {posts.map(post => (
                                        <button
                                            key={post.path}
                                            onClick={() => onSelectPost(post)}
                                            className="w-full text-left p-2 hover:bg-purple-50 rounded text-sm flex items-center gap-2 truncate group transition-colors"
                                        >
                                            <FileText size={12} className="text-gray-400 group-hover:text-purple-500"/>
                                            <span className="truncate flex-1">{post.title}</span>
                                            <span className="text-[10px] text-gray-300">{post.date}</span>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </Section>
                    </div>
                )}

                {/* 5. Create Mode Settings (Only visible in Create Mode & Blog Selected) */}
                {mode === 'create' && selectedBlog && (
                    <div className="animate-slide-in space-y-6 pt-4 border-t border-gray-100">
                        
                        {/* Source Repo & Period */}
                        <Section title="Configuration" icon={GitBranch} color="text-green-500">
                            <select
                                value={targetRepo}
                                onChange={(e) => setTargetRepo(e.target.value)}
                                className="w-full p-2 mb-2 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:bg-white"
                            >
                                <option value="">Select Source Repository</option>
                                {sourceRepos.map(repo => <option key={repo.id} value={repo.full_name}>{repo.name}</option>)}
                            </select>
                            
                            <div className="grid grid-cols-3 gap-2">
                                {[1, 3, 7].map(d => (
                                    <button
                                        key={d}
                                        onClick={() => setPeriod(d)}
                                        className={`py-1.5 text-xs font-bold rounded border ${
                                            period === d ? 'bg-green-50 border-green-200 text-green-600' : 'bg-white border-gray-200 text-gray-500'
                                        }`}
                                    >
                                        {d} Days
                                    </button>
                                ))}
                            </div>
                        </Section>

                        {/* Metadata Inputs (Tags, Image, Options) */}
                        {templateType === 'tech_blog' && (
                            <Section title="Metadata" icon={Tag} color="text-pink-500">
                                <input 
                                    type="text" 
                                    value={tags} 
                                    onChange={(e) => setTags(e.target.value)} 
                                    placeholder="Tags (comma separated)"
                                    className="w-full p-2 mb-2 border border-gray-200 rounded text-xs"
                                />
                                
                                <div className="grid grid-cols-3 gap-2 mb-2">
                                    {['Math', 'Mermaid', 'Pin'].map(opt => (
                                        <button
                                            key={opt}
                                            onClick={() => toggleOption(opt.toLowerCase())}
                                            className={`py-1 rounded text-[10px] font-bold border flex items-center justify-center gap-1 ${
                                                options[opt.toLowerCase()] ? 'bg-pink-50 border-pink-200 text-pink-600' : 'bg-white border-gray-200 text-gray-400'
                                            }`}
                                        >
                                            {options[opt.toLowerCase()] && <CheckSquare size={10} />} {opt}
                                        </button>
                                    ))}
                                </div>

                                <div className="flex items-center gap-2 p-2 border border-gray-200 rounded bg-gray-50">
                                    <label className="cursor-pointer text-[10px] text-blue-500 flex items-center gap-1 hover:underline">
                                        <PlusCircle size={10} /> Header Img
                                        <input type="file" className="hidden" accept="image/*" onChange={handleHeaderImageSelect} />
                                    </label>
                                    {imageInfo.path && <span className="text-[10px] text-gray-500 truncate flex-1">{imageInfo.alt || "Selected"}</span>}
                                </div>
                            </Section>
                        )}

                        {/* AI Generate Action */}
                        <Section title="AI Generate" icon={Sparkles} color="text-purple-600">
                            <textarea 
                                value={userPrompt}
                                onChange={(e) => setUserPrompt(e.target.value)}
                                placeholder="Instructions for AI..."
                                className="w-full p-2 border border-gray-200 rounded text-sm mb-2 min-h-[60px]"
                            />
                            <button
                                onClick={onGenerate}
                                disabled={isLoading || !targetRepo}
                                className="w-full py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded font-bold text-sm shadow-sm hover:shadow-md disabled:opacity-50"
                            >
                                {isLoading ? 'Processing...' : 'Generate Draft'}
                            </button>
                        </Section>
                    </div>
                )}

                {/* Upload Button (Always Visible at bottom if ready) */}
                <div className="pt-4 mt-4 border-t border-gray-100">
                    <button
                        onClick={onUpload}
                        disabled={isLoading || !selectedBlog}
                        className="w-full py-3 bg-teal-500 text-white rounded-lg font-bold text-sm shadow-md hover:bg-teal-600 flex items-center justify-center gap-2 disabled:bg-gray-300 disabled:cursor-not-allowed"
                    >
                        <UploadCloud size={16} />
                        {mode === 'create' ? 'Publish Post' : 'Update Post'}
                    </button>
                </div>

            </div>
        </div>
    );
}

const Section = ({ title, icon: Icon, color, children }) => (
    <div className="mb-4">
        <h4 className={`text-xs font-bold uppercase tracking-wider mb-2 flex items-center gap-1.5 ${color}`}>
            <Icon size={14} /> {title}
        </h4>
        {children}
    </div>
);