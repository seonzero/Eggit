import { useState, useEffect } from 'react';
import axios from 'axios';
import { Panel } from './CommonUI';

// Dynamically import all avatar images
const avatarImages = import.meta.glob('../assets/images/**/*.png', { eager: true });

// [중앙] 다마고찌 미니홈
const MainCenterPanel = () => {
    const [avatarData, setAvatarData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem('access_token');
        if (!token) return;

        // actual API call
        axios.get(`${import.meta.env.VITE_API_URL}/avatar/me`, {
            headers: { Authorization: `Bearer ${token}` }
        })
            .then(res => {
                setAvatarData(res.data);
                setLoading(false);
            })
            .catch(err => {
                console.error('Avatar API Error:', err);
                // 백엔드 연동 전 or 에러 시 임시 데이터 (EGG)
                setAvatarData({ stage: 'EGG', exp: 0, maxExp: 100, statusMessage: '서버 연결 실패...' });
                setLoading(false);
            });
    }, []);

    const getAvatarSrc = (data) => {
        if (!data) return null;

        let stage = data.growth_stage ? data.growth_stage.toUpperCase() : 'EGG';
        // API에서 match_type을 받아서 사용 (VBS, LAG 등)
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
            // Fallback
            pathKey = '../assets/images/egg/egg.png';
        }

        const mod = avatarImages[pathKey];
        return mod ? mod.default : null;
    };

    if (loading) {
        return (
            <Panel title="My Coding Space" className="h-full rounded-xl border-gray-400 shadow-md">
                <div className="h-full flex items-center justify-center text-gray-400">
                    Loading...
                </div>
            </Panel>
        );
    }

    const expPercent = avatarData ? (avatarData.exp / (avatarData.maxExp || 100)) * 100 : 0;
    const avatarSrc = getAvatarSrc(avatarData);

    return (
        <Panel
            title="My Coding Space"
            className="h-full rounded-xl border-gray-400 shadow-md"
            headerAction={
                <div className="text-sm font-bold text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
                    EXP +{avatarData?.today_exp || 0} today
                </div>
            }
        >
            <div className="h-full flex flex-col">
                {/* Status Bar */}
                <div className="flex items-center space-x-4 mb-6 bg-white p-3 rounded-lg border border-gray-200">
                    <span className="font-bold text-gray-600">Growth Stage</span>
                    <div className="flex-1 h-3 bg-gray-100 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-gradient-to-r from-green-400 to-blue-500 transition-all duration-500"
                            style={{ width: `${expPercent}%` }}
                        ></div>
                    </div>
                    <span className="text-sm font-bold text-gray-500">
                        {Math.round(expPercent)}% to Next Level
                    </span>
                </div>

                {/* Interactive Room Area */}
                <div className="flex-1 bg-gray-100 rounded-xl border-2 border-dashed border-gray-300 relative overflow-hidden">
                    {/* Background Grid */}
                    <div
                        className="absolute inset-0 opacity-10"
                        style={{
                            backgroundImage: 'radial-gradient(#000 1px, transparent 1px)',
                            backgroundSize: '20px 20px'
                        }}
                    ></div>

                    {/* Avatar Area */}
                    <div className="absolute inset-0 flex items-center justify-center">
                        <div className="relative group">
                            {/* Avatar Circle Container */}
                            <div className="w-64 h-64 flex items-center justify-center transition-transform duration-500 hover:scale-105">
                                {avatarSrc ? (
                                    <img
                                        src={avatarSrc}
                                        alt="My Avatar"
                                        className="h-full w-full object-contain drop-shadow-xl animate-bounce-slow"
                                    />
                                ) : (
                                    <span className="text-6xl">🥚</span>
                                )}
                            </div>

                            {/* Speech Bubble */}
                            <div className="absolute -top-6 -right-6 bg-white px-4 py-2 rounded-xl border-2 border-gray-800 shadow-lg max-w-[200px] z-10 transform transition-all duration-300 opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0">
                                <p className="font-bold text-gray-800 text-sm break-keep">
                                    {avatarData?.statusMessage || '오늘도 코딩 화이팅!'}
                                </p>
                                <div className="absolute bottom-0 left-4 transform translate-y-1/2 rotate-45 w-3 h-3 bg-white border-r-2 border-b-2 border-gray-800"></div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </Panel>
    );
};

export default MainCenterPanel;
