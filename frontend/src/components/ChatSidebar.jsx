import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { X, MessageSquare, Send, ArrowLeft } from 'lucide-react';

const ChatSidebar = ({ isOpen, onClose }) => {
    const [activeChat, setActiveChat] = useState(null);
    const [friendsList, setFriendsList] = useState([]);
    const [pendingRequests, setPendingRequests] = useState([]);
    const [sentRequests, setSentRequests] = useState([]);
    const [messages, setMessages] = useState([]);
    const [showAddFriend, setShowAddFriend] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [ws, setWs] = useState(null);
    const [presenceWs, setPresenceWs] = useState(null);
    const messagesEndRef = useRef(null);

    const loadFriendData = () => {
        const token = localStorage.getItem('access_token');
        if (!token) return;

        axios.get(`${import.meta.env.VITE_API_URL}/friends`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(res => setFriendsList(res.data)).catch(e => console.error(e));

        axios.get(`${import.meta.env.VITE_API_URL}/friends/pending`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(res => setPendingRequests(res.data)).catch(e => console.error(e));

        axios.get(`${import.meta.env.VITE_API_URL}/friends/sent`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(res => setSentRequests(res.data)).catch(e => console.error(e));
    };

    useEffect(() => {
        if (isOpen) {
            loadFriendData();
            const interval = setInterval(loadFriendData, 10000);
            return () => clearInterval(interval);
        }
    }, [isOpen]);

    // Presence WebSocket
    useEffect(() => {
        if (!isOpen) return;

        const token = localStorage.getItem('access_token');
        if (!token) return;

        const presenceWsUrl = `ws://localhost:8000/api/v1/presence/ws?token=${token}`;
        const presenceWebsocket = new WebSocket(presenceWsUrl);

        presenceWebsocket.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                if (data.type === 'initial_status') {
                    setFriendsList(prev => prev.map(friend => ({
                        ...friend,
                        is_online: data.online_friends.includes(friend.user_id)
                    })));
                } else if (data.type === 'user_online') {
                    setFriendsList(prev => prev.map(friend =>
                        friend.user_id === data.user_id ? { ...friend, is_online: true } : friend
                    ));
                } else if (data.type === 'user_offline') {
                    setFriendsList(prev => prev.map(friend =>
                        friend.user_id === data.user_id ? { ...friend, is_online: false } : friend
                    ));
                }
            } catch (e) {
                console.error('[Presence] 파싱 에러:', e);
            }
        };

        setPresenceWs(presenceWebsocket);
        return () => presenceWebsocket.close();
    }, [isOpen]);

    // Chat WebSocket
    useEffect(() => {
        if (!activeChat) {
            if (ws) {
                ws.close();
                setWs(null);
            }
            return;
        }

        const token = localStorage.getItem('access_token');
        if (!token) return;

        axios.get(`${import.meta.env.VITE_API_URL}/chat/${activeChat.user_id}/messages`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(res => setMessages(res.data)).catch(e => {
            console.error('채팅 히스토리 로드 실패:', e);
            setMessages([]);
        });

        const wsUrl = `ws://localhost:8000/api/v1/chat/ws/${activeChat.user_id}?token=${token}`;
        const websocket = new WebSocket(wsUrl);

        websocket.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                const newMessage = {
                    id: data.id,
                    text: data.text || data.message,
                    sender: data.sender || (data.sender_id === activeChat.user_id ? 'friend' : 'me'),
                    timestamp: new Date(data.timestamp || data.created_at || data.create_at)
                };
                setMessages(prev => [...prev, newMessage]);
            } catch (e) {
                console.error('메시지 파싱 에러:', e);
            }
        };

        setWs(websocket);
        return () => websocket.close();
    }, [activeChat]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleStartChat = (friend) => {
        setActiveChat(friend);
    };

    const handleSendMessage = (e) => {
        e.preventDefault();
        const input = e.target.elements.msgInput;
        const text = input.value.trim();

        if (text && ws && ws.readyState === WebSocket.OPEN) {
            ws.send(text);
            input.value = "";
        }
    };

    const handleAcceptRequest = (friendshipId) => {
        const token = localStorage.getItem('access_token');
        axios.put(`${import.meta.env.VITE_API_URL}/friends/${friendshipId}/accept`, {}, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(() => {
            alert("친구 요청을 수락했습니다!");
            loadFriendData();
        }).catch(err => console.error(err));
    };

    const handleRejectRequest = (friendshipId) => {
        const token = localStorage.getItem('access_token');
        axios.delete(`${import.meta.env.VITE_API_URL}/friends/${friendshipId}/reject`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(() => loadFriendData()).catch(err => console.error(err));
    };

    const handleCancelRequest = (friendshipId) => {
        const token = localStorage.getItem('access_token');
        axios.delete(`${import.meta.env.VITE_API_URL}/friends/${friendshipId}/cancel`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(() => setSentRequests(prev => prev.filter(req => req.friendship_id !== friendshipId)))
            .catch(err => console.error(err));
    };

    const handleDeleteFriend = (friend) => {
        if (!confirm(`정말 ${friend.username}님을 친구 목록에서 삭제하시겠습니까?`)) return;

        const token = localStorage.getItem('access_token');
        axios.delete(`${import.meta.env.VITE_API_URL}/friends/${friend.user_id}`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(() => {
            loadFriendData();
            if (activeChat && activeChat.user_id === friend.user_id) {
                setActiveChat(null);
            }
        }).catch(err => console.error(err));
    };

    return (
        <>
            {/* Sidebar */}
            <div className={`fixed top-0 right-0 h-full w-96 bg-white border-l-4 border-gray-300 shadow-[0_0_40px_rgba(0,0,0,0.3)] z-50 
                transform transition-transform duration-500 ease-[cubic-bezier(0.4,0,0.2,1)]
                ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>

                {/* Header */}
                <div className="px-5 py-4 border-b-2 border-gray-100 flex justify-between items-center bg-gray-50">
                    <div className="flex items-center gap-2">
                        <span className="text-xl">{activeChat ? '💬' : '👥'}</span>
                        <h3 className="font-bold text-gray-800 text-lg">
                            {activeChat ? activeChat.username : "Friends"}
                        </h3>
                    </div>
                    <div className="flex space-x-2">
                        {activeChat && (
                            <button onClick={() => setActiveChat(null)} className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors">
                                <ArrowLeft size={18} />
                            </button>
                        )}
                        <button onClick={onClose} className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors">
                            <X size={18} />
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="h-[calc(100%-80px)] overflow-hidden flex flex-col">
                    {!activeChat ? (
                        /* Friend List */
                        <div className="flex-1 overflow-y-auto p-5 space-y-4">
                            {/* Friend Management */}
                            <div className="pb-3 border-b-2 border-gray-200">
                                <div className="flex items-center justify-between mb-3">
                                    <h4 className="text-xs font-bold text-gray-600 uppercase tracking-wide">👥 친구 관리</h4>
                                    <button
                                        onClick={() => {
                                            setEditMode(!editMode);
                                            if (!editMode) setShowAddFriend(true);
                                        }}
                                        className={`px-3 py-1 text-xs font-bold rounded-full transition-all ${editMode ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                                            }`}>
                                        {editMode ? '✅ 완료' : '✏️ 편집'}
                                    </button>
                                </div>

                                {editMode && (
                                    !showAddFriend ? (
                                        <button onClick={() => setShowAddFriend(true)}
                                            className="w-full py-3 px-4 bg-blue-500 text-white text-sm font-bold rounded-lg hover:bg-blue-600 active:bg-blue-700 transition-colors shadow-sm">
                                            ➕ 친구 추가
                                        </button>
                                    ) : (
                                        <div className="space-y-2 animate-fade-in">
                                            <form onSubmit={(e) => {
                                                e.preventDefault();
                                                const username = e.target.username.value.trim();
                                                if (username) {
                                                    const token = localStorage.getItem('access_token');
                                                    axios.post(`${import.meta.env.VITE_API_URL}/friends/request`,
                                                        { target_username: username },
                                                        { headers: { Authorization: `Bearer ${token}` } }
                                                    ).then(() => {
                                                        alert("친구 요청을 보냈습니다!");
                                                        setShowAddFriend(false);
                                                        e.target.reset();
                                                        loadFriendData();
                                                    }).catch(err => {
                                                        console.error("친구 요청 에러:", err);
                                                        alert("친구 요청 실패: " + (err.response?.data?.detail || "백엔드 API 미구현"));
                                                    });
                                                }
                                            }} className="space-y-2">
                                                <input type="text" name="username" placeholder="사용자 이름 입력..." autoFocus
                                                    className="w-full px-3 py-2 border-2 border-blue-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500" />
                                                <div className="flex space-x-2">
                                                    <button type="submit" className="flex-1 py-2 px-3 bg-blue-500 text-white text-sm font-bold rounded-lg hover:bg-blue-600 transition-colors">
                                                        보내기
                                                    </button>
                                                    <button type="button" onClick={() => setShowAddFriend(false)}
                                                        className="flex-1 py-2 px-3 bg-gray-200 text-gray-700 text-sm font-bold rounded-lg hover:bg-gray-300 transition-colors">
                                                        취소
                                                    </button>
                                                </div>
                                            </form>
                                        </div>
                                    )
                                )}
                            </div>

                            {/* Sent Requests */}
                            {(sentRequests.length > 0 || editMode) && (
                                <div className="pb-3 border-b-2 border-gray-200">
                                    <h4 className="text-xs font-bold text-gray-600 uppercase mb-3 tracking-wide">📤 보낸 친구 요청</h4>
                                    {sentRequests.length > 0 ? (
                                        <div className="space-y-2">
                                            {sentRequests.map((request) => (
                                                <div key={request.friendship_id} className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                                                    <div className="flex items-center justify-between">
                                                        <div>
                                                            <span className="font-bold text-sm text-gray-800">{request.addressee_username}</span>
                                                            <p className="text-xs text-gray-500 mt-1">대기 중...</p>
                                                        </div>
                                                        <button onClick={() => handleCancelRequest(request.friendship_id)}
                                                            className="py-1 px-3 bg-gray-400 text-white text-xs font-bold rounded-lg hover:bg-gray-500 transition-colors">
                                                            취소
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="text-center py-2 text-xs text-gray-400 bg-gray-50 rounded-lg border border-dashed border-gray-200">
                                            보낸 요청이 없습니다.
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Pending Requests */}
                            {(pendingRequests.length > 0 || editMode) && (
                                <div className="pb-3 border-b-2 border-gray-200">
                                    <h4 className="text-xs font-bold text-gray-600 uppercase mb-3 tracking-wide">📬 받은 친구 요청</h4>
                                    {pendingRequests.length > 0 ? (
                                        <div className="space-y-2">
                                            {pendingRequests.map((request) => (
                                                <div key={request.friendship_id} className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                                                    <div className="flex items-center justify-between mb-2">
                                                        <span className="font-bold text-sm text-gray-800">{request.requester_username}</span>
                                                        <span className="text-xs text-gray-500">{new Date(request.created_at).toLocaleDateString()}</span>
                                                    </div>
                                                    <div className="flex space-x-2">
                                                        <button onClick={() => handleAcceptRequest(request.friendship_id)}
                                                            className="flex-1 py-2 px-3 bg-green-500 text-white text-sm font-bold rounded-lg hover:bg-green-600 transition-colors">
                                                            ✅ 수락
                                                        </button>
                                                        <button onClick={() => handleRejectRequest(request.friendship_id)}
                                                            className="flex-1 py-2 px-3 bg-red-500 text-white text-sm font-bold rounded-lg hover:bg-red-600 transition-colors">
                                                            ❌ 거절
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="text-center py-2 text-xs text-gray-400 bg-gray-50 rounded-lg border border-dashed border-gray-200">
                                            받은 요청이 없습니다.
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Friends List */}
                            <div>
                                <h4 className="text-xs font-bold text-gray-600 uppercase mb-3 tracking-wide">💬 친구 목록</h4>
                                {friendsList.length === 0 ? (
                                    <div className="text-center text-gray-400 text-sm py-8 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
                                        <div className="text-3xl mb-2">👋</div>
                                        <div>아직 친구가 없습니다</div>
                                        <div className="text-xs mt-1">위 버튼으로 친구를 추가해보세요!</div>
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {friendsList.map((friend) => (
                                            <div key={friend.user_id} onClick={() => handleStartChat(friend)}
                                                className="p-3 bg-gray-50 hover:bg-gray-100 rounded-lg cursor-pointer transition-colors flex items-center justify-between group">
                                                <div className="flex items-center space-x-2">
                                                    <div className={`w-2 h-2 rounded-full ${friend.is_online ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                                                    <span className="font-medium text-sm">{friend.username}</span>
                                                </div>
                                                <div className="flex items-center space-x-2">
                                                    <MessageSquare size={16} className="text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                                                    {editMode && (
                                                        <button onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleDeleteFriend(friend);
                                                        }} className="text-red-500 transition-opacity hover:bg-red-100 p-1 rounded" title="친구 삭제">
                                                            ❌
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : (
                        /* Chat View */
                        <>
                            <div className="flex-1 overflow-y-auto p-5 space-y-2 pr-2">
                                {messages.map((msg, index) => (
                                    <div key={msg.id || index} className={`flex flex-col ${msg.sender === 'me' ? 'items-end' : 'items-start'}`}>
                                        <div className={`max-w-[80%] px-3 py-2 rounded-lg text-sm ${msg.sender === 'me' ? 'bg-blue-500 text-white rounded-br-none' : 'bg-gray-200 text-gray-800 rounded-bl-none'
                                            }`}>
                                            {msg.text || msg.message}
                                        </div>
                                        <span className="text-[10px] text-gray-400 mt-0.5 px-1">
                                            {msg.timestamp || msg.created_at ? new Date(msg.timestamp || msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                                        </span>
                                    </div>
                                ))}
                                <div ref={messagesEndRef} />
                            </div>
                            <div className="p-5 pt-0 mt-auto">
                                <form onSubmit={handleSendMessage} className="flex space-x-2">
                                    <input name="msgInput" placeholder="메시지 입력..." className="flex-1 px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                                    <button type="submit" className="p-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors">
                                        <Send size={18} />
                                    </button>
                                </form>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </>
    );
};

export default ChatSidebar;
