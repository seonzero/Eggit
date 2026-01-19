import useUserStore from '../store/useUserStore';

/**
 * 경험치 내역 컴포넌트
 * 기획서: 기록 활동으로 얻은 경험치 내역
 */
const ExpHistoryComponent = () => {
    const { expHistory } = useUserStore();

    return (
        <div className="bg-white/95 backdrop-blur-sm rounded-xl p-5 shadow-lg border-2 border-violet-200">
            {/* 헤더 */}
            <h3 className="font-bold text-gray-700 text-base mb-4 pb-2 border-b border-violet-100">
                📊 경험치 내역
            </h3>

            {/* 경험치 리스트 */}
            <div className="space-y-2 max-h-40 overflow-y-auto">
                {expHistory.length === 0 ? (
                    <p className="text-sm text-gray-400 text-center py-4">
                        아직 활동 내역이 없어요
                    </p>
                ) : (
                    expHistory.map((item) => (
                        <div key={item.id} className="flex items-center justify-between text-sm py-1.5 border-b border-gray-50 last:border-0">
                            <div className="flex items-center gap-2">
                                <span className="text-violet-500">✦</span>
                                <span className="text-gray-700">{item.action}</span>
                            </div>
                            <span className="font-medium text-green-500">+{item.exp} EXP</span>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default ExpHistoryComponent;
