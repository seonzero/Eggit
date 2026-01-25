import { useState } from 'react';
// import { useNavigate } from 'react-router-dom';
import BlogCreationSettings from '../components/blog/BlogCreationSettings';
import BlogPreview from '../components/blog/BlogPreview';
import FloatingBackButton from '../components/FloatingBackButton';

export default function BlogCreationPage() {
    // const navigate = useNavigate();

    // 1. 상태 관리
    const [repositoryName, setRepositoryName] = useState('');
    const [blogTemplate, setBlogTemplate] = useState('tech'); // 'tech' or 'docs'
    
    const [blogTitle, setBlogTitle] = useState('');
    const [blogDescription, setBlogDescription] = useState('');
    const [blogTagline, setBlogTagline] = useState('');
    const [email, setEmail] = useState('');
    const [nickname, setNickname] = useState('');
    
    // [Theme] 초기값
    const [customTheme, setCustomTheme] = useState({
        font_import_url: "https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;700&display=swap",
        font_family_base: "'Noto Sans KR', sans-serif",
        
        // 배경 그룹
        main_bg: "#f0f8ff",   
        card_bg: "#ffffff",   
        sidebar_bg: "#2c3e50", 
        
        // 텍스트/포인트 그룹
        text_color: "#333333",      
        heading_color: "#000000",   
        sidebar_text: "#ffffff",    
        sidebar_active_color: "#00d2d3" 
    });

    const [isLoading, setIsLoading] = useState(false);
    
    // TODO: 유저 정보 (Context 등에서 가져옴)
    const username = "my-username"; 

    // 2. AJAX 요청 로직
    const handleDeploy = async () => {
        if (!blogTitle.trim()) {
            alert("블로그 제목을 입력해주세요.");
            return;
        }

        setIsLoading(true);

        try {
            const token = localStorage.getItem('access_token');
            const API_BASE_URL = import.meta.env.VITE_API_URL; 

            let urlPath = '';
            let payload = {};

            if (blogTemplate === 'tech') {
                urlPath = '/blog/main';
                payload = {
                    blog_title: blogTitle,
                    blog_tagline: blogTagline || "My Awesome Tech Blog",
                    description: blogDescription,
                    author_name: nickname || username,
                    author_email: email || null,
                    theme_settings: customTheme,
                    github_username: username
                };
            } else {
                urlPath = '/blog/docs';
                const targetRepo = repositoryName.includes('/') 
                    ? repositoryName 
                    : `${username}/${repositoryName}`;
                
                payload = {
                    target_repo: targetRepo,
                    project_name: blogTitle,
                    description: blogDescription,
                    theme_settings: customTheme // [New] Docs도 테마 설정 전송
                };
            }

            console.log(`📡 [AJAX Request] POST ${API_BASE_URL}${urlPath}`);
            console.log(`📦 [Payload]`, payload);

            const response = await fetch(`${API_BASE_URL}${urlPath}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                const errorData = await response.json();
                console.error("❌ Server Error Response:", errorData);
                throw new Error(errorData.detail || `Server Error: ${response.status}`);
            }
            
            const data = await response.json();
            alert(`🎉 배포가 시작되었습니다!\nTask ID: ${data.task_id}`);

        } catch (error) {
            console.error("❌ AJAX Error:", error);
            if (error.message.includes("404")) {
                alert("API 주소를 찾을 수 없습니다 (404). URL을 확인하세요.");
            } else {
                alert(`배포 요청 실패: ${error.message}`);
            }
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <>
            <FloatingBackButton />
            <div className="h-screen bg-gray-50 flex overflow-hidden">
                {/* 설정 패널 */}
                <BlogCreationSettings
                    repositoryName={repositoryName}
                    setRepositoryName={setRepositoryName}
                    blogTemplate={blogTemplate}
                    setBlogTemplate={setBlogTemplate}
                    nickname={nickname}
                    setNickname={setNickname}
                    email={email}
                    setEmail={setEmail}
                    blogTitle={blogTitle}
                    setBlogTitle={setBlogTitle}
                    blogDescription={blogDescription}
                    setBlogDescription={setBlogDescription}
                    blogTagline={blogTagline}
                    setBlogTagline={setBlogTagline}
                    
                    customTheme={customTheme}
                    setCustomTheme={setCustomTheme}
                    
                    username={username}
                    onDeploy={handleDeploy}
                    isLoading={isLoading}
                />

                {/* 미리보기 패널 */}
                <BlogPreview
                    blogTitle={blogTitle}
                    blogDescription={blogTagline || blogDescription}
                    customTheme={customTheme}
                    isLoading={isLoading}
                    blogTemplate={blogTemplate} // [중요] 이 부분이 빠져있어서 프리뷰가 안 바뀌었습니다.
                />
            </div>
        </>
    );
}