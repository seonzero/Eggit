import { useState, useEffect, useRef } from "react";
import axios from "axios";
import PostingSettings from "../components/blog/PostingSettings";
import MarkdownEditor from "../components/blog/MarkdownEditor";
import AIAssistant from "../components/blog/AIAssistant";
import FloatingBackButton from "../components/FloatingBackButton";

export default function BlogPostingPage() {
    // =========================================
    // 1. 전역 상태 및 설정
    // =========================================
    const [mode, setMode] = useState("create");
    const [isLoading, setIsLoading] = useState(false);
    const API_URL = import.meta.env.VITE_API_URL; 

    // API Data
    const [blogList, setBlogList] = useState([]);
    const [sourceRepos, setSourceRepos] = useState([]);
    
    // Selected Blog Data
    const [selectedBlog, setSelectedBlog] = useState(null);
    const [categories, setCategories] = useState([]);
    const [existingPosts, setExistingPosts] = useState([]);

    // =========================================
    // 2. 이미지 지연 업로드 관리 (Core Logic)
    // =========================================
    // 업로드 대기 중인 파일 저장소 (Key: blobUrl, Value: File 객체)
    const pendingFiles = useRef(new Map());

    // [Action] 이미지 추가 (Editor나 Settings에서 호출)
    // 서버 통신 없이 Blob URL만 즉시 반환
    const handleAddPendingImage = (file) => {
        const blobUrl = URL.createObjectURL(file);
        pendingFiles.current.set(blobUrl, file);
        return blobUrl;
    };

    // [Internal] 단일 이미지 실제 업로드 처리
    const uploadImageToGithub = async (file) => {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("repo_name", selectedBlog.repo_name);
        
        const token = localStorage.getItem('access_token');
        const res = await axios.post(`${API_URL}/blog/upload/image`, formData, {
            headers: { 
                Authorization: `Bearer ${token}`,
                "Content-Type": "multipart/form-data" 
            }
        });
        return res.data; // { path: "/assets/...", lqip: "...", alt: "..." }
    };

    // =========================================
    // 3. 입력 폼 상태
    // =========================================
    const [targetRepo, setTargetRepo] = useState("");
    const [period, setPeriod] = useState(3);
    const [templateType, setTemplateType] = useState("tech_blog");
    
    // Metadata
    const [tags, setTags] = useState("");
    const [description, setDescription] = useState("");
    const [imageInfo, setImageInfo] = useState({ path: "", alt: "" }); // path가 blobUrl일 수 있음
    const [options, setOptions] = useState({ math: false, mermaid: false, pin: false });

    // Editor
    const [category, setCategory] = useState("");
    const [postTitle, setPostTitle] = useState("");
    const [markdownContent, setMarkdownContent] = useState("");
    
    const [originalFileInfo, setOriginalFileInfo] = useState({ path: null, sha: null });
    const [userPrompt, setUserPrompt] = useState(""); 
    const [aiRecommendations, setAiRecommendations] = useState(null); 

    // =========================================
    // 4. 데이터 로딩 (Initial Fetch)
    // =========================================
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
                console.error("Failed to load init data:", err);
            }
        };
        fetchInitData();
    }, []);

    // 블로그 구조 로딩
    useEffect(() => {
        if (!selectedBlog) return;
        const fetchBlogStructure = async () => {
            const token = localStorage.getItem('access_token');
            setIsLoading(true);
            try {
                const res = await axios.get(`${API_URL}/blog/blogs/structure`, {
                    params: {
                        repo: selectedBlog.repo_name,
                        branch: selectedBlog.default_branch,
                        theme_type: selectedBlog.theme_type
                    },
                    headers: { Authorization: `Bearer ${token}` }
                });
                setCategories(res.data.categories);
                setExistingPosts(res.data.posts);
                if (res.data.categories.length > 0 && !category) setCategory(res.data.categories[0]);
            } catch (err) {
                console.error("Failed to load structure:", err);
            } finally {
                setIsLoading(false);
            }
        };
        fetchBlogStructure();
    }, [selectedBlog]);

    // =========================================
    // 5. 핸들러 (AI, Select, Upload)
    // =========================================

    const handleGenerateContent = async (overridePrompt = null) => {
        if (!targetRepo || !selectedBlog) return alert("소스 레포지토리와 블로그를 선택해주세요.");
        setIsLoading(true);
        try {
            const token = localStorage.getItem('access_token');
            const res = await axios.post(`${API_URL}/blog/generate`, {
                source_repo: targetRepo,
                period_days: period,
                template_type: templateType,
                user_prompt: overridePrompt || userPrompt,
                blog_repo: selectedBlog.repo_name,
                selected_category: category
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
            alert("AI 생성 실패");
        } finally {
            setIsLoading(false);
        }
    };

    const handleSelectPostToEdit = async (post) => {
        setIsLoading(true);
        try {
            const token = localStorage.getItem('access_token');
            const res = await axios.get(`${API_URL}/blog/blogs/post`, {
                params: { repo: selectedBlog.repo_name, path: post.path, branch: selectedBlog.default_branch },
                headers: { Authorization: `Bearer ${token}` }
            });
            setPostTitle(post.title);
            setCategory(post.category);
            setMarkdownContent(res.data.content);
            setOriginalFileInfo({ path: post.path, sha: post.sha });
            // 기존 메타데이터 파싱 로직이 있다면 여기서 설정 (Tags, Options 등)
        } catch (err) {
            alert("글 불러오기 실패");
        } finally {
            setIsLoading(false);
        }
    };

    // [Final] 업로드 핸들러 (이미지 일괄 업로드 및 치환 포함)
    const handleUpload = async () => {
        if (!postTitle || !markdownContent) return alert("제목과 내용은 필수입니다.");
        if (!selectedBlog) return alert("블로그를 선택해주세요.");
        if (!window.confirm(`[${selectedBlog.blog_title}] 포스팅을 진행하시겠습니까?`)) return;

        setIsLoading(true);
        const token = localStorage.getItem('access_token');

        try {
            // ----------------------------------------------------
            // Step 1: 대기 중인 이미지 업로드 & URL 치환
            // ----------------------------------------------------
            let finalContent = markdownContent;
            let finalImageInfo = { ...imageInfo };

            // pendingFiles를 순회하며 실제 사용된 파일만 업로드
            const uploadTasks = Array.from(pendingFiles.current.entries()).map(async ([blobUrl, file]) => {
                // 본문이나 헤더에 해당 Blob URL이 여전히 존재하는지 확인
                const isUsedInContent = finalContent.includes(blobUrl);
                const isUsedInHeader = finalImageInfo.path === blobUrl;

                if (!isUsedInContent && !isUsedInHeader) return; // 사용 안 됨 -> 스킵

                try {
                    // 실제 업로드 수행
                    const uploadedData = await uploadImageToGithub(file);
                    
                    // 본문 치환 (Blob URL -> GitHub URL)
                    if (isUsedInContent) {
                        finalContent = finalContent.replaceAll(blobUrl, uploadedData.path);
                    }
                    // 헤더 정보 치환
                    if (isUsedInHeader) {
                        finalImageInfo = {
                            path: uploadedData.path,
                            lqip: uploadedData.lqip, // LQIP 자동 삽입
                            alt: finalImageInfo.alt || uploadedData.alt
                        };
                    }
                } catch (e) {
                    console.error(`Image upload failed: ${file.name}`, e);
                    throw new Error(`이미지 업로드 실패: ${file.name}`);
                }
            });

            await Promise.all(uploadTasks);

            // ----------------------------------------------------
            // Step 2: 최종 포스트 데이터 전송
            // ----------------------------------------------------
            const tagList = tags.split(',').map(t => t.trim()).filter(Boolean);

            const payload = {
                mode: mode,
                blog_repo: selectedBlog.repo_name,
                branch: selectedBlog.default_branch,
                theme_type: selectedBlog.theme_type,
                
                title: postTitle,
                category: category,
                markdown_content: finalContent, // 치환된 본문
                
                tags: tagList,
                description: description || null,
                image: finalImageInfo.path ? finalImageInfo : null, // 치환된 헤더 정보
                options: options,

                file_path: mode === 'update' ? originalFileInfo.path : null,
                original_sha: mode === 'update' ? originalFileInfo.sha : null
            };

            const res = await axios.post(`${API_URL}/blog/upload`, payload, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (res.data.status === 'processing' || res.data.status === 'success') {
                alert(`업로드 시작! Task ID: ${res.data.task_id}`);
                pendingFiles.current.clear(); // 대기열 초기화
            } else {
                alert(`업로드 실패: ${res.data.message}`);
            }

        } catch (err) {
            console.error(err);
            alert(`오류 발생: ${err.message}`);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <>
            <FloatingBackButton />
            <div className="h-screen bg-gray-50 flex overflow-hidden font-sans">
                
                <PostingSettings
                    mode={mode} setMode={setMode}
                    isLoading={isLoading}
                    blogList={blogList}
                    sourceRepos={sourceRepos}
                    categories={categories}
                    existingPosts={existingPosts}
                    selectedBlog={selectedBlog} setSelectedBlog={setSelectedBlog}
                    targetRepo={targetRepo} setTargetRepo={setTargetRepo}
                    category={category} setCategory={setCategory}
                    period={period} setPeriod={setPeriod}
                    templateType={templateType} setTemplateType={setTemplateType}
                    
                    // Metadata States
                    tags={tags} setTags={setTags}
                    description={description} setDescription={setDescription}
                    imageInfo={imageInfo} setImageInfo={setImageInfo}
                    options={options} setOptions={setOptions}

                    // Actions
                    userPrompt={userPrompt} setUserPrompt={setUserPrompt}
                    onSelectPost={handleSelectPostToEdit}
                    onGenerate={handleGenerateContent}
                    onUpload={handleUpload}
                    
                    // [New] 이미지 임시 추가 핸들러 전달
                    onAddImage={handleAddPendingImage} 
                />

                <MarkdownEditor
                    category={category}
                    setCategory={setCategory}
                    postTitle={postTitle}
                    setPostTitle={setPostTitle}
                    markdownContent={markdownContent}
                    setMarkdownContent={setMarkdownContent}
                    
                    // Actions
                    onUpload={handleUpload}
                    isUploadLoading={isLoading}
                    // [New] 이미지 임시 추가 핸들러 전달
                    onAddImage={handleAddPendingImage}
                />

                {mode === 'create' && (
                    <AIAssistant
                        isGenerating={isLoading}
                        aiRecommendations={aiRecommendations}
                        onApplyTopic={setPostTitle}
                        onApplyExample={(code) => setMarkdownContent(prev => prev + `\n\n\`\`\`python\n${code}\n\`\`\`\n`)}
                    />
                )}
            </div>
        </>
    );
}