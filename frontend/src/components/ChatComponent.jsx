import useUserStore from '../store/useUserStore';

/**
 * 친구 채팅창 컴포넌트
 */
const ChatComponent = () => {
    const { chatMessages } = useUserStore();

    return (
        <div className="bg-white/95 backdrop-blur-sm rounded-xl p-5 shadow-lg border-2 border-violet-200">
            {/* 헤더 */}
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-violet-100">
                <h3 className="font-bold text-gray-700 text-sm">💬 친구 채팅창</h3>
                <button className="w-5 h-5 bg-violet-100 rounded flex items-center justify-center text-violet-400 hover:bg-violet-200 transition-colors text-xs font-bold">
                    −
                </button>
            </div>

            {/* 채팅 메시지 목록 */}
            <div className="space-y-2 max-h-32 overflow-y-auto">
                {(!chatMessages || chatMessages.length === 0) ? (
                    <p className="text-sm text-gray-400 text-center py-4">
                        아직 메시지가 없어요
                    </p>
                ) : (
                    chatMessages.map((chat) => (
                        <div key={chat.id} className="text-sm py-1">
                            <span className="text-violet-500 font-medium">[{chat.username}]:</span>
                            <span className="text-gray-700 ml-1">{chat.message}</span>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default ChatComponent;
