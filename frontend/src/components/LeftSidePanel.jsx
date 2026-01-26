import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { PlusSquare, PenTool, ExternalLink, BarChart2, MessageCircle, Calendar } from 'lucide-react';
import useUserStore from '../store/useUserStore';
import { Panel, ActionButton } from './CommonUI';
import TitleLogo from '../assets/images/TitleLogo.png';

// Dynamically import all avatar images
const avatarImages = import.meta.glob('../assets/images/**/*.png', { eager: true });

// 동물 이름 매핑 (match_type -> 동물 이름)
const animalNames = {
    "LAG": "토끼",
    "LAS": "햄스터",
    "LBG": "고양이",
    "LBS": "다람쥐",
    "VAG": "강아지",
    "VAS": "여우",
    "VBG": "펭귄",
    "VBS": "라쿤"
};

// 성장 단계에 따른 접두사
const getAnimalNameWithPrefix = (matchType, growthStage) => {
    const baseName = animalNames[matchType] || "동물";

    if (growthStage === "ADULT") {
        return `멋진 ${baseName}`;
    } else if (growthStage === "CHILD") {
        return `귀여운 ${baseName}`;
    } else {
        return baseName;
    }
};

const LeftSidePanel = () => {
    const navigate = useNavigate();
    const { user } = useUserStore();
    const [hasBlog, setHasBlog] = useState(false);
    const [avatarData, setAvatarData] = useState(null);
    const [analytics, setAnalytics] = useState({ totalCommits: 0, totalPosts: 0 });
    const [activity, setActivity] = useState([]);

    const getAvatarImageSrc = (data) => {
        if (!data) return null;

        let stage = data.growth_stage ? data.growth_stage.toUpperCase() : 'EGG';
        const code = data.match_type || 'LAG';

        let pathKey = '';

        if (stage === 'EGG') {
            pathKey = '../assets/images/egg/egg.png';
        } else if (stage === 'MASTER') {
            pathKey = '../assets/images/master/master.png';
        } else if (stage === 'BABY' || stage === 'CHILD') {
            pathKey = `../assets/images/child/${code}.png`;
        } else if (stage === 'ADULT') {
            pathKey = `../assets/images/adult/${code}.png`;
        } else {
            pathKey = '../assets/images/egg/egg.png';
        }

        const mod = avatarImages[pathKey];
        return mod ? mod.default : null;
    };

    const loadData = () => {
        const token = localStorage.getItem('access_token');
        if (!token) return;

        axios.get(`${import.meta.env.VITE_API_URL}/blog/check`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(res => setHasBlog(res.data.exists)).catch(e => setHasBlog(false));

        axios.get(`${import.meta.env.VITE_API_URL}/avatar/me`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(res => setAvatarData(res.data)).catch(e => console.error(e));

        axios.get(`${import.meta.env.VITE_API_URL}/analytics`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(res => setAnalytics(res.data)).catch(e => console.error(e));

        axios.get(`${import.meta.env.VITE_API_URL}/activity`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(res => setActivity(res.data)).catch(e => console.error(e));
    };

    useEffect(() => {
        loadData();
        const interval = setInterval(loadData, 10000);
        return () => clearInterval(interval);
    }, []);

    const avatarImageSrc = getAvatarImageSrc(avatarData);
    const avatarName = avatarData ? getAnimalNameWithPrefix(avatarData.match_type, avatarData.growth_stage) : '알';

    return (
        <div className="flex flex-col h-full space-y-4 overflow-hidden">
            {/* Logo Section */}
            <div
                className="flex-shrink-0 h-14 flex items-center justify-center bg-white border-2 border-gray-200 rounded-xl shadow-sm overflow-hidden p-2 cursor-pointer transition-transform hover:scale-105 active:scale-95"
                onClick={() => navigate('/')}
            >
                <img src={TitleLogo} alt="EGGIT Logo" className="h-full w-auto object-contain" />
            </div>

            {/* Profile Section */}
            <Panel className="flex-shrink-0 rounded-xl">
                <div className="flex items-center space-x-3 mb-4">
                    <div className="w-14 h-14 relative bg-gray-200 rounded-full overflow-hidden border-2 border-gray-100 shadow-sm">
                        {avatarImageSrc ? (
                            <img src={avatarImageSrc} alt="avatar" className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-2xl text-gray-400">👤</div>
                        )}
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 overflow-hidden mb-1">
                            <span className="font-bold text-gray-800 truncate text-base">
                                {user?.username || 'Guest'}
                            </span>
                            <div className="px-2 py-0.5 bg-blue-50 text-blue-600 text-[10px] font-bold rounded-full border border-blue-100 whitespace-nowrap">
                                Lv.{avatarData?.level || 1}
                            </div>
                        </div>
                        <div className="text-xs text-gray-500 truncate mb-2">{avatarName}</div>
                        <div>
                            <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden mb-1">
                                <div
                                    className="h-full bg-gradient-to-r from-blue-400 to-indigo-500 transition-all duration-1000"
                                    style={{ width: `${(avatarData?.exp / avatarData?.max_exp) * 100 || 0}%` }}
                                ></div>
                            </div>
                            <div className="flex justify-between text-[10px] text-gray-400 font-bold uppercase tracking-tighter">
                                <span>Exp</span>
                                <span>{avatarData?.exp || 0} / {avatarData?.max_exp || 10}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-2 mb-2">
                    <ActionButton icon={PlusSquare} label="생성" onClick={() => navigate('/blog/create')} />
                    <ActionButton icon={PenTool} label="글쓰기" primary onClick={() => navigate('/blog/post')} />
                </div>

                <button
                    onClick={() => user?.username && window.open(`https://${user.username}.github.io`, '_blank')}
                    disabled={!hasBlog}
                    className={`w-full py-4 rounded-lg border-2 text-base font-bold transition-colors flex items-center justify-center gap-2
                        ${hasBlog
                            ? 'bg-gray-50 hover:bg-gray-100 border-gray-300 text-gray-700 hover:border-gray-400 cursor-pointer'
                            : 'bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed opacity-70'
                        }`}
                >
                    <span>내 블로그</span>
                    <ExternalLink size={20} />
                </button>
            </Panel>

            {/* Analytics Section */}
            <Panel className="flex-1 rounded-xl min-h-0">
                <div className="h-full flex flex-col space-y-4 overflow-y-auto">
                    <div className="grid grid-cols-2 gap-2">
                        <div className="bg-gray-50 rounded p-3 text-center border border-gray-200">
                            <div className="text-gray-500 text-xs flex justify-center items-center mb-1">
                                <BarChart2 size={12} className="mr-1" /> Commits
                            </div>
                            <div className="font-black text-xl text-gray-800">{analytics.totalCommits.toLocaleString()}</div>
                        </div>
                        <div className="bg-gray-50 rounded p-3 text-center border border-gray-200">
                            <div className="text-gray-500 text-xs flex justify-center items-center mb-1">
                                <MessageCircle size={12} className="mr-1" /> Posts
                            </div>
                            <div className="font-black text-xl text-gray-800">{analytics.totalPosts}</div>
                        </div>
                    </div>

                    <div className="border border-gray-200 rounded p-3 bg-white">
                        <div className="text-xs font-bold text-gray-600 mb-2 flex items-center">
                            <Calendar size={12} className="mr-1" /> Activity
                        </div>
                        <div className="flex justify-center flex-wrap gap-1">
                            {activity.map((day, i) => {
                                const intensity =
                                    day.level === 0 ? 'bg-gray-100' :
                                        day.level === 1 ? 'bg-green-200' :
                                            day.level === 2 ? 'bg-green-300' :
                                                day.level === 3 ? 'bg-green-400' : 'bg-green-500';
                                return <div key={i} className={`w-2.5 h-2.5 rounded-sm ${intensity}`} title={day.date}></div>;
                            })}
                        </div>
                    </div>
                </div>
            </Panel>
        </div>
    );
};

export default LeftSidePanel;
