import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2, ExternalLink, ArrowRight } from 'lucide-react';
import { useGeneration } from '../../contexts/GenerationContext';

const SystemLogsPanel = ({
    chatPanelRef,
    chatMinimized,
    setChatMinimized,
    chatHeight,
    isDragging,
    handleMouseDown,
    chatLogs,
    isMe,
    currentUser,
    handleDeleteGuestbook,
    guestbookText,
    setGuestbookText,
    handleWriteGuestbook,
    // [NEW] deployment 관련 props
    deployStatus,
    resultUrl
}) => {
    const navigate = useNavigate();
    const { tasks, removeTask } = useGeneration();

    // 작업 완료 여부 확인
    const hasCompletedTask = deployStatus === 'success' && resultUrl;

    // [Action] AI 작업 결과로 이동
    const handleGoToResult = () => {
        // resultUrl이 외부 링크인 경우 (예: GitHub Pages)
        if (resultUrl && (resultUrl.startsWith('http://') || resultUrl.startsWith('https://'))) {
            window.open(resultUrl, '_blank');
            return;
        }

        // resultUrl이 내부 경로인 경우 (예: /blog/post?tab=tech)
        if (resultUrl && resultUrl.startsWith('/')) {
            // 활성 AI 작업 찾기
            const activeTaskEntry = Object.entries(tasks || {})
                .reverse()
                .find(([_, task]) => task.status === 'success');

            if (activeTaskEntry) {
                const [taskId, task] = activeTaskEntry;
                const taskType = task.type || '';

                // state를 통해 작업 정보 전달
                navigate(resultUrl, {
                    state: {
                        restoreId: taskId,
                        aiResult: task.result,
                        taskType: taskType
                    }
                });

                // 작업 제거
                removeTask(taskId);
            } else {
                // 작업 정보가 없으면 그냥 이동
                navigate(resultUrl);
            }
        }
    };

    return (
        <div
            ref={chatPanelRef}
            className="absolute bottom-4 left-4 right-4"
            style={{
                zIndex: 10,
                height: chatMinimized ? '48px' : `${chatHeight}px`,
                transition: isDragging ? 'none' : 'height 0.2s ease'
            }}
        >
            <div className="h-full bg-black/70 backdrop-blur-md rounded-2xl border-2 border-white/20 shadow-2xl flex flex-col overflow-hidden relative">
                {/* Resize Handle */}
                <div
                    onMouseDown={handleMouseDown}
                    className="absolute top-0 left-0 right-0 h-4 cursor-ns-resize hover:bg-white/10 transition-colors z-30 group"
                    title="드래그하여 크기 조절"
                >
                    <div className="absolute top-2 left-1/2 -translate-x-1/2 w-12 h-1 bg-white/30 rounded-full group-hover:bg-white/50"></div>
                </div>

                {/* Minimized Toggle */}
                <button
                    onClick={() => setChatMinimized(!chatMinimized)}
                    className="absolute top-2 right-2 p-1.5 hover:bg-white/10 rounded-lg transition-colors z-20 bg-black/40 border border-white/10"
                >
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        {chatMinimized ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" /> : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />}
                    </svg>
                </button>

                {/* Logs Area */}
                <div className={`flex-1 overflow-y-auto px-5 py-4 space-y-2 no-scrollbar ${chatMinimized ? 'hidden' : ''}`}>
                    {chatLogs.map((log) => (
                        <div key={log.id} className="flex items-center justify-between group/log animate-slide-in">
                            <div className="flex items-start gap-2 min-w-0">
                                <span className={`text-[10px] font-black ${log.type === 'complete' ? 'text-green-400' :
                                    log.type === 'greeting' ? 'text-blue-400' :
                                        log.type === 'quote' ? 'text-yellow-300' :
                                            log.type === 'guestbook' ? 'text-pink-400' : 'text-orange-400'
                                    } flex-shrink-0`}>[{log.timestamp}]</span>
                                <span className={`text-sm font-bold leading-relaxed truncate ${log.type === 'quote' ? 'text-yellow-50' : 'text-white'}`}>
                                    {log.text}
                                </span>
                            </div>
                            {log.type === 'guestbook' && (isMe || log.authorId === currentUser?.id) && (
                                <button
                                    onClick={() => handleDeleteGuestbook(log.dbId)}
                                    className="opacity-0 group-hover/log:opacity-100 p-1 hover:bg-white/10 rounded transition-all text-red-400 flex-shrink-0"
                                    title="삭제"
                                >
                                    <Trash2 size={14} />
                                </button>
                            )}
                        </div>
                    ))}
                </div>

                {/* [NEW] 작업 완료 버튼 */}
                {hasCompletedTask && !chatMinimized && (
                    <div className="px-5 py-3 bg-gradient-to-r from-green-500/20 to-blue-500/20 border-t border-white/10">
                        <button
                            onClick={handleGoToResult}
                            className="flex items-center justify-center gap-2 w-full py-2.5 bg-white/90 hover:bg-white text-gray-900 rounded-lg font-bold text-sm transition-all hover:scale-105 shadow-lg group"
                        >
                            <ExternalLink size={16} className="group-hover:rotate-12 transition-transform" />
                            <span>완료된 작업 보러가기</span>
                            <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                        </button>
                    </div>
                )}

                {/* Friend Guestbook Input */}
                {!isMe && !chatMinimized && !hasCompletedTask && (
                    <form onSubmit={handleWriteGuestbook} className="px-5 py-3 bg-white/5 border-t border-white/10 flex gap-2">
                        <input
                            type="text"
                            value={guestbookText}
                            onChange={(e) => setGuestbookText(e.target.value)}
                            placeholder="친구에게 방명록을 남겨보세요..."
                            className="flex-1 bg-transparent border-none outline-none text-white text-sm font-bold placeholder:text-gray-500"
                        />
                        <button type="submit" className="text-blue-400 font-black text-xs uppercase hover:text-blue-300 transition-colors">Write</button>
                    </form>
                )}

                {/* Minimized Log Preview */}
                {chatMinimized && chatLogs.length > 0 && (
                    <div className="flex-1 px-5 py-2 flex items-center gap-3">
                        {(() => {
                            const logs = [...chatLogs].reverse();
                            const displayLog = !isMe ? (logs.find(l => l.type === 'guestbook') || logs[0]) : logs[0];
                            return (
                                <>
                                    <span className="text-[10px] text-blue-400 font-black">[{displayLog.timestamp}]</span>
                                    <span className="text-sm text-white font-bold truncate pr-8">{displayLog.text}</span>
                                </>
                            );
                        })()}
                    </div>
                )}
            </div>
        </div>
    );
};

export default SystemLogsPanel;
