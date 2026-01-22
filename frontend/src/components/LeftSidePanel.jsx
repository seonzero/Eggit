import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { PlusSquare, PenTool, ExternalLink, MessageSquare, Send, Minus, Maximize2, ArrowLeft } from 'lucide-react';
import useUserStore from '../store/useUserStore';
import { Panel, ActionButton } from './CommonUI';
import TitleLogo from '../assets/images/TitleLogo.png';

const LeftSidePanel = () => {
    const navigate = useNavigate();
    const { user } = useUserStore();
    const [hasBlog, setHasBlog] = useState(false);
    const [isMinimized, setIsMinimized] = useState(false);
    const [activeChat, setActiveChat] = useState(null);
    const [friendsList, setFriendsList] = useState([]);
    const [messages, setMessages] = useState([]);
    const messagesEndRef = useRef(null);

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) return;

        // 친구 목록 & 블로그 상태 확인
        axios.get(`${import.meta.env.VITE_API_URL}/friends`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(res => setFriendsList(res.data)).catch(e => console.error(e));

        axios.get(`${import.meta.env.VITE_API_URL}/blog/check`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(res => setHasBlog(res.data.exists)).catch(e => setHasBlog(false));

    }, []);

    // 메시지가 추가될 때마다 아래로 스크롤
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleStartChat = (friend) => {
        setActiveChat(friend);
        setIsMinimized(false);
        const token = localStorage.getItem('token');

        // 채팅 내역 불러오기
        axios.get(`${import.meta.env.VITE_API_URL}/chat/${friend.id}/messages`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(res => setMessages(res.data)).catch(e => setMessages([])); // 실패시 빈 채팅
    };

    const handleSendMessage = (e) => {
        e.preventDefault();
        const input = e.target.elements.msgInput;
        const text = input.value.trim();
        const token = localStorage.getItem('token');

        if (text && activeChat) {
            // 낙관적 업데이트 (Optimistic Update)
            const tempMessage = { id: Date.now(), text, sender: "me", timestamp: new Date() };
            setMessages(prev => [...prev, tempMessage]);
            input.value = "";

            // API 전송
            axios.post(`${import.meta.env.VITE_API_URL}/chat/send`,
                { friendId: activeChat.id, text },
                { headers: { Authorization: `Bearer ${token}` } }
            ).catch(err => {
                console.error("Message send failed:", err);
                // 실패 시 롤백 로직이 필요하지만 간단하게 에러 로그만
            });
        }
    };

    return (
        <div className="flex flex-col h-full space-y-4 overflow-hidden">
            {/* Logo Section */}
            <div
                className="flex-shrink-0 h-14 flex items-center justify-center bg-white border-2 border-gray-200 rounded-xl shadow-sm overflow-hidden p-2 cursor-pointer transition-transform hover:scale-105 active:scale-95"
                onClick={() => navigate('/')}
            >
                <img src={TitleLogo} alt="EGGIT Logo" className="h-full w-auto object-contain" />
            </div>

            {/* Profile Section */}
            <Panel title="My Profile" className="flex-shrink-0 rounded-xl">
                <div className="flex items-center space-x-3 mb-4">
                    <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center text-2xl">
                        {user?.avatarUrl ? <img src={user.avatarUrl} alt="avatar" className="rounded-full" /> : '👤'}
                    </div>
                    <div>
                        <div className="font-bold text-gray-800">{user?.username || 'Guest'}</div>
                        <div className="text-xs text-gray-500">{user?.email || 'No public email'}</div>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-2 mb-2">
                    <ActionButton icon={PlusSquare} label="생성" onClick={() => navigate('/blog/create')} />
                    <ActionButton icon={PenTool} label="글쓰기" primary onClick={() => navigate('/blog/post')} />
                </div>

                <button
                    onClick={() => user?.username && window.open(`https://${user.username}.github.io`, '_blank')}
                    disabled={!hasBlog}
                    className={`w-full py-4 rounded-lg border-2 text-base font-bold transition-colors flex items-center justify-center gap-2
                        ${hasBlog
                            ? 'bg-gray-50 hover:bg-gray-100 border-gray-300 text-gray-700 hover:border-gray-400 cursor-pointer'
                            : 'bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed opacity-70'
                        }`}
                >
                    <span>내 블로그</span>
                    <ExternalLink size={20} />
                </button>
            </Panel>

            {/* Chat Panel */}
            <div className={`bg-white border-2 border-gray-300 shadow-sm rounded-xl overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] flex flex-col ${isMinimized ? 'h-14 flex-none' : 'flex-1 min-h-0'
                }`}>
                {/* Header */}
                <div className="px-5 py-3 border-b-2 border-gray-100 flex justify-between items-center bg-gray-50 flex-shrink-0 h-14">
                    <h3 className="font-bold text-gray-800 text-lg whitespace-nowrap overflow-hidden text-ellipsis">
                        {activeChat ? `💬 ${activeChat.username}` : "💬 Friends Chat"}
                    </h3>
                    <div className="flex space-x-2 flex-shrink-0">
                        {activeChat && (
                            <button onClick={() => setActiveChat(null)} className="text-gray-500 hover:text-gray-700 transition-colors">
                                <ArrowLeft size={16} />
                            </button>
                        )}
                        <button onClick={() => setIsMinimized(!isMinimized)} className="text-gray-500 hover:text-gray-700 transition-colors">
                            {isMinimized ? <Maximize2 size={16} /> : <Minus size={16} />}
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className={`flex-1 flex flex-col min-h-0 transition-opacity duration-300 ${isMinimized ? 'opacity-0 invisible' : 'opacity-100 visible'}`}>
                    {!activeChat ? (
                        <div className="flex-1 overflow-y-auto p-5 space-y-2">
                            {friendsList.map((friend) => (
                                <div key={friend.id} onClick={() => handleStartChat(friend)}
                                    className="p-3 bg-gray-50 hover:bg-gray-100 rounded-lg cursor-pointer transition-colors flex items-center justify-between group">
                                    <div className="flex items-center space-x-2">
                                        <div className={`w-2 h-2 rounded-full ${friend.status === 'online' ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                                        <span className="font-medium text-sm">{friend.username}</span>
                                    </div>
                                    <MessageSquare size={16} className="text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                                </div>
                            ))}
                        </div>
                    ) : (
                        <>
                            <div className="flex-1 overflow-y-auto p-5 space-y-2 pr-2">
                                {messages.map((msg) => (
                                    <div key={msg.id} className={`flex ${msg.sender === 'me' ? 'justify-end' : 'justify-start'}`}>
                                        <div className={`max-w-[70%] px-3 py-2 rounded-lg text-sm ${msg.sender === 'me' ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-800'}`}>
                                            {msg.text}
                                        </div>
                                    </div>
                                ))}
                                <div ref={messagesEndRef} />
                            </div>
                            <div className="p-5 pt-0 mt-auto">
                                <form onSubmit={handleSendMessage} className="flex space-x-2">
                                    <input name="msgInput" placeholder="메시지 입력..."
                                        className="flex-1 px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                                    <button type="submit" className="p-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors">
                                        <Send size={18} />
                                    </button>
                                </form>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default LeftSidePanel;
