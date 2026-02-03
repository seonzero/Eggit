import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { List, ArrowLeft, ExternalLink } from 'lucide-react';
import useUserStore from '../../store/useUserStore';
import useNotificationStore from '../../store/useNotificationStore';
import { Panel } from '../common/CommonUI';
import BlogCalendar from '../left/BlogCalendar';
import apiClient from '../../utils/apiClient';

// Sub-components
import UserProfileSection from '../left/UserProfileSection';
import BlogActionsSection from '../left/BlogActionsSection';

// Dynamically import all avatar images
const avatarImages = import.meta.glob('../../assets/images/**/*.png', { eager: true });

// 동물 이름 매핑 (match_type -> 동물 이름)
const animalNames = {
    "LAG": "토끼", "LAS": "햄스터", "LBG": "고양이", "LBS": "다람쥐",
    "VAG": "강아지", "VAS": "여우", "VBG": "펭귄", "VBS": "라쿤"
};

const getAnimalNameWithPrefix = (matchType, growthStage) => {
    if (growthStage === "MASTER") return "마스터";
    const baseName = animalNames[matchType] || "동물";
    if (growthStage === "ADULT") return `멋진 ${baseName}`;
    if (growthStage === "CHILD") return `귀여운 ${baseName}`;
    return baseName;
};

const LeftSidePanel = ({ isMe = true, targetUserId = null }) => {
    const navigate = useNavigate();
    const { user: currentUser } = useUserStore();
    const [targetUser, setTargetUser] = useState(null);
    const [hasBlog, setHasBlog] = useState(false);
    const [avatarData, setAvatarData] = useState(null);
    const [isCharging, setIsCharging] = useState(false);
    const [showLevelUp, setShowLevelUp] = useState(false);
    const [hasLoaded, setHasLoaded] = useState(false);

    // 플립 카드 상태
    const [isFlipped, setIsFlipped] = useState(false);
    const [blogs, setBlogs] = useState([]);
    const [loadingBlogs, setLoadingBlogs] = useState(false);

    const { evolution, showEvolution } = useNotificationStore();
    const prevLevelRef = useRef(null);
    const prevStageRef = useRef(null);

    const getAvatarImageSrc = (data) => {
        if (!data) return null;
        let stage = data.growth_stage ? data.growth_stage.toUpperCase() : 'EGG';
        if (isMe && evolution.show && evolution.animStage !== 'result') stage = 'CHILD';
        const code = data.match_type || 'LAG';
        let pathKey = '';
        if (stage === 'EGG') pathKey = '../../assets/images/egg/egg.png';
        else if (stage === 'CHILD') pathKey = `../../assets/images/child/${code}.png`;
        else if (stage === 'ADULT') pathKey = `../../assets/images/adult/${code}.png`;
        else if (stage === 'MASTER') pathKey = `../../assets/images/master/master.png`;
        return avatarImages[pathKey]?.default || null;
    };

    useEffect(() => {
        const effectiveUserId = isMe ? null : targetUserId;
        const checkUrl = effectiveUserId ? `/blog/check?user_id=${effectiveUserId}` : `/blog/check`;
        const avatarUrl = effectiveUserId ? `/avatar/user/${effectiveUserId}` : `/avatar/me`;
        const userUrl = effectiveUserId ? `/users/${effectiveUserId}` : `/users/me`;

        apiClient.get(checkUrl).then(res => setHasBlog(res.data.exists)).catch(() => setHasBlog(false));

        apiClient.get(avatarUrl)
            .then(res => {
                const newData = res.data;
                const newStage = newData.growth_stage ? newData.growth_stage.toUpperCase() : 'EGG';
                const isEvolution = isMe && prevStageRef.current && prevStageRef.current !== newStage && (newStage === 'ADULT' || newStage === 'MASTER');

                if (isEvolution) {
                    const code = newData.match_type || 'LAG';
                    const isMaster = newStage === 'MASTER';

                    const childImg = isMaster
                        ? avatarImages[`../../assets/images/adult/${code}.png`]?.default
                        : avatarImages[`../../assets/images/child/${code}.png`]?.default;

                    const adultImg = isMaster
                        ? avatarImages[`../../assets/images/master/master.png`]?.default
                        : avatarImages[`../../assets/images/adult/${code}.png`]?.default;

                    showEvolution(code, childImg, adultImg, isMaster);
                } else if (isMe && prevLevelRef.current !== null && newData.level > prevLevelRef.current) {
                    setShowLevelUp(true);
                    setTimeout(() => setShowLevelUp(false), 2000);
                }

                prevLevelRef.current = newData.level;
                prevStageRef.current = newStage;
                setAvatarData(newData);
            })
            .catch(e => console.error(e));

        if (!isMe) {
            apiClient.get(userUrl).then(res => setTargetUser(res.data)).catch(e => console.error(e));
        } else {
            setTargetUser(currentUser);
        }

        setTimeout(() => setHasLoaded(true), 300);
    }, [isMe, targetUserId, currentUser, showEvolution]);

    // 블로그 목록 가져오기
    const fetchBlogs = async () => {
        if (!isMe || blogs.length > 0) return;

        setLoadingBlogs(true);
        try {
            const response = await apiClient.get('/blog/blogs');
            setBlogs(response.data || []);
        } catch (error) {
            console.error('Failed to fetch blogs:', error);
            setBlogs([]);
        } finally {
            setLoadingBlogs(false);
        }
    };

    // 플립 핸들러
    const handleFlipClick = async () => {
        if (!hasBlog || !isMe) return;

        if (!isFlipped) {
            await fetchBlogs();
        }
        setIsFlipped(!isFlipped);
    };

    // 블로그 방문
    const visitBlog = (username, repoName) => {
        // 메인 tech 블로그: username.github.io
        // 서브 docs 블로그: username.github.io/reponame/
        const isMainBlog = repoName.toLowerCase() === `${username}.github.io`;
        const url = isMainBlog
            ? `https://${username}.github.io`
            : `https://${username}.github.io/${repoName}/`;

        window.open(url, '_blank');
    };

    const avatarSrc = getAvatarImageSrc(avatarData);
    const animalName = avatarData ? getAnimalNameWithPrefix(avatarData.match_type, avatarData.growth_stage) : '알';

    return (
        <div className="h-full flex flex-col gap-4" style={{ perspective: '2000px' }}>
            {/* Flip Card Container */}
            <div
                className={`flip-panel-inner ${isFlipped ? 'flipped' : ''}`}
                style={{
                    transformStyle: 'preserve-3d',
                    transition: 'transform 0.8s cubic-bezier(0.4, 0, 0.2, 1)',
                    position: 'relative'
                }}
            >
                {/* Front Side - Profile & Actions */}
                <div
                    className="flip-panel-face"
                    style={{
                        backfaceVisibility: 'hidden',
                        transform: 'rotateY(0deg)',
                        position: isFlipped ? 'absolute' : 'relative',
                        width: '100%'
                    }}
                >
                    <Panel className="flex-shrink-0">
                        <UserProfileSection
                            avatarSrc={avatarSrc}
                            level={avatarData?.level || 0}
                            experience={avatarData?.experience || 0}
                            maxExperience={avatarData?.max_experience || 100}
                            animalName={animalName}
                            username={targetUser?.username || '...'}
                            showLevelUp={showLevelUp}
                            isCharging={isCharging}
                            hasLoaded={hasLoaded}
                        />

                        <BlogActionsSection
                            isMe={isMe}
                            needsHome={!isMe}
                            onHomeClick={() => navigate('/', { state: { showLoading: true } })}
                            onNavigate={navigate}
                            onVisitBlog={handleFlipClick}
                            hasBlog={hasBlog}
                        />

                        {/* 플립 버튼 추가 (블로그가 여러 개일 때만) */}
                        {isMe && hasBlog && (
                            <div className="mt-2">
                                <button
                                    onClick={handleFlipClick}
                                    className="w-full py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2"
                                >
                                    <List size={14} />
                                    <span>모든 블로그 보기</span>
                                </button>
                            </div>
                        )}
                    </Panel>
                </div>

                {/* Back Side - Blog List */}
                <div
                    className="flip-panel-face"
                    style={{
                        backfaceVisibility: 'hidden',
                        transform: 'rotateY(180deg)',
                        position: isFlipped ? 'relative' : 'absolute',
                        width: '100%'
                    }}
                >
                    <Panel className="flex-shrink-0">
                        {/* Header */}
                        <div className="flex items-center justify-between mb-4 pb-3 border-b-2 border-indigo-200">
                            <h3 className="text-lg font-black text-gray-800 flex items-center gap-2">
                                <List size={20} className="text-indigo-600" />
                                내 블로그 목록
                            </h3>
                            <button
                                onClick={() => setIsFlipped(false)}
                                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                            >
                                <ArrowLeft size={18} className="text-gray-600" />
                            </button>
                        </div>

                        {/* Blog List */}
                        <div className="space-y-3 max-h-[400px] overflow-y-auto custom-scrollbar pr-2">
                            {loadingBlogs ? (
                                <div className="text-center py-12 text-gray-400">
                                    <div className="animate-spin w-8 h-8 border-3 border-gray-300 border-t-indigo-500 rounded-full mx-auto mb-3"></div>
                                    <p className="text-sm font-medium">블로그 목록 불러오는 중...</p>
                                </div>
                            ) : blogs.length === 0 ? (
                                <div className="text-center py-12 text-gray-400">
                                    <p className="text-sm font-medium">생성된 블로그가 없습니다</p>
                                    <p className="text-xs mt-2">블로그 생성 버튼을 눌러 시작하세요!</p>
                                </div>
                            ) : (
                                blogs.map((blog) => (
                                    <button
                                        key={blog.id}
                                        onClick={() => visitBlog(blog.owner, blog.repo_name)}
                                        className="w-full p-4 bg-gradient-to-br from-white to-gray-50 hover:from-indigo-50 hover:to-indigo-100 border-2 border-gray-200 hover:border-indigo-400 rounded-xl text-left transition-all group shadow-sm hover:shadow-md"
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex-1 min-w-0">
                                                <p className="text-base font-bold text-gray-800 truncate mb-2">
                                                    {blog.repo_name}
                                                </p>
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className={`text-xs font-black px-2 py-1 rounded-lg ${blog.theme_type === 'chirpy'
                                                            ? 'bg-indigo-500 text-white'
                                                            : 'bg-emerald-500 text-white'
                                                        }`}>
                                                        {blog.theme_type === 'chirpy' ? 'TECH BLOG' : 'DOCS BLOG'}
                                                    </span>
                                                    <span className="text-xs text-gray-500 font-medium">
                                                        📁 {blog.default_branch}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-gray-400 mt-2 font-mono">
                                                    🌐 {blog.repo_name.toLowerCase() === `${blog.owner}.github.io`
                                                        ? `${blog.owner}.github.io`
                                                        : `${blog.owner}.github.io/${blog.repo_name}/`
                                                    }
                                                </p>
                                            </div>
                                            <ExternalLink
                                                size={18}
                                                className="text-gray-400 group-hover:text-indigo-600 flex-shrink-0 mt-1 transition-colors"
                                            />
                                        </div>
                                    </button>
                                ))
                            )}
                        </div>
                    </Panel>
                </div>
            </div>

            {/* Calendar Section (항상 표시) */}
            <Panel className="flex-1 flex flex-col overflow-hidden">
                <BlogCalendar userId={isMe ? null : targetUserId} />
            </Panel>

            {/* CSS for flip animation */}
            <style jsx>{`
                .flip-panel-inner.flipped {
                    transform: rotateY(180deg);
                }
                
                .custom-scrollbar::-webkit-scrollbar {
                    width: 6px;
                }
                
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: #f1f5f9;
                    border-radius: 3px;
                }
                
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: #cbd5e1;
                    border-radius: 3px;
                }
                
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: #94a3b8;
                }
            `}</style>
        </div>
    );
};

export default LeftSidePanel;
