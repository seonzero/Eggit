import { Panel } from './CommonUI';

// [중앙] 다마고찌 미니홈 (가장 큰 영역)
const MainCenterPanel = () => {
    return (
        <Panel
            title="My Coding Space"
            className="h-full rounded-xl border-gray-400 shadow-md"
            headerAction={<div className="text-sm font-bold text-blue-600 bg-blue-50 px-3 py-1 rounded-full">EXP +15 today</div>}
        >
            <div className="h-full flex flex-col">
                {/* Status Bar */}
                <div className="flex items-center space-x-4 mb-6 bg-white p-3 rounded-lg border border-gray-200">
                    <span className="font-bold text-gray-600">Growth Stage</span>
                    <div className="flex-1 h-3 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full w-[70%] bg-gradient-to-r from-green-400 to-blue-500"></div>
                    </div>
                    <span className="text-sm font-bold text-gray-500">70% to Next Level</span>
                </div>

                {/* Interactive Room Area */}
                <div className="flex-1 bg-gray-100 rounded-xl border-2 border-dashed border-gray-300 relative overflow-hidden group">

                    {/* Background Grid Pattern */}
                    <div className="absolute inset-0 opacity-10"
                        style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '20px 20px' }}>
                    </div>

                    {/* Avatar Area */}
                    <div className="absolute inset-0 flex items-center justify-center">
                        <div className="relative">
                            <div className="w-48 h-48 bg-white border-4 border-gray-800 rounded-full flex items-center justify-center shadow-xl animate-bounce-slow">
                                <span className="text-4xl">🐣</span>
                            </div>
                            {/* Speech Bubble */}
                            <div className="absolute -top-12 -right-12 bg-white px-4 py-2 rounded-xl border-2 border-gray-800 shadow-lg">
                                <p className="font-bold text-gray-800 text-sm">"코드 좀 짰어?"</p>
                                <div className="absolute bottom-0 left-4 transform translate-y-1/2 rotate-45 w-3 h-3 bg-white border-r-2 border-b-2 border-gray-800"></div>
                            </div>
                        </div>
                    </div>

                    {/* Room Controls (Bottom Overlay) */}
                    <div className="absolute bottom-6 left-0 right-0 flex justify-center space-x-4">
                        {['밥주기', '쓰다듬기', '청소하기'].map((action, i) => (
                            <button key={i} className="px-4 py-2 bg-white border-2 border-gray-300 rounded-full shadow-sm hover:scale-105 transition-transform text-sm font-bold text-gray-600">
                                {action}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </Panel>
    );
};

export default MainCenterPanel;
