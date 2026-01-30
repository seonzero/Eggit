import { useState, useEffect } from 'react';
import BlogCreationSettings from '../components/blog/BlogCreationSettings';
import BlogPreview from '../components/blog/BlogPreview';
import FloatingBackButton from '../components/FloatingBackButton';
import ConfirmModal from '../components/common/ConfirmModal'; // [New]
import useRepoStore from '../store/useRepoStore';

export default function BlogCreationPage() {
    const { fetchRepos } = useRepoStore();

    // 1. 기본 상태
    const [repositoryName, setRepositoryName] = useState('');
    const [blogTemplate, setBlogTemplate] = useState('tech'); 
    const [blogTitle, setBlogTitle] = useState('');
    const [blogDescription, setBlogDescription] = useState('');
    const [blogTagline, setBlogTagline] = useState('');
    const [email, setEmail] = useState('');
    const [nickname, setNickname] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    // [New] 모달 상태 관리
    const [modalConfig, setModalConfig] = useState({
        isOpen: false,
        title: "",
        message: "",
        onConfirm: null
    });

    // Theme State (기존 유지)
    const [customTheme, setCustomTheme] = useState({
        font_import_url: "https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;700&display=swap",
        font_family_base: "'Noto Sans KR', sans-serif",
        main_bg: "#f0f8ff",
        sidebar_bg: "#2c3e50",
        sidebar_text: "#ffffff",
        active_color: "#00cd1b",
        card_bg: "#ffffff"
    });

    // TODO: Auth Context 연결 필요
    const username = "my-username"; 

    // Theme Preset Logic (기존 유지)
    useEffect(() => {
        if (blogTemplate === 'docs') {
            fetchRepos();
            setCustomTheme(prev => ({
                ...prev,
                main_bg: "#ffffff",
                sidebar_bg: "#f5f6fa",
                sidebar_text: "#333333",
                active_color: "#7253ed",
                card_bg: "#ffffff"
            }));
        } else {
            setCustomTheme(prev => ({
                ...prev,
                main_bg: "#f0f8ff",
                sidebar_bg: "#2c3e50",
                sidebar_text: "#ffffff",
                active_color: "#00cd1b",
                card_bg: "#ffffff"
            }));
        }
    }, [blogTemplate, fetchRepos]);

    // [Modified] 배포 요청 함수 (isForce 인자 추가)
    const handleDeploy = async (isForce = false) => {
        // Validation
        if (!blogTitle.trim()) {
            alert("블로그 제목을 입력해주세요.");
            return;
        }
        if (blogTemplate === 'docs' && !repositoryName) {
            alert("연동할 레포지토리를 선택해주세요.");
            return;
        }

        // 모달 닫기 (재시도인 경우)
        if (isForce) {
            setModalConfig(prev => ({ ...prev, isOpen: false }));
        }

        setIsLoading(true);

        try {
            const token = localStorage.getItem('access_token');
            const API_BASE_URL = import.meta.env.VITE_API_URL;

            let urlPath = '';
            let payload = {};

            // 공통 Payload 구성
            if (blogTemplate === 'tech') {
                urlPath = '/blog/main';
                payload = {
                    blog_title: blogTitle,
                    blog_tagline: blogTagline || "My Awesome Tech Blog",
                    description: blogDescription,
                    author_name: nickname || username,
                    author_email: email || null,
                    theme_settings: customTheme,
                    github_username: username,
                    is_force: isForce // [New] 강제 플래그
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
                    theme_settings: customTheme,
                    is_force: isForce // [New] 강제 플래그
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

            // [Core Logic] 에러 핸들링
            if (!response.ok) {
                const errorData = await response.json();
                
                // 409 Conflict: 이미 존재함 -> 모달 띄우기
                if (response.status === 409) {
                    setModalConfig({
                        isOpen: true,
                        title: "⚠️ Blog Already Exists",
                        message: `해당 블로그(또는 브랜치)가 이미 존재합니다.\n기존 내용을 삭제하고 덮어씌우시겠습니까?\n(이 작업은 되돌릴 수 없습니다)`,
                        onConfirm: () => handleDeploy(true) // 재귀 호출 (Force=true)
                    });
                    return; // 여기서 함수 종료 (로딩 상태 유지 or 해제 선택 가능)
                }

                throw new Error(errorData.detail || `Server Error: ${response.status}`);
            }

            const data = await response.json();
            alert(`🎉 배포가 성공적으로 시작되었습니다!\nTask ID: ${data.task_id}`);

        } catch (error) {
            console.error("❌ Deployment Error:", error);
            alert(`배포 요청 실패: ${error.message}`);
        } finally {
            // 모달이 열린 상태가 아닐 때만 로딩 해제 (모달 뒤 흐름 유지를 위해)
            if (!modalConfig.isOpen) { 
                setIsLoading(false);
            }
        }
    };

    return (
        <>
            <FloatingBackButton />
            
            {/* [New] Confirm Modal */}
            <ConfirmModal 
                isOpen={modalConfig.isOpen}
                title={modalConfig.title}
                message={modalConfig.message}
                onClose={() => {
                    setModalConfig(prev => ({ ...prev, isOpen: false }));
                    setIsLoading(false); // 취소 시 로딩 해제
                }}
                onConfirm={modalConfig.onConfirm}
                confirmText="Overwrite (Force)"
                isProcessing={isLoading} 
            />

            <div className="h-screen bg-gray-50 flex overflow-hidden">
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
                    onDeploy={() => handleDeploy(false)} // 최초 시도: Force False
                    isLoading={isLoading}
                />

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