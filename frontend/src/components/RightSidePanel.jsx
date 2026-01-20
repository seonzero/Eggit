import { useNavigate } from 'react-router-dom';
import { CheckCircle, BarChart2, MessageCircle, Calendar, Bell, Settings, FileText, Send } from 'lucide-react';
import { Panel } from './CommonUI';

// [우측] 퀘스트 & 통계 패널
const RightSidePanel = () => {
    const navigate = useNavigate();
    const quests = [
        { id: 1, text: "1일 1커밋 달성", exp: 50, done: true },
        { id: 2, text: "기술 문서(Docs) 정리", exp: 100, done: false },
        { id: 3, text: "블로그 포스팅 작성", exp: 200, done: false },
    ];

    return (
        <div className="flex flex-col h-full space-y-4">

            {/* 0. Utility Buttons (Header 대체) */}
            <div className="flex-shrink-0 h-14 bg-white border-2 border-gray-200 rounded-xl shadow-sm flex items-center justify-around px-2">
                <button className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors" title="알림">
                    <Bell size={20} />
                </button>
                <button className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors" title="설정">
                    <Settings size={20} />
                </button>
                <button className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors" title="개발자 피드백">
                    <Send size={20} />
                </button>
                <button
                    onClick={() => navigate('/test')}
                    className="p-2 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-full transition-colors"
                    title="개발자 성향 테스트"
                >
                    <FileText size={20} />
                </button>
            </div>

            {/* 1. Quest Board (상단 flex-1을 주어 남는 공간 활용) */}
            <Panel title="Quest Board" className="flex-1 rounded-xl min-h-[300px]">
                <div className="flex flex-col h-full space-y-4">

                    <div className="space-y-3">
                        <div className="flex items-center justify-between text-sm text-gray-500 mb-1">
                            <span>Daily Missions</span>
                            <span>1/3 Completed</span>
                        </div>
                        {quests.map((q) => (
                            <div key={q.id} className={`p-3 rounded-lg border-2 transition-all cursor-pointer hover:border-gray-400 flex items-start justify-between
                ${q.done ? 'bg-gray-100 border-gray-200 opacity-70' : 'bg-white border-gray-200 shadow-sm'}
              `}>
                                <div className="flex-1">
                                    <p className={`font-bold text-sm ${q.done ? 'line-through text-gray-400' : 'text-gray-800'}`}>{q.text}</p>
                                    <span className="text-xs font-medium text-blue-600">+{q.exp} EXP</span>
                                </div>
                                <div className="mt-1">
                                    {q.done
                                        ? <CheckCircle className="text-green-500" size={18} />
                                        : <div className="w-4 h-4 rounded-full border-2 border-gray-300"></div>
                                    }
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </Panel>

            {/* 2. Analytics (하단 고정) */}
            <Panel title="My Analytics" className="flex-shrink-0 h-auto rounded-xl">
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-2">
                        <div className="bg-gray-50 rounded p-3 text-center border border-gray-200">
                            <div className="text-gray-500 text-xs flex justify-center items-center mb-1"><BarChart2 size={12} className="mr-1" /> Commits</div>
                            <div className="font-black text-xl text-gray-800">1,240</div>
                        </div>
                        <div className="bg-gray-50 rounded p-3 text-center border border-gray-200">
                            <div className="text-gray-500 text-xs flex justify-center items-center mb-1"><MessageCircle size={12} className="mr-1" /> Posts</div>
                            <div className="font-black text-xl text-gray-800">42</div>
                        </div>
                    </div>

                    <div className="border border-gray-200 rounded p-3 bg-white">
                        <div className="text-xs font-bold text-gray-600 mb-2 flex items-center"><Calendar size={12} className="mr-1" /> Activity</div>
                        <div className="flex justify-center flex-wrap gap-1">
                            {[...Array(14)].map((_, i) => (
                                <div key={i} className={`w-2.5 h-2.5 rounded-sm ${i % 2 === 0 ? 'bg-green-200' : 'bg-green-400'}`}></div>
                            ))}
                        </div>
                    </div>
                </div>
            </Panel>

        </div>
    );
};

export default RightSidePanel;
