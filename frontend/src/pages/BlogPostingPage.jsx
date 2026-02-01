import { useState, useEffect, useRef } from "react";
import axios from "axios";
import PostingSettings from "../components/blog/PostingSettings";
import MarkdownEditor from "../components/blog/MarkdownEditor";
import AIAssistant from "../components/blog/AIAssistant";
import FloatingBackButton from "../components/FloatingBackButton";

// ============================================================================
// [Helper] YAML Front Matter Parser (Dependency-free)
// 백엔드에서 생성한 YAML(Block Style)을 파싱하여 객체와 본문으로 분리합니다.
// ============================================================================
const parseFrontMatter = (rawContent) => {
    // 1. Front Matter 영역 추출 (--- 사이의 내용)
    const fmRegex = /^---\n([\s\S]+?)\n---\n/;
    const match = rawContent.match(fmRegex);

    if (!match) {
        return { metadata: {}, body: rawContent }; // FM 없음
    }

    const yamlBlock = match[1];
    const body = rawContent.replace(fmRegex, '').trim(); // 본문만 남김
    const metadata = {};

    // 2. 간단한 라인별 파싱 (백엔드 포맷: default_flow_style=False 기준)
    const lines = yamlBlock.split('\n');
    let currentKey = null;

    lines.forEach(line => {
        // 리스트 아이템 (- item) 처리
        if (line.trim().startsWith('- ')) {
            if (currentKey) {
                if (!Array.isArray(metadata[currentKey])) metadata[currentKey] = [];
                let val = line.trim().substring(2).trim();
                // 따옴표 제거
                if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
                    val = val.slice(1, -1);
                }
                metadata[currentKey].push(val);
            }
            return;
        }

        // 키-값 쌍 처리 (key: value)
        const sepIndex = line.indexOf(':');
        if (sepIndex !== -1) {
            const key = line.slice(0, sepIndex).trim();
            let value = line.slice(sepIndex + 1).trim();

            // 값이 없으면(리스트 시작 혹은 중첩 객체) 키만 잡음
            if (!value) {
                currentKey = key;
                return;
            }

            // 들여쓰기가 있는 중첩 객체 속성 (예: image의 path)
            if (line.startsWith('  ') && currentKey === 'image') {
                if (typeof metadata['image'] !== 'object') metadata['image'] = {};
                metadata['image'][key] = value;
                return;
            }

            // 따옴표 제거
            if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
                value = value.slice(1, -1);
            }

            // 불리언/숫자 변환
            if (value === 'true') value = true;
            else if (value === 'false') value = false;
            else if (!isNaN(Number(value))) value = Number(value);

            metadata[key] = value;
            currentKey = key; // 리스트가 이어질 수 있으므로 현재 키 갱신
        }
    });

    return { metadata, body };
};


export default function BlogPostingPage() {
    const API_URL = import.meta.env.VITE_API_URL;

    // =========================================
    // 1. Global State & Data
    // =========================================
    const [mode, setMode] = useState("create"); // 'create' | 'update'
    const [isLoading, setIsLoading] = useState(false);

    // [Data Lists]
    const [blogList, setBlogList] = useState([]);       
    const [sourceRepos, setSourceRepos] = useState([]); 
    
    // [Structure Data]
    const [categories, setCategories] = useState([]);   
    const [allPosts, setAllPosts] = useState([]);       

    // [Selections]
    const [selectedBlog, setSelectedBlog] = useState(null);
    const [selectedCategory, setSelectedCategory] = useState("");
    
    // [Editor State]
    const [postTitle, setPostTitle] = useState("");
    const [markdownContent, setMarkdownContent] = useState("");
    
    // [Metadata]
    const [tags, setTags] = useState("");
    const [description, setDescription] = useState("");
    const [imageInfo, setImageInfo] = useState({ path: "", alt: "" });
    const [options, setOptions] = useState({ math: false, mermaid: false, pin: false, nav_order: "" }); 
    
    // [Internal]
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
    // 2. Data Fetching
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
                console.error("Init Data Error:", err);
            }
        };
        fetchInitData();
    }, [API_URL]);

    useEffect(() => {
        setCategories([]);
        setAllPosts([]);
        setSelectedCategory(""); 
        
        if (!selectedBlog) return;

        const fetchStructure = async () => {
            const token = localStorage.getItem('access_token');
            setIsLoading(true);
            try {
                const res = await axios.get(`${API_URL}/blog/structure`, {
                    params: {
                        repo: selectedBlog.repo_name,
                        branch: selectedBlog.default_branch,
                        theme: selectedBlog.theme_type
                    },
                    headers: { Authorization: `Bearer ${token}` }
                });

                const { categories, posts } = res.data;
                setCategories(categories);
                setAllPosts(posts);

                if (mode === 'create' && categories.length > 0) {
                    setSelectedCategory(categories[0]);
                }
            } catch (err) {
                console.error("Blog Structure Load Error:", err);
                alert("블로그 정보를 불러오는데 실패했습니다.");
            } finally {
                setIsLoading(false);
            }
        };
        fetchStructure();
    }, [selectedBlog, mode, API_URL]);


    // =========================================
    // 3. Logic (Nav Order)
    // =========================================
    const calculateNextNavOrder = (currentCategory) => {
        if (!allPosts || allPosts.length === 0) return 1;
        const siblingPosts = allPosts.filter(post => {
            if (!currentCategory || currentCategory === "Home" || currentCategory === "Root") {
                return !post.category || post.category === "Home" || post.category === "Uncategorized";
            }
            return post.category === currentCategory;
        });
        if (siblingPosts.length === 0) return 1;
        let maxOrder = 0;
        siblingPosts.forEach(post => {
            const order = parseInt(post.nav_order, 10);
            if (!isNaN(order) && order > maxOrder) maxOrder = order;
        });
        return maxOrder + 1;
    };


    // =========================================
    // 4. Handlers
    // =========================================

    // 4-1. 포스트 선택 (Front Matter 분리 로직 적용)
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
            
            // [Fix] Front Matter 파싱 및 분리
            const rawFileContent = res.data.content;
            const { metadata, body } = parseFrontMatter(rawFileContent);

            // 1. 에디터에는 본문만 표시
            setMarkdownContent(body);
            setOriginalFileInfo({ path: post.path, sha: res.data.sha });
            
            // 2. UI 세팅 패널에 메타데이터 매핑
            setPostTitle(metadata.title || post.title || "");
            
            // Tags (Array -> Comma String)
            if (Array.isArray(metadata.tags)) {
                setTags(metadata.tags.join(', '));
            } else if (typeof metadata.tags === 'string') {
                setTags(metadata.tags);
            } else {
                setTags("");
            }

            // Categories (Array -> Main/Sub String)
            if (Array.isArray(metadata.categories) && metadata.categories.length > 0) {
                // [Chirpy] categories: [Main, Sub] 형태
                setSelectedCategory(metadata.categories.join('/'));
            } else if (post.category && post.category !== 'Uncategorized') {
                // [Fallback] 구조 정보 사용
                setSelectedCategory(post.category);
            } else if (selectedBlog.theme_type === 'docs' && metadata.parent) {
                // [Docs] parent가 있으면 그것이 카테고리(상위폴더) 역할
                // Grand Parent까지 있으면 결합 (e.g., Grand/Parent)
                const cat = metadata.grand_parent ? `${metadata.grand_parent}/${metadata.parent}` : metadata.parent;
                setSelectedCategory(cat);
            } else {
                setSelectedCategory("");
            }

            // Options & Nav Order
            setOptions({
                math: metadata.math === true,
                mermaid: metadata.mermaid === true,
                pin: metadata.pin === true,
                nav_order: metadata.nav_order || ""
            });

            // Description
            setDescription(metadata.description || "");

            // Image
            // Chirpy 이미지 포맷: image: { path: "...", alt: "..." } 또는 image: "path"
            if (metadata.image) {
                if (typeof metadata.image === 'object') {
                    setImageInfo({
                        path: metadata.image.path || "",
                        alt: metadata.image.alt || "",
                        lqip: metadata.image.lqip || ""
                    });
                } else if (typeof metadata.image === 'string') {
                    setImageInfo({ path: metadata.image, alt: "" });
                }
            } else {
                setImageInfo({ path: "", alt: "" });
            }

        } catch (err) {
            console.error(err);
            alert("글 내용을 불러오지 못했습니다.");
        } finally {
            setIsLoading(false);
        }
    };

    // 4-2. AI 내용 생성
    const handleGenerateContent = async (customPayload) => {
        const token = localStorage.getItem('access_token');
        setIsLoading(true);
        try {
            let apiUrl = `${API_URL}/blog/generate`; 
            let payload = {};

            if (customPayload && customPayload.type === 'docs_copilot') {
                apiUrl = `${API_URL}/blog/docs/generate-content`;
                payload = customPayload; 
            } else {
                if (!targetRepo || !selectedBlog) {
                    setIsLoading(false);
                    return alert("소스 레포와 블로그를 선택해주세요.");
                }
                payload = {
                    source_repo: targetRepo,
                    period_days: period,
                    template_type: templateType,
                    user_prompt: userPrompt,
                    blog_repo: selectedBlog.repo_name,
                    selected_category: selectedCategory
                };
            }
            console.log(`🚀 [API Request] ${apiUrl}`, payload);
            const res = await axios.post(apiUrl, payload, { headers: { Authorization: `Bearer ${token}` } });
            const data = res.data;

            if (customPayload && customPayload.type === 'docs_copilot') {
                if (data.markdown_template) setMarkdownContent(data.markdown_template);
            } else {
                setMarkdownContent(data.markdown_template);
                setAiRecommendations({
                    recommended_topics: data.recommended_topics,
                    key_concepts: data.key_concepts,
                    code_examples: data.code_examples
                });
                if (data.recommended_topics?.[0]) setPostTitle(data.recommended_topics[0].title);
            }
        } catch (err) {
            console.error("AI Gen Error:", err);
            alert("AI 생성 실패: " + (err.response?.data?.detail || err.message));
        } finally {
            setIsLoading(false);
        }
    };

    // 4-3. 이미지 처리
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
            headers: { Authorization: `Bearer ${token}`, "Content-Type": "multipart/form-data" }
        });
        return res.data; 
    };

    // 4-4. 업로드
    const handleUpload = async () => {
        if (!postTitle || !markdownContent) return alert("제목과 내용을 입력해주세요.");
        if (!selectedBlog) return alert("블로그를 선택해주세요.");
        
        const token = localStorage.getItem('access_token');
        if (!window.confirm("블로그에 업로드하시겠습니까?")) return;

        setIsLoading(true);
        try {
            // (1) 본문 내 이미지 업로드 & 치환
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

            // (2) Docs Nav Order 자동 할당
            let finalOptions = { ...options };
            if (selectedBlog.theme_type === 'docs') {
                if (!finalOptions.nav_order && finalOptions.nav_order !== 0) {
                    const nextOrder = calculateNextNavOrder(selectedCategory);
                    finalOptions.nav_order = nextOrder;
                }
            }

            // (3) 전송
            const tagList = tags.split(',').map(t => t.trim()).filter(Boolean);
            const payload = {
                mode: mode,
                blog_repo: selectedBlog.repo_name,
                branch: selectedBlog.default_branch,
                theme_type: selectedBlog.theme_type,
                
                title: postTitle,
                category: selectedCategory, 
                markdown_content: finalContent, // [중요] 여기엔 Front Matter가 없는 순수 본문만 들어감
                
                tags: tagList,
                description: description || null,
                image: finalImageInfo.path ? finalImageInfo : null,
                options: finalOptions, 

                file_path: mode === 'update' ? originalFileInfo.path : null,
                original_sha: mode === 'update' ? originalFileInfo.sha : null
            };

            console.log("📤 [Upload] Payload:", payload);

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
                {/* 1. Posting Settings (Left Panel) */}
                <PostingSettings
                    mode={mode} setMode={setMode}
                    isLoading={isLoading}
                    blogList={blogList}
                    categories={categories}
                    posts={allPosts} 
                    sourceRepos={sourceRepos}
                    selectedBlog={selectedBlog} setSelectedBlog={setSelectedBlog}
                    selectedCategory={selectedCategory} setSelectedCategory={setSelectedCategory}
                    targetRepo={targetRepo} setTargetRepo={setTargetRepo}
                    period={period} setPeriod={setPeriod}
                    templateType={templateType} setTemplateType={setTemplateType}
                    userPrompt={userPrompt} setUserPrompt={setUserPrompt}
                    postTitle={postTitle} setPostTitle={setPostTitle}
                    tags={tags} setTags={setTags}
                    description={description} setDescription={setDescription}
                    imageInfo={imageInfo} setImageInfo={setImageInfo}
                    options={options} setOptions={setOptions}
                    onSelectPost={handleSelectPost}
                    onGenerate={handleGenerateContent}
                    onUpload={handleUpload}
                    onAddImage={handleAddPendingImage}
                />

                {/* 2. Markdown Editor (Center) */}
                <MarkdownEditor
                    category={selectedCategory} setCategory={setSelectedCategory} 
                    postTitle={postTitle} setPostTitle={setPostTitle}
                    markdownContent={markdownContent} setMarkdownContent={setMarkdownContent}
                    onUpload={handleUpload}
                    isUploadLoading={isLoading}
                    onAddImage={handleAddPendingImage}
                />

                {/* 3. AI Assistant (Right Panel) */}
                {mode === 'create' && aiRecommendations && (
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