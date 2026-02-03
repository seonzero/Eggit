import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom"; 
import PostingSettings from "../components/blog/PostingSettings";
import MarkdownEditor from "../components/blog/MarkdownEditor";
import AIAssistant from "../components/blog/AIAssistant";
import FloatingBackButton from "../components/FloatingBackButton";
import { useGeneration } from "../contexts/GenerationContext"; 

// ============================================================================
// [Fixed] 튼튼한 Front Matter 파서 (줄바꿈/공백 문제 해결)
// ============================================================================
const parseFrontMatter = (rawContent) => {
    const fmRegex = /^---\s*[\r\n]+([\s\S]*?)[\r\n]+---\s*[\r\n]+/;
    const match = rawContent.match(fmRegex);

    if (!match) {
        return { metadata: {}, body: rawContent };
    }

    const yamlBlock = match[1];
    const body = rawContent.replace(fmRegex, '').trim();
    const metadata = {};

    const lines = yamlBlock.split(/\r?\n/);
    let currentKey = null;

    lines.forEach(line => {
        const trimmedLine = line.trim();
        if (!trimmedLine) return; 

        if (trimmedLine.startsWith('- ')) {
            if (currentKey) {
                if (!Array.isArray(metadata[currentKey])) metadata[currentKey] = [];
                let val = trimmedLine.substring(2).trim();
                val = val.replace(/^["'](.*)["']$/, '$1'); 
                metadata[currentKey].push(val);
            }
            return;
        }

        const sepIndex = line.indexOf(':');
        if (sepIndex !== -1) {
            const key = line.slice(0, sepIndex).trim();
            let value = line.slice(sepIndex + 1).trim();

            if (!value) {
                currentKey = key;
                return;
            }

            if (line.match(/^\s+/) && currentKey === 'image') {
                if (typeof metadata['image'] !== 'object') metadata['image'] = {};
                metadata['image'][key] = value.replace(/^["'](.*)["']$/, '$1');
                return;
            }

            value = value.replace(/^["'](.*)["']$/, '$1');
            if (value === 'true') value = true;
            else if (value === 'false') value = false;
            else if (!isNaN(Number(value)) && value !== '') value = Number(value);

            metadata[key] = value;
            currentKey = key;
        }
    });

    return { metadata, body };
};

export default function BlogPostingPage() {
    const API_URL = import.meta.env.VITE_API_URL;
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams, setSearchParams] = useSearchParams(); 

    const { startGeneration, genStatus, genResult, pendingRequest, resetGeneration, tasks, removeTask } = useGeneration(); 

    const [activeTab, setActiveTabState] = useState(searchParams.get('tab')); 
    const [isLoading, setIsLoading] = useState(false);
    const [isDirty, setIsDirty] = useState(false);

    const setActiveTab = (tab) => {
        if (isDirty && !window.confirm("작성 중인 내용이 있습니다. 이동하시겠습니까?")) return;
        setActiveTabState(tab);
        if (tab) setSearchParams({ tab });
        else setSearchParams({});
        setIsDirty(false);
    };

    const [blogList, setBlogList] = useState([]);       
    const [sourceRepos, setSourceRepos] = useState([]); 
    const [categories, setCategories] = useState([]);   
    const [allPosts, setAllPosts] = useState([]);       

    // ========================================================================
    // [1] Active Editing State
    // ========================================================================
    const [techData, setTechData] = useState({
        selectedBlog: null,
        targetRepo: "", 
        postTitle: "",
        markdownContent: "",
        category: "General",
        tags: "",
        imageInfo: { path: "", alt: "" },
        options: { math: false, mermaid: false, pin: false },
        aiResult: null, 
        mode: 'create',
        originalPath: null,
        originalSha: null
    });

    const [docsData, setDocsData] = useState({
        selectedBlog: null,
        postTitle: "",
        markdownContent: "",     
        category: "",
        imageInfo: { path: "", alt: "" },
        options: { nav_order: "" },
        activeDocPath: null,
        sourceFiles: [],
        selectedRefs: [],
        userPrompt: "",
        mode: 'create',
        originalPath: null,
        originalSha: null
    });

    const currentData = activeTab === 'tech' ? techData : docsData;
    const setCurrentData = (updates) => {
        setIsDirty(true); 
        if (activeTab === 'tech') setTechData(prev => ({ ...prev, ...updates }));
        else if (activeTab === 'docs') setDocsData(prev => ({ ...prev, ...updates }));
    };

    const [aiHistory, setAiHistory] = useState({ tech: null, docsScan: null, docsContent: null });
    const [userWorkspace, setUserWorkspace] = useState({ tech: null, docs: null });
    const pendingFiles = useRef(new Map());

    useEffect(() => {
        const handleBeforeUnload = (e) => {
            if (isDirty) {
                e.preventDefault();
                e.returnValue = '';
            }
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [isDirty]);

    useEffect(() => {
        const tabParam = searchParams.get('tab');
        if (tabParam !== activeTab) {
            setActiveTabState(tabParam);
        }
    }, [searchParams]);

    useEffect(() => {
        const fetchInitData = async () => {
            const token = localStorage.getItem('access_token');
            if (!token) return;
            try {
                const [blogsRes, reposRes] = await Promise.all([
                    axios.get(`${API_URL}/blog/blogs`, { headers: { Authorization: `Bearer ${token}` } }),
                    axios.get(`${API_URL}/github/repos`, { headers: { Authorization: `Bearer ${token}` } })
                ]);
                setBlogList(blogsRes.data);
                setSourceRepos(reposRes.data);

                if (pendingRequest) {
                    restoreRequestConfig(pendingRequest, blogsRes.data);
                }
            } catch (err) {
                console.error("Init Data Error:", err);
            }
        };
        fetchInitData();
    }, [API_URL]);

    const restoreRequestConfig = (req, blogs) => {
        const type = req.template_type || req.type;
        const matchedBlog = blogs.find(b => b.repo_name === req.blog_repo);
        
        if (type?.includes('docs')) {
            setActiveTab('docs');
            setDocsData(prev => ({ ...prev, selectedBlog: matchedBlog || prev.selectedBlog }));
        } else {
            setActiveTab('tech');
            setTechData(prev => ({ ...prev, selectedBlog: matchedBlog || prev.selectedBlog, targetRepo: req.source_repo }));
        }
    };

    useEffect(() => {
        if (!activeTab || !tasks) return;
        const finishedTaskEntry = Object.entries(tasks).find(([key, task]) => {
            if (task.status !== 'success') return false;
            const isTechTab = activeTab === 'tech';
            const isTechTask = task.type?.includes('tech');
            if (isTechTab && isTechTask) return true;
            if (!isTechTab && !isTechTask) return true; 
            return false;
        });

        if (finishedTaskEntry) {
            const [key, task] = finishedTaskEntry;
            applyAIResult(task.result, activeTab); 
            removeTask(key); 
        }
    }, [activeTab, tasks, removeTask]);

    useEffect(() => {
        if (location.state?.aiResult) {
            const { aiResult, restoreId, taskType } = location.state;
            const targetTab = taskType.includes('tech') ? 'tech' : 'docs';
            applyAIResult(aiResult, targetTab);
            navigate(location.pathname + `?tab=${targetTab}`, { replace: true, state: {} });
            if (restoreId) removeTask(restoreId);
        }
    }, [location.state]);

    // ========================================================================
    // [CRITICAL FIX] 데이터 병합 로직 (전체 파일 + 추천 파일)
    // ========================================================================
    const applyAIResult = (result, targetTab) => {
        setIsDirty(true);
        if (result.task_type === 'docs_recommend') {
            // [CRITICAL FIX] result.files (전체 목록)가 있으면 그것을 우선 사용
            const rawFiles = result.files || result.all_files || [];
            const recs = result.recommendations || [];
            
            let finalSourceFiles = [];
            let recommendedPaths = [];

            if (rawFiles.length > 0) {
                const recSet = new Set(recs.map(r => r.path));
                recommendedPaths = recs.map(r => r.path);

                finalSourceFiles = rawFiles.map(file => {
                    const path = typeof file === 'string' ? file : file.path;
                    return {
                        path: path,
                        name: path.split('/').pop(),
                        recommended: recSet.has(path),
                        score: file.score || (recSet.has(path) ? 100 : 0)
                    };
                });
            } else {
                // 전체 파일 목록이 없으면 추천 목록만 사용 (Fallback)
                finalSourceFiles = recs.map(r => ({ ...r, recommended: true }));
                recommendedPaths = recs.map(r => r.path);
            }
            
            const scanData = {
                sourceFiles: finalSourceFiles, 
                recommendedRefs: recommendedPaths 
            };
            
            setAiHistory(prev => ({ ...prev, docsScan: scanData }));
            if (targetTab === 'docs') {
                setDocsData(prev => ({ 
                    ...prev, 
                    sourceFiles: scanData.sourceFiles, 
                    selectedRefs: scanData.recommendedRefs 
                }));
            }
        } 
        else if (result.task_type === 'docs_copilot') {
            if (result.markdown_template) {
                const contentData = {
                    markdown: result.markdown_template,
                    imageInfo: { path: "", alt: "" },
                    options: { nav_order: "" }
                };
                setAiHistory(prev => ({ ...prev, docsContent: contentData }));
                if (targetTab === 'docs') {
                    setDocsData(prev => ({ ...prev, markdownContent: contentData.markdown, imageInfo: contentData.imageInfo, options: contentData.options }));
                }
            }
        }
        else if (result.task_type === 'tech_blog') {
            const techSnapshot = {
                markdown: result.markdown_template || "",
                title: result.recommended_topics?.[0]?.title || "",
                category: result.category || "General",
                tags: result.key_concepts ? result.key_concepts.map(c => c.name).join(", ") : "",
                aiResult: { recommended_topics: result.recommended_topics || [], key_concepts: result.key_concepts || [], code_examples: result.code_examples || [] },
                imageInfo: { path: "", alt: "" },
                options: { math: false, mermaid: false, pin: false }
            };
            setAiHistory(prev => ({ ...prev, tech: techSnapshot }));
            if (targetTab === 'tech') {
                setTechData(prev => ({ ...prev, markdownContent: techSnapshot.markdown, postTitle: techSnapshot.title, category: techSnapshot.category, tags: techSnapshot.tags, aiResult: techSnapshot.aiResult, imageInfo: techSnapshot.imageInfo, options: techSnapshot.options, mode: 'create' }));
            }
        }
    };

    const handleSaveWorkspace = () => {
        if (activeTab === 'tech') setUserWorkspace(prev => ({ ...prev, tech: { ...techData } }));
        else setUserWorkspace(prev => ({ ...prev, docs: { ...docsData } }));
    };

    const handleRestoreUserWorkspace = () => {
        const target = activeTab === 'tech' ? userWorkspace.tech : userWorkspace.docs;
        if (!target) return alert("저장된 사용자 작업 내용이 없습니다.");
        if (!window.confirm("사용자가 마지막으로 저장(Save)한 시점으로 되돌리시겠습니까?")) return;
        if (activeTab === 'tech') setTechData({ ...target });
        else setDocsData({ ...target });
    };

    const handleRestoreTechAI = () => {
        if (!aiHistory.tech) return alert("저장된 Tech AI 데이터가 없습니다.");
        if (!window.confirm("현재 작성 내용을 지우고 AI 초안으로 되돌리시겠습니까?")) return;
        const h = aiHistory.tech;
        setTechData(prev => ({ ...prev, markdownContent: h.markdown, postTitle: h.title, category: h.category, tags: h.tags, aiResult: h.aiResult, imageInfo: h.imageInfo || { path: "", alt: "" }, options: h.options || { math: false, mermaid: false, pin: false }, mode: 'create' }));
    };

    const handleRestoreDocsScan = () => {
        if (!aiHistory.docsScan) return alert("저장된 파일 분석 결과가 없습니다.");
        if (!window.confirm("현재 파일 목록을 AI 추천 목록으로 되돌리시겠습니까?")) return;
        const h = aiHistory.docsScan;
        setDocsData(prev => ({ ...prev, sourceFiles: h.sourceFiles, selectedRefs: h.recommendedRefs }));
    };

    const handleRestoreDocsContent = () => {
        if (!aiHistory.docsContent) return alert("저장된 문서 초안이 없습니다.");
        if (!window.confirm("현재 에디터 내용을 지우고 AI 초안으로 되돌리시겠습니까?")) return;
        const h = aiHistory.docsContent;
        setDocsData(prev => ({ ...prev, markdownContent: h.markdown, imageInfo: h.imageInfo || { path: "", alt: "" }, options: h.options || { nav_order: "" } }));
    };

    const handleRestoreAI = () => {
        if (activeTab === 'tech') handleRestoreTechAI();
        else {
            if (aiHistory.docsContent) handleRestoreDocsContent();
            else if (aiHistory.docsScan) handleRestoreDocsScan();
            else alert("복원할 AI 데이터가 없습니다.");
        }
    };

    useEffect(() => {
        const targetBlog = activeTab === 'tech' ? techData.selectedBlog : docsData.selectedBlog;
        setCategories([]); setAllPosts([]);
        if (!targetBlog) return;

        const fetchStructure = async () => {
            const token = localStorage.getItem('access_token');
            try {
                const res = await axios.get(`${API_URL}/blog/structure`, {
                    params: { repo: targetBlog.repo_name, branch: targetBlog.default_branch, theme: targetBlog.theme_type },
                    headers: { Authorization: `Bearer ${token}` }
                });
                setCategories(res.data.categories);
                setAllPosts(res.data.posts);
                
                if (activeTab === 'tech' && techData.mode === 'create' && res.data.categories.length > 0 && !techData.category) {
                    setTechData(prev => ({ ...prev, category: res.data.categories[0] }));
                }
            } catch (e) { console.error(e); }
        };
        fetchStructure();
    }, [activeTab, techData.selectedBlog, docsData.selectedBlog, API_URL]);

    const handleGenerateContent = (customPayload) => {
        let payload = { ...customPayload };
        
        if (activeTab === 'docs') {
            if (!docsData.selectedBlog) return alert("블로그를 선택해주세요.");
            
            let targetPath = docsData.activeDocPath;
            if (!targetPath && docsData.postTitle) {
                const cleanTitle = docsData.postTitle.trim().replace(/\s+/g, '-');
                const cleanCategory = docsData.category ? docsData.category.trim() : "";
                targetPath = cleanCategory ? `${cleanCategory}/${cleanTitle}.md` : `${cleanTitle}.md`;
            }

            const currentContent = docsData.markdownContent || "";

            payload = { 
                ...payload, 
                source_repo: docsData.selectedBlog.repo_name, 
                blog_repo: docsData.selectedBlog.repo_name,
                doc_title: docsData.postTitle || "Untitled",
                doc_path: targetPath, 
                doc_context: currentContent
            };
        } else {
            if (!techData.targetRepo) return alert("소스 저장소를 선택해주세요.");
            payload = { ...payload, template_type: 'tech_blog', source_repo: techData.targetRepo, blog_repo: techData.selectedBlog.repo_name, selected_category: techData.category };
        }
        startGeneration(payload);
    };

    const handleSelectPost = async (post) => {
        if (!post.path || post.path.startsWith('__virtual__')) return;
        if (isDirty && !window.confirm("작성 중인 내용이 사라집니다. 계속하시겠습니까?")) return; 

        const targetBlog = activeTab === 'tech' ? techData.selectedBlog : docsData.selectedBlog;
        if (!targetBlog) return;

        const token = localStorage.getItem('access_token');
        setIsLoading(true);
        try {
            const res = await axios.get(`${API_URL}/blog/blogs/post`, {
                params: { repo: targetBlog.repo_name, path: post.path, branch: targetBlog.default_branch },
                headers: { Authorization: `Bearer ${token}` }
            });
            const { metadata, body } = parseFrontMatter(res.data.content);
            const commonUpdates = {
                postTitle: metadata.title || post.title || "",
                markdownContent: body, 
                mode: 'update',
                originalPath: post.path,
                originalSha: res.data.sha,
                imageInfo: metadata.image ? (typeof metadata.image === 'object' ? metadata.image : { path: metadata.image }) : { path: "", alt: "" }
            };

            if (activeTab === 'tech') {
                setTechData(prev => ({ ...prev, ...commonUpdates, category: post.category, tags: metadata.tags ? (Array.isArray(metadata.tags) ? metadata.tags.join(', ') : metadata.tags) : "" }));
            } else {
                setDocsData(prev => ({ ...prev, ...commonUpdates, activeDocPath: post.path, category: metadata.parent ? (metadata.grand_parent ? `${metadata.grand_parent}/${metadata.parent}` : metadata.parent) : "" }));
            }
            setIsDirty(false); 
        } catch (err) {
            console.error(err);
            alert("파일을 불러오지 못했습니다.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleUpload = async () => {
        const data = currentData;
        if (!data.postTitle || !data.markdownContent) return alert("제목과 내용을 입력해주세요.");
        if (!data.selectedBlog) return alert("블로그를 선택해주세요.");
        
        handleSaveWorkspace(); 

        if (!window.confirm("업로드 하시겠습니까?")) return;

        setIsLoading(true);
        const token = localStorage.getItem('access_token');
        try {
            let finalContent = data.markdownContent;
            let finalImageInfo = { ...data.imageInfo };

            const uploadTasks = Array.from(pendingFiles.current.entries()).map(async ([blobUrl, file]) => {
                const isContent = finalContent.includes(blobUrl);
                const isHeader = finalImageInfo.path === blobUrl;
                if (!isContent && !isHeader) return;
                const formData = new FormData();
                formData.append("file", file);
                formData.append("repo_name", data.selectedBlog.repo_name);
                const upRes = await axios.post(`${API_URL}/blog/upload/image`, formData, { headers: { Authorization: `Bearer ${token}`, "Content-Type": "multipart/form-data" } });
                if (isContent) finalContent = finalContent.replaceAll(blobUrl, upRes.data.path);
                if (isHeader) finalImageInfo = { ...finalImageInfo, path: upRes.data.path, lqip: upRes.data.lqip };
            });
            await Promise.all(uploadTasks);

            const tagList = data.tags ? (Array.isArray(data.tags) ? data.tags : data.tags.split(',').map(t=>t.trim()).filter(Boolean)) : [];
            const themeType = activeTab === 'tech' ? 'chirpy' : activeTab;
            const payload = {
                mode: data.mode,
                blog_repo: data.selectedBlog.repo_name,
                branch: data.selectedBlog.default_branch,
                theme_type: themeType,
                title: data.postTitle,
                category: data.category || "General",
                markdown_content: finalContent,
                tags: tagList,
                image: (finalImageInfo.path && finalImageInfo.path.trim() !== "") ? finalImageInfo : null,
                options: data.options || {}, 
                file_path: data.mode === 'update' ? data.originalPath : null,
                original_sha: data.mode === 'update' ? data.originalSha : null
            };

            const res = await axios.post(`${API_URL}/blog/upload`, payload, { headers: { Authorization: `Bearer ${token}` } });
            if (res.data.status === 'processing') {
                alert("업로드가 시작되었습니다.");
                pendingFiles.current.clear();
                setIsDirty(false); 
            } else {
                alert("업로드 실패: " + res.data.message);
            }
        } catch (e) {
            console.error("Upload Error:", e);
            alert(`업로드 중 오류가 발생했습니다: ${e.response?.data?.detail || e.message}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleAddPendingImage = (file) => {
        const blobUrl = URL.createObjectURL(file);
        pendingFiles.current.set(blobUrl, file);
        
        const imageMarkdown = `\n![Image](${blobUrl})\n`;
        setCurrentData({ markdownContent: currentData.markdownContent + imageMarkdown });
        
        return blobUrl;
    };

    const hasAIHistory = activeTab === 'tech' ? !!aiHistory.tech : (!!aiHistory.docsContent || !!aiHistory.docsScan);
    const hasUserWorkspace = activeTab === 'tech' ? !!userWorkspace.tech : !!userWorkspace.docs;

    return (
        <>
            <FloatingBackButton />
            <div className="h-screen bg-gray-50 flex overflow-hidden font-sans">
                <PostingSettings
                    activeTab={activeTab}
                    setActiveTab={setActiveTab}
                    isProcessing={genStatus === 'processing'}
                    currentTaskType={pendingRequest?.type || pendingRequest?.template_type}
                    
                    techData={techData} setTechData={setTechData}
                    docsData={docsData} setDocsData={setDocsData}
                    
                    blogList={blogList}
                    sourceRepos={sourceRepos}
                    categories={categories}
                    posts={allPosts}
                    isLoading={isLoading}
                    
                    onGenerate={handleGenerateContent}
                    onSelectPost={handleSelectPost}
                    onUpload={handleUpload}
                    onAddImage={handleAddPendingImage}
                    
                    docsSourceFiles={docsData.sourceFiles}
                    aiRecommendations={techData.aiResult}
                    
                    onRestoreTechAI={handleRestoreTechAI}     
                    onRestoreDocsScan={handleRestoreDocsScan} 
                    hasTechHistory={!!aiHistory.tech}
                    hasDocsScanHistory={!!aiHistory.docsScan}
                    onRestoreAI={handleRestoreAI}
                />

                <MarkdownEditor
                    visible={!!activeTab}
                    
                    postTitle={currentData.postTitle}
                    setPostTitle={(val) => setCurrentData({ postTitle: val })}
                    markdownContent={currentData.markdownContent}
                    setMarkdownContent={(val) => setCurrentData({ markdownContent: val })}
                    category={currentData.category}
                    setCategory={(val) => setCurrentData({ category: val })}
                    
                    onRestoreAI={handleRestoreAI}
                    onRestoreUser={handleRestoreUserWorkspace}
                    hasAIHistory={hasAIHistory}
                    hasUserWorkspace={hasUserWorkspace}
                    
                    uploadPath={currentData.mode === 'update' 
                        ? currentData.originalPath 
                        : `${currentData.category || 'Root'}/${currentData.postTitle || 'Untitled'}.md`
                    }
                    
                    onUpload={handleUpload} 
                    isUploadLoading={isLoading}
                    onAddImage={handleAddPendingImage} 
                />

                {activeTab === 'tech' && techData.aiResult && (
                    <AIAssistant
                        isGenerating={false}
                        aiRecommendations={techData.aiResult}
                        onApplyTopic={(val) => setTechData(prev => ({ ...prev, postTitle: val }))}
                        onApplyExample={(code) => setTechData(prev => ({ ...prev, markdownContent: prev.markdownContent + `\n${code}` }))}
                    />
                )}
            </div>
        </>
    );
}