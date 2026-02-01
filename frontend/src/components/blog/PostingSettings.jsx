import { 
    GitBranch, Book, RefreshCw, Edit, PenTool, FileText, Sparkles, UploadCloud,
    Tag, Layers, Search, ArrowUp, ArrowDown, Save, X, List, 
    ChevronRight, ChevronDown, Home, FilePlus, Plus, CheckSquare, Folder, Check, Code,
    Image as ImageIcon, Hash, Pin, Monitor, LayoutTemplate
} from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import axios from "axios";

// ============================================================================
// [Sub-Component] Source Tree Selector (AI 추천 결과물 표시용)
// ============================================================================
const SourceTreeSelector = ({ sourceFiles, selectedFiles, onToggle }) => {
    const tree = useMemo(() => {
        if (!sourceFiles) return {};
        const root = {};
        sourceFiles.forEach(file => {
            const parts = file.path.split('/');
            let current = root;
            parts.forEach((part, idx) => {
                if (!current[part]) {
                    current[part] = {
                        name: part,
                        path: parts.slice(0, idx + 1).join('/'),
                        children: {},
                        isFile: idx === parts.length - 1,
                        recommended: file.recommended, 
                        score: file.score
                    };
                }
                current = current[part].children;
            });
        });
        return root;
    }, [sourceFiles]);

    const renderNode = (nodes, depth = 0) => {
        return Object.values(nodes).map(node => (
            <div key={node.path} className="select-none">
                <div className={`flex items-center gap-2 py-1 px-2 hover:bg-purple-50 rounded ${depth > 0 ? 'ml-3' : ''}`}>
                    {node.isFile ? (
                        <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                            <input 
                                type="checkbox" 
                                checked={selectedFiles.includes(node.path)} 
                                onChange={() => onToggle(node.path)}
                                className="w-3 h-3 accent-purple-600 rounded cursor-pointer"
                            />
                            <FileText size={12} className={node.recommended ? "text-purple-600" : "text-gray-400"}/>
                            <span className={`text-[11px] truncate ${node.recommended ? 'font-bold text-purple-700' : 'text-gray-600'}`}>
                                {node.name}
                            </span>
                            {node.recommended && (
                                <span className="text-[8px] bg-purple-600 text-white px-1.5 rounded-full flex items-center gap-0.5 ml-auto flex-shrink-0 shadow-sm">
                                    <Check size={8} strokeWidth={4}/> AI Pick
                                </span>
                            )}
                        </label>
                    ) : (
                        <div className="flex items-center gap-1 text-gray-400">
                            <Folder size={12} className="fill-gray-100"/>
                            <span className="text-[11px] font-bold text-gray-500">{node.name}</span>
                        </div>
                    )}
                </div>
                {!node.isFile && <div className="border-l border-gray-100 ml-2">{renderNode(node.children, depth + 1)}</div>}
            </div>
        ));
    };

    return (
        <div className="border-2 border-purple-100 rounded-lg max-h-64 overflow-y-auto bg-white p-2 custom-scrollbar shadow-inner mt-2">
            {sourceFiles && sourceFiles.length > 0 ? renderNode(tree) : (
                <div className="text-center py-6 text-gray-400 text-xs italic">
                    AI 분석 결과가 여기에 표시됩니다.
                </div>
            )}
        </div>
    );
};

// ============================================================================
// [Utility] Tree Builder
// ============================================================================
const buildTree = (posts) => {
    if (!posts) return { home: null, folders: [], files: [] };
    const root = { home: null, folders: [], files: [] };
    const folderMap = {};
    const normalize = (name) => name ? String(name).trim() : "";

    const getOrCreateFolder = (pathStr) => {
        const parts = pathStr.split('/').map(normalize).filter(Boolean);
        let currentLevel = root.folders;
        let currentPath = "";
        let folderNode = null;
        parts.forEach((part) => {
            currentPath = currentPath ? `${currentPath}/${part}` : part;
            if (!folderMap[currentPath]) {
                const newFolder = { title: part, path: `__virtual__/${currentPath}`, category: currentPath, type: 'folder', children: [], is_virtual: true, nav_order: 999 };
                folderMap[currentPath] = newFolder;
                currentLevel.push(newFolder);
            }
            folderNode = folderMap[currentPath];
            currentLevel = folderNode.children;
        });
        return folderNode;
    };
    posts.forEach(p => {
        if (p.path === 'index.md') { root.home = p; return; }
        const isFolderDef = p.is_index || p.path.endsWith('/index.md');
        if (isFolderDef && p.category && p.category !== 'Home') {
            const folderNode = getOrCreateFolder(p.category);
            if (folderNode) { folderNode.is_virtual = false; Object.assign(folderNode, p); folderNode.type = 'folder'; }
        }
    });
    posts.forEach(p => {
        if (p.path === 'index.md' || (p.is_index && p.category !== 'Home')) return;
        if (!p.category || p.category === 'Home' || p.category === 'Uncategorized') { root.files.push({ ...p, type: 'file' }); return; }
        const targetFolder = getOrCreateFolder(p.category);
        if (targetFolder) targetFolder.children.push({ ...p, type: 'file' });
        else root.files.push({ ...p, type: 'file' });
    });
    const sortNodes = (nodes) => {
        nodes.sort((a, b) => (a.nav_order ?? 999) - (b.nav_order ?? 999) || (a.title || "").localeCompare(b.title || ""));
        nodes.forEach(node => { if (node.children?.length) sortNodes(node.children); });
    };
    sortNodes(root.folders); sortNodes(root.files);
    return root;
};

// ============================================================================
// [Shared] Docs Tree Node
// ============================================================================
const DocsTreeNode = ({ node, isReordering, onSelect, onMove, isSelected, level = 0 }) => {
    const [isOpen, setIsOpen] = useState(false);
    const isFolder = node.type === 'folder';
    const paddingLeft = `${level * 12 + 8}px`;

    return (
        <div>
            <div 
                onClick={() => isFolder ? setIsOpen(!isOpen) : onSelect(node)}
                className={`flex items-center gap-2 py-2 px-3 my-0.5 rounded-lg cursor-pointer transition-all border
                    ${isSelected 
                        ? 'bg-purple-600 border-purple-700 text-white shadow-md z-10 scale-[1.02] font-bold' 
                        : 'border-transparent hover:bg-gray-100 text-gray-700'}
                    ${isReordering ? 'opacity-80 cursor-move' : ''}
                `}
                style={{ paddingLeft }}
            >
                <div className="flex-shrink-0 w-4 flex justify-center">
                    {isReordering ? (
                        <div className="flex flex-col -space-y-1 text-gray-400">
                            <button onClick={(e) => { e.stopPropagation(); onMove(node, -1); }} className="hover:text-purple-600 p-0.5"><ArrowUp size={8}/></button>
                            <button onClick={(e) => { e.stopPropagation(); onMove(node, 1); }} className="hover:text-purple-600 p-0.5"><ArrowDown size={8}/></button>
                        </div>
                    ) : (
                        <div className={isSelected ? 'text-white' : 'text-gray-400'}>
                            {isFolder ? (isOpen ? <ChevronDown size={14}/> : <ChevronRight size={14}/>) : <FileText size={14}/>}
                        </div>
                    )}
                </div>
                <span className="text-sm truncate flex-1">{node.title}</span>
            </div>
            {isFolder && isOpen && (
                <div className="border-l-2 border-gray-100 ml-4 animate-fade-in">
                    {node.children.map(child => <DocsTreeNode key={child.path} node={child} isReordering={isReordering} onSelect={onSelect} onMove={onMove} isSelected={isSelected === child.path} level={level + 1} />)}
                </div>
            )}
        </div>
    );
};

// ============================================================================
// [Main] Docs Settings (Docs Mode) - Korean Localized
// ============================================================================
const DocsSettings = (props) => {
    const { 
        blogList, selectedBlog, setSelectedBlog, posts, categories, 
        mode, setMode, onSelectPost, onGenerate, onUpload, isLoading, 
        postTitle, setPostTitle, selectedCategory, setSelectedCategory, userPrompt, setUserPrompt 
    } = props;
    
    const API_URL = import.meta.env.VITE_API_URL;
    
    const [docsTree, setDocsTree] = useState({ home: null, folders: [], files: [] });
    const [activeDocPath, setActiveDocPath] = useState(null);
    const [panelState, setPanelState] = useState('idle'); 
    const [isReordering, setIsReordering] = useState(false);
    
    const [isCustomCategory, setIsCustomCategory] = useState(false);
    const [newCategory, setNewCategory] = useState("");

    const [isScanning, setIsScanning] = useState(false);
    const [sourceFiles, setSourceFiles] = useState([]); 
    const [selectedRefs, setSelectedRefs] = useState([]); 

    useEffect(() => {
        if (posts) setDocsTree(buildTree(posts));
    }, [posts]);

    const handleSelectDoc = (node) => {
        setActiveDocPath(node.path);
        setMode('update');
        setPostTitle(node.title);
        if(node.category) setSelectedCategory(node.category);
        onSelectPost(node); 
        setPanelState('idle'); 
        setSourceFiles([]); 
        setSelectedRefs([]);
    };

    const handleScan = async () => {
        const title = mode === 'create' ? postTitle : activeDocPath?.split('/').pop().replace('.md','');
        
        if (!title) return alert("문서 제목을 먼저 확정해주세요.");
        if (!selectedBlog) return alert("Docs 사이트가 선택되지 않았습니다.");

        setIsScanning(true);
        setPanelState('scan');

        try {
            const token = localStorage.getItem('access_token');
            const targetCat = mode === 'create' ? (isCustomCategory ? newCategory : selectedCategory) : selectedCategory;
            const safeBranch = selectedBlog.default_branch === 'gh-pages' ? 'main' : selectedBlog.default_branch;

            const payload = {
                repo_name: selectedBlog.repo_name, 
                branch: safeBranch, 
                doc_path: activeDocPath || `docs/${targetCat || 'General'}/${title}.md`,
                doc_title: title,
                doc_context: userPrompt || "" 
            };

            const res = await axios.post(`${API_URL}/blog/docs/recommend-sources`, payload, { 
                headers: { Authorization: `Bearer ${token}` } 
            });
            
            const results = res.data.recommendations || [];
            setSourceFiles(results);
            const aiPicks = results.filter(f => f.recommended).map(f => f.path);
            setSelectedRefs(aiPicks);

        } catch (e) { 
            alert("스캔 실패: " + (e.response?.data?.detail || e.message)); 
            setPanelState('idle');
        } finally { 
            setIsScanning(false); 
        }
    };

    const handleSourceToggle = (path) => {
        setSelectedRefs(prev => {
            if (prev.includes(path)) return prev.filter(p => p !== path);
            if (prev.length >= 5) {
                alert("최대 5개의 파일만 선택할 수 있습니다.");
                return prev;
            }
            return [...prev, path];
        });
    };

    const handleGenerateContent = () => {
        if (!selectedRefs.length) return alert("AI가 참고할 파일을 최소 1개 이상 선택해주세요.");
        if (!selectedBlog) return alert("레포지토리가 선택되지 않았습니다.");
        
        const targetCat = mode === 'create' ? (isCustomCategory ? newCategory : selectedCategory) : selectedCategory;
        const targetTitle = mode === 'create' ? postTitle : activeDocPath?.split('/').pop().replace('.md','');
        const docPath = activeDocPath || `docs/${targetCat || 'General'}/${targetTitle}.md`;
        
        const safeBranch = selectedBlog.default_branch === 'gh-pages' ? 'main' : selectedBlog.default_branch;

        const payload = {
            repo_name: selectedBlog.repo_name, 
            branch: safeBranch,
            doc_path: docPath, 
            reference_files: selectedRefs, 
            user_prompt: userPrompt,
            type: 'docs_copilot',          
            source_repo: selectedBlog.repo_name, 
            blog_repo: selectedBlog.repo_name    
        };
        onGenerate(payload);
    };

    const handleSaveOrder = async () => {
        const token = localStorage.getItem('access_token');
        const updateGroups = [];
        const traverse = (nodes) => {
            const paths = nodes.map(n => n.path).filter(p => !p.startsWith("__virtual__"));
            if (paths.length > 1) updateGroups.push(paths);
            nodes.forEach(n => { if (n.children?.length) traverse(n.children); });
        };
        traverse([...docsTree.folders, ...docsTree.files]);
        try {
            for (const paths of updateGroups) {
                await axios.post(`${API_URL}/blog/reorder`, {
                    repo_name: selectedBlog.repo_name, branch: selectedBlog.default_branch, ordered_paths: paths
                }, { headers: { Authorization: `Bearer ${token}` } });
            }
            alert("순서가 저장되었습니다!"); setIsReordering(false);
        } catch (e) { alert("저장 실패."); }
    };

    const handleCategoryChange = (e) => {
        if(e.target.value === '__new__') { setIsCustomCategory(true); setNewCategory(""); setSelectedCategory(""); }
        else { setIsCustomCategory(false); setSelectedCategory(e.target.value); }
    };

    return (
        <div className="flex flex-col h-full bg-white">
            <div className="p-4 border-b space-y-3">
                <Section title="문서 사이트 (Docs)" icon={Book} color="text-purple-600">
                    <select value={selectedBlog?.repo_name || ""} onChange={(e) => setSelectedBlog(blogList.find(b => b.repo_name === e.target.value))} className="w-full p-2 border rounded-lg text-sm bg-gray-50 outline-none">
                        <option value="">문서 저장소를 선택하세요...</option>
                        {blogList.filter(b => b.theme_type === 'docs').map(b => <option key={b.repo_name} value={b.repo_name}>{b.blog_title}</option>)}
                    </select>
                </Section>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-4">
                {selectedBlog && (
                    <>
                        <div className="bg-purple-50 rounded-xl p-4 border border-purple-100 shadow-sm transition-all">
                            {panelState === 'create' ? (
                                <div className="space-y-3 animate-fade-in">
                                    <div className="flex justify-between items-center">
                                        <span className="text-xs font-bold text-purple-700">새 문서 만들기</span>
                                        <X size={14} className="cursor-pointer text-gray-400 hover:text-gray-600" onClick={()=>setPanelState('idle')}/>
                                    </div>
                                    <div className="flex gap-2">
                                        <select value={isCustomCategory ? '__new__' : selectedCategory} onChange={handleCategoryChange} className="flex-1 p-2 border rounded text-xs">
                                            <option value="">(최상위)</option>
                                            {categories.map(c => <option key={c} value={c}>{c}</option>)}
                                            <option value="__new__">+ 새 폴더</option>
                                        </select>
                                        {isCustomCategory && <input type="text" placeholder="폴더 이름" className="flex-1 p-2 border rounded text-xs" onChange={(e)=>setNewCategory(e.target.value)}/>}
                                    </div>
                                    <input type="text" value={postTitle} onChange={(e)=>setPostTitle(e.target.value)} placeholder="문서 제목 (예: API 가이드)" className="w-full p-2 border rounded text-xs font-bold focus:ring-2 focus:ring-purple-400 outline-none"/>
                                    
                                    <button onClick={handleScan} disabled={!postTitle} className="w-full py-2 bg-purple-600 text-white rounded text-xs font-bold hover:bg-purple-700 disabled:opacity-50 shadow-sm">
                                        AI 분석 시작
                                    </button>
                                </div>
                            ) 
                            : panelState === 'scan' ? (
                                <div className="space-y-3 animate-fade-in">
                                    <div className="flex justify-between items-center">
                                        <span className="text-xs font-bold text-purple-700 flex items-center gap-1"><Sparkles size={12}/> AI 참고 소스</span>
                                        <X size={14} className="cursor-pointer text-gray-400 hover:text-gray-600" onClick={()=>setPanelState('idle')}/>
                                    </div>
                                    
                                    {isScanning ? (
                                        <div className="py-10 text-center text-xs text-purple-400 font-medium"><RefreshCw size={20} className="animate-spin mx-auto mb-2"/>소스 코드 분석 중...</div>
                                    ) : (
                                        <>
                                            <div className="flex justify-between items-center text-[10px] text-gray-500">
                                                <span>AI 추천 파일: <b>{selectedRefs.length}</b></span>
                                                <span className={selectedRefs.length>=5?"text-red-500 font-bold":"text-blue-500"}>{selectedRefs.length}/5</span>
                                            </div>
                                            
                                            <SourceTreeSelector 
                                                sourceFiles={sourceFiles} 
                                                selectedFiles={selectedRefs} 
                                                onToggle={handleSourceToggle} 
                                            />
                                            
                                            <textarea value={userPrompt} onChange={(e)=>setUserPrompt(e.target.value)} placeholder="AI에게 추가로 요청할 사항..." className="w-full p-2 border rounded text-xs min-h-[50px] outline-none bg-white" />
                                            <button onClick={handleGenerateContent} className="w-full py-2 bg-purple-600 text-white rounded text-xs font-bold shadow-md hover:bg-purple-700">
                                                내용 생성하기
                                            </button>
                                        </>
                                    )}
                                </div>
                            ) 
                            : (
                                <div className="flex gap-2">
                                    <button onClick={()=>{setPanelState('create'); setMode('create'); setActiveDocPath(null); setPostTitle("");}} className="flex-1 py-3 bg-white border border-purple-200 text-purple-600 rounded-lg text-xs font-bold flex items-center justify-center gap-2 hover:bg-purple-100 transition-all shadow-sm">
                                        <Plus size={16}/> 새 문서
                                    </button>
                                    {mode === 'update' && activeDocPath && (
                                        <button onClick={handleScan} className="flex-1 py-3 bg-purple-600 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-2 shadow-lg hover:bg-purple-700 transition-all animate-pulse-subtle">
                                            <Sparkles size={16}/> AI 자동완성
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="space-y-2">
                            <div className="flex justify-between items-center px-1">
                                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">문서 구조 (Structure)</span>
                                <button onClick={() => isReordering ? handleSaveOrder() : setIsReordering(true)} className="text-gray-400 hover:text-purple-600">
                                    {isReordering ? <Save size={14} className="text-blue-600"/> : <List size={14}/>}
                                </button>
                            </div>
                            <div className="pb-10">
                                {docsTree.home && <DocsTreeNode node={docsTree.home} onSelect={handleSelectDoc} isSelected={activeDocPath === docsTree.home.path}/>}
                                <div className="border-t my-2 opacity-50"></div>
                                {docsTree.folders.map(f => <DocsTreeNode key={f.path} node={f} isReordering={isReordering} onSelect={handleSelectDoc} onMove={()=>{}} isSelected={activeDocPath === f.path}/>)}
                                {docsTree.files.map(f => <DocsTreeNode key={f.path} node={f} isReordering={isReordering} onSelect={handleSelectDoc} onMove={()=>{}} isSelected={activeDocPath === f.path}/>)}
                            </div>
                        </div>
                    </>
                )}
            </div>

            <div className="p-4 border-t bg-gray-50">
                <button onClick={onUpload} disabled={isLoading || !selectedBlog} className="w-full py-3 bg-gray-900 text-white rounded-xl font-bold text-sm shadow-xl hover:bg-black disabled:bg-gray-300">
                    <UploadCloud size={18} className="inline mr-2"/>
                    {mode === 'create' ? '발행 및 업로드' : '변경사항 저장'}
                </button>
            </div>
        </div>
    );
};

// ============================================================================
// [Updated] Tech Settings (Chirpy Theme) - UI Refined & Localized
// ============================================================================
const TechSettings = (props) => {
    const { 
        blogList, selectedBlog, setSelectedBlog, sourceRepos, targetRepo, setTargetRepo, 
        onGenerate, onUpload, isLoading, mode, setMode, 
        // Metadata Props
        tags, setTags, 
        imageInfo, setImageInfo, 
        options, setOptions, 
        selectedCategory, setSelectedCategory,
        postTitle, setPostTitle,
        onAddImage, 
        categories, posts, onSelectPost
    } = props;

    const [techTree, setTechTree] = useState({ home: null, folders: [], files: [] });
    const [activePath, setActivePath] = useState(null);

    // 카테고리 분리 (Main / Sub)
    const [mainCat, subCat] = (selectedCategory || "").split("/");
    
    // 고유 메인 카테고리 추출
    const mainCategories = useMemo(() => {
        const unique = new Set(categories.map(c => c.split('/')[0]));
        return Array.from(unique).filter(Boolean);
    }, [categories]);

    useEffect(() => { if (posts) setTechTree(buildTree(posts)); }, [posts]);

    // --- Handlers ---
    const handleMainCatChange = (e) => {
        const val = e.target.value;
        if (val === "__new__") {
            setSelectedCategory("");
        } else {
            setSelectedCategory(val + (subCat ? `/${subCat}` : ""));
        }
    };

    const handleSubCatChange = (e) => {
        const val = e.target.value;
        const currentMain = mainCat || "Uncategorized";
        setSelectedCategory(val ? `${currentMain}/${val}` : currentMain);
    };

    const toggleOption = (key) => {
        setOptions(prev => ({ ...prev, [key]: !prev[key] }));
    };

    const handleImageSelect = (e) => {
        const file = e.target.files[0];
        if (file && onAddImage) {
            const blobUrl = onAddImage(file); 
            setImageInfo({ path: blobUrl, alt: file.name });
        }
    };

    return (
        <div className="flex flex-col h-full bg-white">
            {/* 1. 블로그 선택 */}
            <div className="p-4 border-b space-y-3">
                <Section title="기술 블로그 (Chirpy)" icon={GitBranch} color="text-teal-600">
                    <select value={selectedBlog?.repo_name || ""} onChange={(e) => setSelectedBlog(blogList.find(b => b.repo_name === e.target.value))} className="w-full p-2 border rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-teal-100">
                        <option value="">블로그를 선택하세요...</option>
                        {blogList.filter(b => b.theme_type !== 'docs').map((blog) => (<option key={blog.repo_name} value={blog.repo_name}>{blog.blog_title}</option>))}
                    </select>
                </Section>
                
                {selectedBlog && (
                    <div className="flex bg-teal-50 rounded-lg p-1 border border-teal-100">
                        <button onClick={() => setMode('create')} className={`flex-1 py-1.5 rounded-md text-xs font-bold transition-all ${mode === 'create' ? 'bg-white text-teal-600 shadow-sm' : 'text-teal-400 hover:text-teal-600'}`}>새 글 작성</button>
                        <button onClick={() => setMode('update')} className={`flex-1 py-1.5 rounded-md text-xs font-bold transition-all ${mode === 'update' ? 'bg-white text-teal-600 shadow-sm' : 'text-teal-400 hover:text-teal-600'}`}>기존 글 수정</button>
                    </div>
                )}
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-3">
                {mode === 'create' ? (
                    <div className="space-y-5 animate-fade-in">
                        
                        {/* 2. 포스트 설정 (Metadata) */}
                        <div className="space-y-3">
                            <h4 className="text-[10px] font-black uppercase tracking-widest text-gray-400 flex items-center gap-1">
                                <PenTool size={12}/> 포스트 설정
                            </h4>
                            
                            {/* 제목 */}
                            <input 
                                type="text" 
                                value={postTitle} 
                                onChange={(e)=>setPostTitle(e.target.value)} 
                                placeholder="제목을 입력하세요" 
                                className="w-full p-2.5 border rounded-lg text-sm font-medium outline-none focus:border-teal-500 transition-colors"
                            />

                            {/* 카테고리 (상위 / 하위) */}
                            <div className="flex gap-2">
                                <div className="flex-1">
                                    <select 
                                        value={mainCat || ""} 
                                        onChange={handleMainCatChange} 
                                        className="w-full p-2 border rounded-lg text-xs bg-gray-50 outline-none focus:border-teal-500"
                                    >
                                        <option value="">(상위 카테고리)</option>
                                        {mainCategories.map(c => <option key={c} value={c}>{c}</option>)}
                                        <option value="Uncategorized">미분류</option>
                                    </select>
                                </div>
                                <div className="flex-1">
                                    <input 
                                        type="text" 
                                        value={subCat || ""} 
                                        onChange={handleSubCatChange} 
                                        placeholder="하위 카테고리 (선택)" 
                                        className="w-full p-2 border rounded-lg text-xs outline-none focus:border-teal-500"
                                    />
                                </div>
                            </div>

                            {/* 태그 */}
                            <div className="relative">
                                <Hash size={14} className="absolute left-2.5 top-2.5 text-gray-400"/>
                                <input 
                                    type="text" 
                                    value={tags} 
                                    onChange={(e)=>setTags(e.target.value)} 
                                    placeholder="태그 입력 (쉼표로 구분)..." 
                                    className="w-full pl-8 p-2 border rounded-lg text-xs outline-none focus:border-teal-500"
                                />
                            </div>
                        </div>

                        {/* 3. 옵션 토글 */}
                        <div className="space-y-2">
                            <h4 className="text-[10px] font-black uppercase tracking-widest text-gray-400">옵션 (Options)</h4>
                            <div className="flex gap-2">
                                {[
                                    { key: 'math', label: '수식(Math)' },
                                    { key: 'mermaid', label: '차트(Mermaid)' },
                                    { key: 'pin', label: '상단 고정', icon: Pin }
                                ].map((opt) => (
                                    <button 
                                        key={opt.key}
                                        onClick={() => toggleOption(opt.key)}
                                        className={`flex-1 py-2 px-1 rounded-lg text-[10px] font-bold border transition-all flex flex-col items-center gap-1
                                            ${options[opt.key] 
                                                ? 'bg-teal-50 border-teal-200 text-teal-700 shadow-sm' 
                                                : 'bg-white border-gray-200 text-gray-400 hover:bg-gray-50'}`}
                                    >
                                        {opt.icon && <opt.icon size={10} className={options[opt.key] ? "fill-teal-600" : ""}/>}
                                        {opt.label}
                                        <div className={`w-6 h-3 rounded-full relative transition-colors ${options[opt.key] ? 'bg-teal-500' : 'bg-gray-200'}`}>
                                            <div className={`absolute top-0.5 w-2 h-2 rounded-full bg-white transition-transform ${options[opt.key] ? 'left-3.5' : 'left-0.5'}`}/>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* 4. 썸네일 업로드 */}
                        <div className="space-y-2">
                            <h4 className="text-[10px] font-black uppercase tracking-widest text-gray-400 flex items-center gap-1">
                                <ImageIcon size={12}/> 썸네일 (Thumbnail)
                            </h4>
                            <label className="block w-full border-2 border-dashed border-gray-200 rounded-xl p-3 hover:bg-gray-50 hover:border-teal-300 transition-all cursor-pointer group">
                                <input type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />
                                {imageInfo.path ? (
                                    <div className="relative">
                                        <img src={imageInfo.path} alt="Thumbnail" className="w-full h-24 object-cover rounded-md shadow-sm"/>
                                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-md">
                                            <p className="text-white text-xs font-bold">이미지 변경</p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="text-center py-4">
                                        <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-2 text-gray-400 group-hover:text-teal-500 group-hover:bg-teal-50 transition-colors">
                                            <UploadCloud size={16}/>
                                        </div>
                                        <p className="text-[10px] text-gray-400">클릭하여 대표 이미지 업로드</p>
                                    </div>
                                )}
                            </label>
                        </div>

                        <div className="border-t border-dashed border-gray-200 my-2"></div>

                        {/* 5. AI 자동 생성 (선택 사항) */}
                        <Section title="AI 초안 생성 (선택)" icon={Sparkles} color="text-purple-600">
                            <div className="bg-purple-50 p-3 rounded-xl space-y-2 border border-purple-100">
                                <select value={targetRepo} onChange={(e)=>setTargetRepo(e.target.value)} className="w-full p-2 border rounded-lg text-xs bg-white">
                                    <option value="">소스 코드 저장소 선택...</option>
                                    {sourceRepos.map(r => <option key={r.id} value={r.full_name}>{r.name}</option>)}
                                </select>
                                <button 
                                    onClick={()=>onGenerate({ type: 'daily_log' })} 
                                    disabled={!targetRepo}
                                    className="w-full py-2 bg-purple-600 text-white rounded-lg text-xs font-bold shadow hover:bg-purple-700 disabled:opacity-50"
                                >
                                    개발 활동으로 초안 만들기
                                </button>
                            </div>
                        </Section>
                    </div>
                ) : (
                    <div className="space-y-1">
                        <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2 px-1">기존 포스트 목록</div>
                        {techTree.folders.map(f => <DocsTreeNode key={f.path} node={f} onSelect={(n)=>{setActivePath(n.path); onSelectPost(n);}} isSelected={activePath === f.path}/>)}
                        {techTree.files.map(f => <DocsTreeNode key={f.path} node={f} onSelect={(n)=>{setActivePath(n.path); onSelectPost(n);}} isSelected={activePath === f.path}/>)}
                    </div>
                )}
            </div>
            
            <div className="p-4 border-t bg-gray-50">
                <button onClick={onUpload} disabled={isLoading || !selectedBlog} className="w-full py-3 bg-gray-900 text-white rounded-xl font-bold text-sm shadow-xl hover:bg-black disabled:bg-gray-300 transition-colors flex items-center justify-center gap-2">
                    {isLoading ? <RefreshCw size={16} className="animate-spin"/> : <UploadCloud size={18}/>}
                    {mode === 'create' ? '포스트 발행하기' : '수정사항 저장'}
                </button>
            </div>
        </div>
    );
};

// ============================================================================
// Main Switcher Component
// ============================================================================
export default function PostingSettings(props) {
    const [blogType, setBlogType] = useState(null);

    if (!blogType) {
        return (
            <div className="w-80 bg-white border-r flex flex-col h-full font-sans animate-fade-in">
                <div className="p-8 space-y-8 flex-1 flex flex-col justify-center">
                    <div className="text-center space-y-2">
                        <h2 className="text-2xl font-black text-gray-900">블로그 타입 선택</h2>
                        <p className="text-xs text-gray-400">작성할 문서의 종류를 선택해주세요</p>
                    </div>
                    <div className="space-y-4">
                        <button onClick={() => setBlogType('tech')} className="w-full p-6 border-2 rounded-2xl hover:border-teal-500 hover:bg-teal-50 transition-all text-left group">
                            <div className="flex items-center gap-3 mb-2"><GitBranch className="text-teal-600 group-hover:scale-110 transition-transform"/><span className="font-bold text-gray-700">기술 블로그 (Tech)</span></div>
                            <p className="text-[11px] text-gray-500 leading-relaxed">GitHub 커밋 로그와 개발 일지를 기록하는 Chirpy 테마 블로그입니다.</p>
                        </button>
                        <button onClick={() => setBlogType('docs')} className="w-full p-6 border-2 rounded-2xl hover:border-purple-500 hover:bg-purple-50 transition-all text-left group shadow-sm">
                            <div className="flex items-center gap-3 mb-2"><Book className="text-purple-600 group-hover:scale-110 transition-transform"/><span className="font-bold text-gray-700">문서 사이트 (Docs)</span></div>
                            <p className="text-[11px] text-gray-500 leading-relaxed">체계적인 기술 문서, API 가이드, 위키를 위한 Just-the-Docs 사이트입니다.</p>
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="w-80 bg-white border-r border-gray-200 flex flex-col h-full font-sans shadow-2xl">
            <div className="p-3 border-b bg-gray-50 flex items-center gap-2">
                <button onClick={() => setBlogType(null)} className="p-1 hover:bg-gray-200 rounded transition-colors text-gray-400"><X size={16}/></button>
                <span className={`text-[10px] font-black uppercase tracking-widest ${blogType === 'tech' ? 'text-teal-600' : 'text-purple-600'}`}>
                    {blogType === 'tech' ? 'TECH BLOG' : 'DOCS SITE'}
                </span>
                {props.isLoading && <RefreshCw size={12} className="animate-spin ml-auto text-gray-300"/>}
            </div>
            {blogType === 'tech' ? <TechSettings {...props} /> : <DocsSettings {...props} />}
        </div>
    );
}

const Section = ({ title, icon: Icon, color, children }) => (
    <div className="mb-4">
        <h4 className={`text-[10px] font-black uppercase tracking-widest mb-2 flex items-center gap-1.5 ${color} opacity-80`}>
            <Icon size={12} strokeWidth={3}/> {title}
        </h4>
        {children}
    </div>
);