import React from 'react';

const STATUS = {
    NOT_STARTED: 'NOT_STARTED',
    IN_PROGRESS: 'IN_PROGRESS',
    COMPLETED: 'COMPLETED',
    CLAIMED: 'CLAIMED'
};

const RightSideQuests = ({ quests, isMe, claimingIds, onClaimReward }) => {

    const sortQuests = (questList) => {
        return [...questList].sort((a, b) => {
            const getScore = (status) => {
                if (status === STATUS.COMPLETED) return 1;
                if (status === STATUS.CLAIMED) return 3;
                return 2;
            };
            return getScore(a.status) - getScore(b.status);
        });
    };

    const dailyQuests = sortQuests(quests.filter(q => q.type === 'DAILY'));
    const weeklyQuests = sortQuests(quests.filter(q => q.type === 'WEEKLY'));

    const renderQuestItem = (q, isDaily) => {
        const isCompleted = q.status === STATUS.COMPLETED;
        const isClaimed = q.status === STATUS.CLAIMED;
        const isProcessing = claimingIds.has(q.id);

        const baseClass = isDaily
            ? 'group p-2.5 rounded-xl border transition-all duration-300 relative overflow-hidden'
            : 'p-2.5 rounded-xl border-2 border-dashed transition-all duration-300';

        let stateClass = 'bg-white border-gray-200';

        if (isClaimed) {
            stateClass = isDaily
                ? 'bg-gray-50 border-gray-100 opacity-60 scale-[0.98]'
                : 'bg-indigo-50 border-indigo-100 opacity-60 scale-[0.98]';
        } else if (isCompleted && isMe) {
            stateClass = isDaily
                ? 'bg-blue-50/50 border-blue-400 cursor-pointer shadow-[0_0_15px_rgba(59,130,246,0.2)] hover:scale-[1.02] active:scale-95'
                : 'bg-indigo-50 border-indigo-400 cursor-pointer shadow-[0_0_15px_rgba(79,70,229,0.2)] hover:scale-[1.02] active:scale-95';
        } else if (!isDaily) {
            stateClass = 'bg-indigo-50/30 border-indigo-200';
        }

        const themeColor = isDaily ? 'blue' : 'indigo';
        const textColor = isDaily ? 'text-gray-800' : 'text-indigo-900';
        const doneColor = isDaily ? 'text-gray-400' : 'text-indigo-800';

        const handleClick = (e) => {
            if (isCompleted && !isClaimed && !isProcessing) {
                onClaimReward(q.id, e);
            }
        };

        return (
            <div
                key={q.id}
                onClick={handleClick}
                className={`${baseClass} ${stateClass} ${isProcessing ? 'opacity-50 cursor-wait' : ''}`}
            >
                {isCompleted && isMe && !isClaimed && (
                    <div className={`absolute inset-0 bg-gradient-to-r from-${themeColor}-400/5 to-transparent animate-shimmer pointer-events-none`}></div>
                )}

                <div className="flex items-start gap-2 relative z-10">
                    <div className="mt-1 flex-shrink-0">
                        {isClaimed ? (
                            <span className={`text-${themeColor}-500 text-sm font-black`}>✓</span>
                        ) : isCompleted ? (
                            <div className={`w-2.5 h-2.5 rounded-full bg-${themeColor}-500 ${isProcessing ? 'animate-pulse' : ''}`}></div>
                        ) : (
                            <div className={`w-2 h-2 rounded-full bg-${isDaily ? 'gray' : 'indigo'}-200 mt-1`}></div>
                        )}
                    </div>

                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                            <p className={`font-bold text-sm leading-tight break-words ${isClaimed ? `${doneColor} line-through` : textColor}`}>
                                {q.text || q.title || "제목 없음"}
                            </p>
                            {!isDaily && q.text && q.text.includes('5 days') && (
                                <div className="flex gap-1 ml-0.5">
                                    {[...Array(5)].map((_, i) => {
                                        const checkinCount = q.weekly_checkin_count || 0;
                                        const isFilled = i < checkinCount;
                                        return (
                                            <div key={i} className="relative">
                                                <div
                                                    className={`w-2 h-2 rounded-full transition-all duration-700 ${isFilled
                                                        ? `bg-indigo-500 scale-110`
                                                        : 'bg-indigo-100 scale-100'
                                                        }`}
                                                ></div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                        {isCompleted && isMe && !isClaimed && (
                            <p className={`text-[10px] font-black text-${themeColor}-500 mt-0.5 animate-bounce`}>
                                {isProcessing ? '보상 수령 중...' : '클릭하여 보상 받기! ✨'}
                            </p>
                        )}
                    </div>

                    <div className="flex flex-col items-end flex-shrink-0">
                        <span className={`text-[10px] font-black px-1.5 py-0.5 rounded whitespace-nowrap transition-colors 
                            ${isClaimed ? 'bg-gray-100 text-gray-400' : 'bg-yellow-50 text-yellow-600'}`}>
                            +{q.exp || 10} XP
                        </span>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <div className="flex-1 flex flex-col min-h-0 mb-6">
                <div className="flex items-center justify-between mb-3 px-1">
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
                        <span className="font-black text-gray-800 uppercase tracking-wider text-[11px]">일일 퀘스트</span>
                    </div>
                    <span className="text-[10px] font-bold text-blue-600 bg-blue-100/50 px-2 py-0.5 rounded-full">
                        {dailyQuests.filter(q => q.status === STATUS.CLAIMED).length} / {dailyQuests.length}
                    </span>
                </div>

                <div className="flex-1 overflow-y-auto space-y-3 custom-scrollbar px-1">
                    {dailyQuests.length > 0 ? (
                        dailyQuests.map(q => renderQuestItem(q, true))
                    ) : (
                        <div className="h-full flex items-center justify-center text-gray-300 text-xs text-center leading-relaxed">
                            등록된 일일 퀘스트가 없습니다.<br />나중에 다시 확인해주세요!
                        </div>
                    )}
                </div>
            </div>

            <div className="h-fit flex flex-col min-h-0 pt-4 border-t border-black/5 px-1">
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                        <span className="font-black text-indigo-700 uppercase tracking-wider text-[11px]">주간 도전과제</span>
                    </div>
                    <span className="text-[10px] font-bold text-indigo-600 bg-indigo-100/50 px-2 py-0.5 rounded-full">
                        {weeklyQuests.filter(q => q.status === STATUS.CLAIMED).length} / {weeklyQuests.length}
                    </span>
                </div>
                <div className="space-y-3">
                    {weeklyQuests.map(q => renderQuestItem(q, false))}
                </div>
            </div>
        </div>
    );
};

export default RightSideQuests;
