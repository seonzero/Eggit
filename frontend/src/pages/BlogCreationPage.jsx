import { useState, useEffect, useCallback } from 'react';
import BlogCreationSettings from '../components/blog/BlogCreationSettings';
import BlogPreview from '../components/blog/BlogPreview';
import FloatingBackButton from '../components/FloatingBackButton';
import useRepoStore from '../store/useRepoStore';
import useNotificationStore from '../store/useNotificationStore';

export default function BlogCreationPage() {
    const { fetchRepos } = useRepoStore();
    const { notify } = useNotificationStore();

    // 1. 기본 상태 관리
    const [repositoryName, setRepositoryName] = useState('');
    const [blogTemplate, setBlogTemplate] = useState('tech'); // 'tech' or 'docs'
    const [blogTitle, setBlogTitle] = useState('');
    const [blogDescription, setBlogDescription] = useState('');
    const [blogTagline, setBlogTagline] = useState('');
    const [email, setEmail] = useState('');
    const [nickname, setNickname] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    // [Theme] 5가지 핵심 팔레트 관리 (Chirpy와 Docs 공용 구조)
    const [customTheme, setCustomTheme] = useState({
        font_import_url: "https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;700&display=swap",
        font_family_base: "'Noto Sans KR', sans-serif",
        main_bg: "#f0f8ff",
        sidebar_bg: "#2c3e50",
        sidebar_text: "#ffffff",
        active_color: "#00cd1b",
        card_bg: "#ffffff"
    });

    // TODO: 유저 정보 (실제 프로젝트에서는 AuthContext 등에서 가져옴)
    const username = "my-username";

    // [Effect] 템플릿 변경 시 색상 프리셋 강제 적용 로직 (부모에서 주도)
    useEffect(() => {
        if (blogTemplate === 'docs') {
            fetchRepos(); // Docs 선택 시 레포 목록 미리 가져오기
            setCustomTheme(prev => ({
                ...prev,
                main_bg: "#ffffff",
                sidebar_bg: "#f5f6fa",
                sidebar_text: "#333333",
                active_color: "#7253ed", // Just the Docs Purple
                card_bg: "#ffffff"
            }));
        } else {
            setCustomTheme(prev => ({
                ...prev,
                main_bg: "#f0f8ff",
                sidebar_bg: "#2c3e50",
                sidebar_text: "#ffffff",
                active_color: "#00cd1b", // Chirpy Lime Green
                card_bg: "#ffffff"
            }));
        }
    }, [blogTemplate, fetchRepos]);

    // 2. 배포 API 요청 로직
    const handleDeploy = async () => {
        if (!blogTitle.trim()) {
            notify("블로그 제목을 입력해주세요.", "error");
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
                    theme_settings: customTheme, // 정제된 테마 객체 전송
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
                throw new Error(errorData.detail || `Server Error: ${response.status}`);
            }

            const data = await response.json();
            notify(`🎉 배포가 성공적으로 시작되었습니다!\nTask ID: ${data.task_id}`, "success");

        } catch (error) {
            console.error("❌ Deployment Error:", error);
            notify(`배포 요청 실패: ${error.message}`, "error");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <>
            <FloatingBackButton />
            <div className="h-screen bg-gray-50 flex overflow-hidden">
                {/* 1. 설정 패널 (자식 컴포넌트) */}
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

                {/* 2. 실시간 미리보기 패널 */}
                <BlogPreview
                    blogTitle={blogTitle}
                    blogDescription={blogTagline || blogDescription}
                    customTheme={customTheme}
                    isLoading={isLoading}
                    blogTemplate={blogTemplate}
                    nickname={nickname || username}
                />
            </div>
        </>
    );
}