import React from 'react';
import { Trash2 } from 'lucide-react';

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
    handleWriteGuestbook
}) => {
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

                {/* Friend Guestbook Input */}
                {!isMe && !chatMinimized && (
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
