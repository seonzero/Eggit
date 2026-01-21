import { useState, useEffect } from 'react';
import axios from 'axios';
import { Panel } from './CommonUI';

// [중앙] 다마고찌 미니홈
const MainCenterPanel = () => {
    const [avatarData, setAvatarData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // TODO: 백엔드 API 연동
        // axios.get(`${import.meta.env.VITE_API_URL}/api/avatar`, {
        //     headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        // })
        // .then(res => {
        //     setAvatarData(res.data);
        //     setLoading(false);
        // })
        // .catch(err => {
        //     console.error('Avatar API Error:', err);
        //     setLoading(false);
        // });

        // 프로토타입: 더미 데이터
        setTimeout(() => {
            setAvatarData({
                level: 3,
                exp: 65,
                maxExp: 100,
                stage: 'BABY',
                statusMessage: '오늘 커밋은 정말 멋졌어! 🎉',
                todayExp: 15
            });
            setLoading(false);
        }, 500);
    }, []);

    if (loading) {
        return (
            <Panel title="My Coding Space" className="h-full rounded-xl border-gray-400 shadow-md">
                <div className="h-full flex items-center justify-center text-gray-400">
                    Loading...
                </div>
            </Panel>
        );
    }

    const expPercent = avatarData ? (avatarData.exp / avatarData.maxExp) * 100 : 0;

    return (
        <Panel
            title="My Coding Space"
            className="h-full rounded-xl border-gray-400 shadow-md"
            headerAction={
                <div className="text-sm font-bold text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
                    EXP +{avatarData?.todayExp || 0} today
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
                        <div className="relative">
                            <div className="w-48 h-48 bg-white border-4 border-gray-800 rounded-full flex items-center justify-center shadow-xl animate-bounce-slow">
                                <span className="text-4xl">
                                    {avatarData?.stage === 'EGG' ? '🥚' : avatarData?.stage === 'BABY' ? '🐣' : '🐥'}
                                </span>
                            </div>
                            {/* Speech Bubble */}
                            <div className="absolute -top-12 -right-12 bg-white px-4 py-2 rounded-xl border-2 border-gray-800 shadow-lg max-w-xs">
                                <p className="font-bold text-gray-800 text-sm">
                                    {avatarData?.statusMessage || '코드 좀 짰어?'}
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
