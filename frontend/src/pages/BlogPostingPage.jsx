import { useState, useEffect, useRef } from "react";
import axios from "axios";
import PostingSettings from "../components/blog/PostingSettings";
import MarkdownEditor from "../components/blog/MarkdownEditor";
import AIAssistant from "../components/blog/AIAssistant";
import FloatingBackButton from "../components/FloatingBackButton";

export default function BlogPostingPage() {
    const API_URL = import.meta.env.VITE_API_URL;

    // =========================================
    // 1. Global State & Data
    // =========================================
    const [mode, setMode] = useState("create"); // 'create' | 'update'
    const [isLoading, setIsLoading] = useState(false);

    // [Data Lists] API로부터 받아온 데이터
    const [blogList, setBlogList] = useState([]);       // Step 1
    const [categories, setCategories] = useState([]);   // Step 2
    const [posts, setPosts] = useState([]);             // Step 3 (Update Mode)
    const [sourceRepos, setSourceRepos] = useState([]); // For AI

    // [Selections] 사용자의 선택 상태
    const [selectedBlog, setSelectedBlog] = useState(null);
    const [selectedCategory, setSelectedCategory] = useState("");
    
    // [Editor State]
    const [postTitle, setPostTitle] = useState("");
    const [markdownContent, setMarkdownContent] = useState("");
    
    // [Metadata]
    const [tags, setTags] = useState("");
    const [description, setDescription] = useState("");
    const [imageInfo, setImageInfo] = useState({ path: "", alt: "" });
    const [options, setOptions] = useState({ math: false, mermaid: false, pin: false });
    
    // [Internal] 수정 모드 추적용
    const [originalFileInfo, setOriginalFileInfo] = useState({ path: null, sha: null });

    // [AI & Settings]
    const [targetRepo, setTargetRepo] = useState("");
    const [period, setPeriod] = useState(3);
    const [templateType, setTemplateType] = useState("tech_blog");
    const [userPrompt, setUserPrompt] = useState(""); 
    const [aiRecommendations, setAiRecommendations] = useState(null); 

    // [Image Queue]
    const pendingFiles = useRef(new Map());


    // =========================================
    // 2. Data Fetching Logic (Cascading)
    // =========================================

    // 2-1. 초기 데이터 (블로그 목록, 소스 레포)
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
            } catch (err) {
                console.error("Init Data Error:", err);
            }
        };
        fetchInitData();
    }, [API_URL]);

    // 2-2. 블로그 선택 시 -> 카테고리 로드
    useEffect(() => {
        setCategories([]);
        setSelectedCategory(""); // 블로그 바뀌면 카테고리 리셋
        setPosts([]);

        if (!selectedBlog) return;

        const fetchCategories = async () => {
            const token = localStorage.getItem('access_token');
            setIsLoading(true);
            try {
                const res = await axios.get(`${API_URL}/blog/categories`, {
                    params: {
                        repo: selectedBlog.repo_name,
                        branch: selectedBlog.default_branch,
                        theme: selectedBlog.theme_type
                    },
                    headers: { Authorization: `Bearer ${token}` }
                });
                setCategories(res.data);
                
                // 생성 모드 편의성: 첫 카테고리 자동 선택 (선택 사항)
                if (mode === 'create' && res.data.length > 0) {
                    setSelectedCategory(res.data[0]);
                }
            } catch (err) {
                console.error("Category Load Error:", err);
            } finally {
                setIsLoading(false);
            }
        };
        fetchCategories();
    }, [selectedBlog, mode, API_URL]);

    // 2-3. 카테고리 선택 시 -> 포스트 로드 (수정 모드만)
    useEffect(() => {
        setPosts([]);
        if (mode !== 'update' || !selectedBlog || !selectedCategory) return;
        if (selectedCategory === '__new__') return;

        const fetchPosts = async () => {
            const token = localStorage.getItem('access_token');
            setIsLoading(true);
            try {
                const res = await axios.get(`${API_URL}/blog/posts`, {
                    params: {
                        repo: selectedBlog.repo_name,
                        branch: selectedBlog.default_branch,
                        theme: selectedBlog.theme_type,
                        category: selectedCategory
                    },
                    headers: { Authorization: `Bearer ${token}` }
                });
                setPosts(res.data);
            } catch (err) {
                console.error("Posts Load Error:", err);
            } finally {
                setIsLoading(false);
            }
        };
        fetchPosts();
    }, [mode, selectedBlog, selectedCategory, API_URL]);


    // =========================================
    // 3. Handlers
    // =========================================

    const handleSelectPost = async (post) => {
        if (!selectedBlog) return;
        const token = localStorage.getItem('access_token');
        setIsLoading(true);
        try {
            const res = await axios.get(`${API_URL}/blog/blogs/post`, {
                params: { 
                    repo: selectedBlog.repo_name, 
                    path: post.path, 
                    branch: selectedBlog.default_branch 
                },
                headers: { Authorization: `Bearer ${token}` }
            });
            
            // Editor State Binding
            setPostTitle(post.title);
            // 카테고리는 이미 선택되어 있음 (selectedCategory)
            setMarkdownContent(res.data.content);
            setOriginalFileInfo({ path: post.path, sha: post.sha });
            
            // TODO: 기존 글의 메타데이터(Tags, Image 등) 파싱 로직이 필요하다면 여기서 처리
            // 현재는 본문 로딩만 구현됨

        } catch (err) {
            alert("글 내용을 불러오지 못했습니다.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleGenerateContent = async () => {
        if (!targetRepo || !selectedBlog) return alert("소스 레포와 블로그를 선택해주세요.");
        const token = localStorage.getItem('access_token');
        setIsLoading(true);
        try {
            const res = await axios.post(`${API_URL}/blog/generate`, {
                source_repo: targetRepo,
                period_days: period,
                template_type: templateType,
                user_prompt: userPrompt,
                blog_repo: selectedBlog.repo_name,
                selected_category: selectedCategory
            }, { headers: { Authorization: `Bearer ${token}` } });

            const data = res.data;
            setMarkdownContent(data.markdown_template);
            setAiRecommendations({
                recommended_topics: data.recommended_topics,
                key_concepts: data.key_concepts,
                code_examples: data.code_examples
            });
            if (data.recommended_topics?.[0]) setPostTitle(data.recommended_topics[0].title);
        } catch (err) {
            alert("AI 생성 실패: " + err.message);
        } finally {
            setIsLoading(false);
        }
    };

    const handleAddPendingImage = (file) => {
        const blobUrl = URL.createObjectURL(file);
        pendingFiles.current.set(blobUrl, file);
        return blobUrl;
    };

    const uploadImageToGithub = async (file) => {
        const token = localStorage.getItem('access_token');
        const formData = new FormData();
        formData.append("file", file);
        formData.append("repo_name", selectedBlog.repo_name);
        
        const res = await axios.post(`${API_URL}/blog/upload/image`, formData, {
            headers: { 
                Authorization: `Bearer ${token}`, 
                "Content-Type": "multipart/form-data" 
            }
        });
        return res.data; 
    };

    const handleUpload = async () => {
        if (!postTitle || !markdownContent) return alert("제목과 내용을 입력해주세요.");
        if (!selectedBlog) return alert("블로그를 선택해주세요.");
        
        const token = localStorage.getItem('access_token');
        if (!window.confirm("블로그에 업로드하시겠습니까?")) return;

        setIsLoading(true);
        try {
            // 1. 이미지 업로드 & 치환
            let finalContent = markdownContent;
            let finalImageInfo = { ...imageInfo };

            const uploadTasks = Array.from(pendingFiles.current.entries()).map(async ([blobUrl, file]) => {
                const isUsedInContent = finalContent.includes(blobUrl);
                const isUsedInHeader = finalImageInfo.path === blobUrl;

                if (!isUsedInContent && !isUsedInHeader) return;

                const uploadedData = await uploadImageToGithub(file);
                
                if (isUsedInContent) finalContent = finalContent.replaceAll(blobUrl, uploadedData.path);
                if (isUsedInHeader) finalImageInfo = { 
                    path: uploadedData.path, 
                    lqip: uploadedData.lqip, 
                    alt: finalImageInfo.alt || uploadedData.alt 
                };
            });

            await Promise.all(uploadTasks);

            // 2. 최종 데이터 전송
            const tagList = tags.split(',').map(t => t.trim()).filter(Boolean);
            const payload = {
                mode: mode,
                blog_repo: selectedBlog.repo_name,
                branch: selectedBlog.default_branch,
                theme_type: selectedBlog.theme_type,
                
                title: postTitle,
                category: selectedCategory, // Editor가 아닌 Settings의 상태 사용
                markdown_content: finalContent,
                
                tags: tagList,
                description: description || null,
                image: finalImageInfo.path ? finalImageInfo : null,
                options: options,

                file_path: mode === 'update' ? originalFileInfo.path : null,
                original_sha: mode === 'update' ? originalFileInfo.sha : null
            };

            const res = await axios.post(`${API_URL}/blog/upload`, payload, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (res.data.status === 'processing') {
                alert(`작업 시작: ${res.data.task_id}`);
                pendingFiles.current.clear();
            } else {
                alert("업로드 실패: " + res.data.message);
            }
        } catch (err) {
            console.error(err);
            alert("업로드 중 오류가 발생했습니다.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <>
            <FloatingBackButton />
            <div className="h-screen bg-gray-50 flex overflow-hidden font-sans">
                {/* PostingSettings: 
                  - UI와 선택 로직 담당
                  - Page에서 관리하는 데이터(blogList, categories, posts)를 주입받아 렌더링
                */}
                <PostingSettings
                    // Global
                    mode={mode} setMode={setMode}
                    isLoading={isLoading}
                    
                    // Data (From Parent State)
                    blogList={blogList}
                    categories={categories}
                    posts={posts}
                    sourceRepos={sourceRepos}
                    
                    // Selections
                    selectedBlog={selectedBlog} setSelectedBlog={setSelectedBlog}
                    selectedCategory={selectedCategory} setSelectedCategory={setSelectedCategory}
                    
                    // AI & Create Inputs
                    targetRepo={targetRepo} setTargetRepo={setTargetRepo}
                    period={period} setPeriod={setPeriod}
                    templateType={templateType} setTemplateType={setTemplateType}
                    userPrompt={userPrompt} setUserPrompt={setUserPrompt}
                    
                    // Metadata Inputs
                    tags={tags} setTags={setTags}
                    description={description} setDescription={setDescription}
                    imageInfo={imageInfo} setImageInfo={setImageInfo}
                    options={options} setOptions={setOptions}
                    
                    // Actions
                    onSelectPost={handleSelectPost}
                    onGenerate={handleGenerateContent}
                    onUpload={handleUpload}
                    onAddImage={handleAddPendingImage}
                />

                <MarkdownEditor
                    category={selectedCategory} setCategory={setSelectedCategory} // Editor에서도 카테고리 변경 가능하도록 연동
                    postTitle={postTitle} setPostTitle={setPostTitle}
                    markdownContent={markdownContent} setMarkdownContent={setMarkdownContent}
                    onUpload={handleUpload}
                    isUploadLoading={isLoading}
                    onAddImage={handleAddPendingImage}
                />

                {mode === 'create' && (
                    <AIAssistant
                        isGenerating={isLoading}
                        aiRecommendations={aiRecommendations}
                        onApplyTopic={setPostTitle}
                        onApplyExample={(code) => setMarkdownContent(prev => prev + `\n\n\`\`\`\n${code}\n\`\`\`\n`)}
                    />
                )}
            </div>
        </>
    );
}