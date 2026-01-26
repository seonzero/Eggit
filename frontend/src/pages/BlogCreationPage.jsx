import { useState, useEffect } from 'react';
// import { useNavigate } from 'react-router-dom';
import BlogCreationSettings from '../components/blog/BlogCreationSettings';
import BlogPreview from '../components/blog/BlogPreview';
import FloatingBackButton from '../components/FloatingBackButton';
import useRepoStore from '../store/useRepoStore';

export default function BlogCreationPage() {
    // const navigate = useNavigate();
    const { fetchRepos } = useRepoStore();

    // 1. 상태 관리
    const [repositoryName, setRepositoryName] = useState('');
    const [blogTemplate, setBlogTemplate] = useState('tech'); // 'tech' or 'docs'
    
    const [blogTitle, setBlogTitle] = useState('');
    const [blogDescription, setBlogDescription] = useState('');
    const [blogTagline, setBlogTagline] = useState('');
    const [email, setEmail] = useState('');
    const [nickname, setNickname] = useState('');
    
    // [Theme] 5가지 핵심 팔레트 초기값 설정 (SCSS 로직과 1:1 매핑)
    const [customTheme, setCustomTheme] = useState({
        // 폰트 설정
        font_import_url: "https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;700&display=swap",
        font_family_base: "'Noto Sans KR', sans-serif",
        
        // [New 5 Key Palette]
        // Common Color(텍스트 등)는 고정값이므로 제외됨
        main_bg:      "#f0f8ff",  // 1. 메인 배경색
        sidebar_bg:   "#2c3e50",  // 2. 사이드바 배경색
        sidebar_text: "#ffffff",  // 3. 사이드바 텍스트 색상 (New)
        active_color: "#00cd1b",  // 4. 활성화/포인트 색상 (구 primary)
        card_bg:      "#ffffff"   // 5. 카드 배경색 (New)
    });

    const [isLoading, setIsLoading] = useState(false);
    
    // TODO: 유저 정보 (Context 등에서 가져옴)
    const username = "my-username"; 

    // [Effect] 템플릿 변경 시 프리셋(Preset) 색상 적용
    useEffect(() => {
        if (blogTemplate === 'docs') {
            fetchRepos();
            // [Docs Preset] - 밝고 깨끗한 문서 스타일
            setCustomTheme(prev => ({
                ...prev,
                main_bg:      "#ffffff",
                sidebar_bg:   "#f5f6fa",
                sidebar_text: "#333333",  // 밝은 사이드바엔 어두운 텍스트
                active_color: "#7253ed",  // Docs Purple
                card_bg:      "#ffffff"
            }));
        } else {
            // [Tech Preset] - Chirpy 스타일 (다크 사이드바)
            setCustomTheme(prev => ({
                ...prev,
                main_bg:      "#f0f8ff",
                sidebar_bg:   "#2c3e50",
                sidebar_text: "#ffffff",  // 어두운 사이드바엔 흰색 텍스트
                active_color: "#00cd1b",  // Lime Green
                card_bg:      "#ffffff"
            }));
        }
    }, [blogTemplate, fetchRepos]);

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
                    theme_settings: customTheme, // 5가지 키가 담긴 객체 전송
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
                    theme_settings: customTheme 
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
                    blogTemplate={blogTemplate}
                    nickname={nickname}
                />
            </div>
        </>
    );
}