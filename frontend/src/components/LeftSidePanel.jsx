import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Github, PlusSquare, PenTool, ExternalLink, MessageSquare, Send, Minus, Maximize2, ArrowLeft } from 'lucide-react';
import useUserStore from '../store/useUserStore';
import { Panel, ActionButton } from './CommonUI';

// [좌측] 프로필 & 채팅 패널
const LeftSidePanel = () => {
    const navigate = useNavigate();
    const { user } = useUserStore(); // 전역 상태에서 사용자 정보 가져오기
    const [hasBlog, setHasBlog] = useState(true);

    // 채팅 패널 상태
    const [isMinimized, setIsMinimized] = useState(false); // 최소화 여부
    const [activeChat, setActiveChat] = useState(null);    // 현재 대화 중인 친구 (null이면 목록)

    // Mock Data: 친구 목록
    const friendsList = [
        { id: 1, name: "FrontMaster", status: "online" },
        { id: 2, name: "BackendKing", status: "offline" },
        { id: 3, name: "Algo_God", status: "online" },
    ];

    // Mock Data: 메시지 로그 (데모용)
    const [messages, setMessages] = useState([
        { id: 1, text: "오늘 커밋 완료!", sender: "friend" },
        { id: 2, text: "오 고생했어 👍", sender: "me" },
    ]);

    // 친구 선택 핸들러
    const handleStartChat = (friend) => {
        setActiveChat(friend);
        setIsMinimized(false); // 채팅 시작 시 최소화 해제
    };

    // 메시지 전송 핸들러
    const handleSendMessage = (e) => {
        e.preventDefault();
        const input = e.target.elements.msgInput;
        if (input.value.trim()) {
            setMessages([...messages, { id: Date.now(), text: input.value, sender: "me" }]);
            input.value = "";
        }
    };

    return (
        <div className="flex flex-col h-full space-y-4 overflow-hidden">

            {/* 0. Logo Section (Header 대체) */}
            <div className="flex-shrink-0 h-14 flex items-center justify-center bg-white border-2 border-gray-200 rounded-xl shadow-sm">
                <div className="font-black text-2xl tracking-widest text-gray-800 flex items-center gap-2">
                    <div className="w-8 h-8 bg-gray-900 text-white rounded-lg flex items-center justify-center text-sm">E</div>
                    <span>EGGIT</span>
                </div>
            </div>

            {/* 1. Developer Profile (상단 고정) */}
            <Panel title="Developer Profile" className="flex-shrink-0 rounded-xl">
                <div className="flex flex-col space-y-4">
                    {/* GitHub Info Card */}
                    <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 flex items-center space-x-4">
                        <div className="w-14 h-14 bg-white border-2 border-gray-300 rounded-full flex items-center justify-center shadow-sm flex-shrink-0 overflow-hidden">
                            {/* 프로필 이미지 (없는 경우 기본 아이콘) */}
                            {user?.avatarUrl ? (
                                <img src={user.avatarUrl} alt="Profile" className="w-full h-full object-cover" />
                            ) : (
                                <Github size={28} className="text-gray-700" />
                            )}
                        </div>
                        <div className="min-w-0">
                            <div className="text-base font-black text-gray-800 truncate">{user?.username || "Unknown"}</div>
                            <div className="text-xs text-gray-500 truncate">Lv.3 Senior Developer</div>
                        </div>
                    </div>
                    {/* Action Buttons */}
                    <div className="grid grid-cols-2 gap-2">
                        <ActionButton icon={PlusSquare} label="생성" onClick={() => navigate('/blog/create-guide')} />
                        <ActionButton icon={PenTool} label="글쓰기" primary onClick={() => navigate('/blog/post')} />
                    </div>
                    {hasBlog && (
                        <ActionButton
                            icon={ExternalLink}
                            label="내 블로그"
                            onClick={() => {
                                // GitHub 블로그 주소 (username.github.io)
                                const blogUrl = `https://${user?.username || 'username'}.github.io`;
                                window.open(blogUrl, '_blank');
                            }}
                        />
                    )}
                </div>
            </Panel>

            {/* 2. Chat Panel (하단 - 남는 공간 차지) */}
            <div className={`flex flex-col border-2 border-gray-300 shadow-sm bg-white rounded-xl transition-all duration-300 overflow-hidden
          ${isMinimized ? 'h-14 flex-shrink-0' : 'flex-1 min-h-0'}
      `}>
                {/* Chat Header */}
                <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b-2 border-gray-100 flex-shrink-0 cursor-pointer"
                    onClick={() => setIsMinimized(!isMinimized)}>
                    <div className="flex items-center font-bold text-gray-800">
                        {activeChat && !isMinimized ? (
                            <div className="flex items-center">
                                <button
                                    onClick={(e) => { e.stopPropagation(); setActiveChat(null); }}
                                    className="mr-2 p-1 hover:bg-gray-200 rounded-full"
                                >
                                    <ArrowLeft size={16} />
                                </button>
                                <span>{activeChat.name}</span>
                            </div>
                        ) : (
                            <span>Friends ({friendsList.length})</span>
                        )}
                    </div>
                    <button className="text-gray-400 hover:text-gray-600">
                        {isMinimized ? <Maximize2 size={18} /> : <Minus size={18} />}
                    </button>
                </div>

                {/* Chat Content Body */}
                {!isMinimized && (
                    <div className="flex-1 flex flex-col min-h-0">

                        {/* Case A: Friend List Mode */}
                        {!activeChat && (
                            <div className="flex-1 overflow-y-auto p-2 space-y-2">
                                {friendsList.map(friend => (
                                    <div key={friend.id} className="flex items-center justify-between p-3 bg-white hover:bg-gray-50 border border-gray-100 rounded-lg group transition-colors">
                                        <div className="flex items-center space-x-3">
                                            <div className="relative">
                                                <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                                                <div className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white ${friend.status === 'online' ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                                            </div>
                                            <span className="font-medium text-gray-700 text-sm">{friend.name}</span>
                                        </div>

                                        {/* Chat Button (Right End) */}
                                        <button
                                            onClick={() => handleStartChat(friend)}
                                            className="p-2 text-blue-500 bg-blue-50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-blue-100"
                                            title="채팅하기"
                                        >
                                            <MessageSquare size={16} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Case B: Chat Room Mode */}
                        {activeChat && (
                            <>
                                <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-gray-50/50">
                                    {messages.map(msg => (
                                        <div key={msg.id} className={`flex ${msg.sender === 'me' ? 'justify-end' : 'justify-start'}`}>
                                            <div className={`max-w-[80%] px-3 py-2 text-sm rounded-lg ${msg.sender === 'me'
                                                ? 'bg-blue-600 text-white rounded-br-none'
                                                : 'bg-white border border-gray-200 text-gray-800 rounded-bl-none'
                                                }`}>
                                                {msg.text}
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* Input Area */}
                                <form onSubmit={handleSendMessage} className="p-2 border-t border-gray-100 bg-white">
                                    <div className="flex items-center space-x-2 bg-gray-100 rounded-full px-1 py-1">
                                        <input
                                            name="msgInput"
                                            type="text"
                                            placeholder="메시지 전송..."
                                            className="flex-1 bg-transparent border-none px-3 py-1.5 text-sm focus:outline-none"
                                            autoComplete="off"
                                        />
                                        <button type="submit" className="p-1.5 bg-blue-600 text-white rounded-full hover:bg-blue-700 transition-colors">
                                            <Send size={14} />
                                        </button>
                                    </div>
                                </form>
                            </>
                        )}
                    </div>
                )}
            </div>

        </div>
    );
};

export default LeftSidePanel;
