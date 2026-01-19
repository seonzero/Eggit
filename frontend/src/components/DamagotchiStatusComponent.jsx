import useUserStore from '../store/useUserStore';
import { GROWTH_STAGES } from '../data/mockData';

/**
 * 다마고찌 상태 컴포넌트
 * 성장 단계, 레벨, 경험치 표시
 */
const DamagotchiStatusComponent = () => {
    const { avatar } = useUserStore();

    const expPercentage = (avatar.exp / avatar.maxExp) * 100;
    const stageName = GROWTH_STAGES[avatar.stage]?.name || '알';

    return (
        <div className="bg-white/95 backdrop-blur-sm rounded-xl p-5 shadow-lg border-2 border-violet-200">
            {/* 헤더 */}
            <h3 className="font-bold text-gray-700 text-base mb-4 pb-2 border-b border-violet-100">
                🥚 다마고찌 상태
            </h3>

            {/* 성장 단계 & 레벨 */}
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <span className="text-2xl">
                        {avatar.stage === 'EGG' && '🥚'}
                        {avatar.stage === 'BABY' && '🐣'}
                        {avatar.stage === 'ADULT' && '🐥'}
                    </span>
                    <div>
                        <div className="font-bold text-gray-700">LV. {avatar.level}</div>
                        <div className="text-xs text-violet-500">{stageName}</div>
                    </div>
                </div>

                {/* 성장 단계 인디케이터 */}
                <div className="flex gap-1">
                    <div className={`w-3 h-3 rounded-full ${avatar.stage === 'EGG' ? 'bg-violet-500' : 'bg-violet-200'}`}></div>
                    <div className={`w-3 h-3 rounded-full ${avatar.stage === 'BABY' ? 'bg-violet-500' : 'bg-violet-200'}`}></div>
                    <div className={`w-3 h-3 rounded-full ${avatar.stage === 'ADULT' ? 'bg-violet-500' : 'bg-violet-200'}`}></div>
                </div>
            </div>

            {/* 경험치 바 */}
            <div className="space-y-1">
                <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>EXP</span>
                    <span>{avatar.exp} / {avatar.maxExp}</span>
                </div>
                <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                    <div
                        className="h-full bg-gradient-to-r from-violet-400 to-purple-500 rounded-full transition-all duration-500"
                        style={{ width: `${expPercentage}%` }}
                    ></div>
                </div>
            </div>
        </div>
    );
};

export default DamagotchiStatusComponent;
