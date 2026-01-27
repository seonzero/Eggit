import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { X, MessageSquare, Send, ArrowLeft, ArrowRight } from 'lucide-react';

const ChatSidebar = ({ isOpen, onClose }) => {
    const [activeChat, setActiveChat] = useState(null);
    const [friendsList, setFriendsList] = useState([]);
    const [pendingRequests, setPendingRequests] = useState([]);
    const [sentRequests, setSentRequests] = useState([]);
    const [messages, setMessages] = useState([]);
    const [selectedFriendId, setSelectedFriendId] = useState(null);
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

        // Convert HTTP API URL to WebSocket URL
        const wsProtocol = import.meta.env.VITE_API_URL.startsWith('https') ? 'wss' : 'ws';
        const wsHost = import.meta.env.VITE_API_URL.replace(/^https?:\/\//, '');
        const presenceWsUrl = `${wsProtocol}://${wsHost}/presence/ws?token=${token}`;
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

        // Convert HTTP API URL to WebSocket URL
        const wsProtocol = import.meta.env.VITE_API_URL.startsWith('https') ? 'wss' : 'ws';
        const wsHost = import.meta.env.VITE_API_URL.replace(/^https?:\/\//, '');
        const wsUrl = `${wsProtocol}://${wsHost}/chat/ws/${activeChat.user_id}?token=${token}`;
        const websocket = new WebSocket(wsUrl);

        websocket.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                // Parse backend response (backend sends: text, timestamp)
                const newMessage = {
                    id: data.id,
                    text: data.text,
                    sender: data.sender || (data.sender_id === activeChat.user_id ? 'friend' : 'me'),
                    timestamp: new Date(data.timestamp)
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

    const handleDeleteFriend = (friend) => {
        if (!confirm(`정말 ${friend.username}님을 친구 목록에서 삭제하시겠습니까?`)) return;

        const token = localStorage.getItem('access_token');
        axios.delete(`${import.meta.env.VITE_API_URL}/friends/${friend.user_id}`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(() => {
            loadFriendData();
            if (activeChat && activeChat.user_id === friend.user_id) {
                setActiveTab(null);
            }
        }).catch(err => console.error(err));
    };

    return (
        <div className="flex flex-col h-full bg-white animate-fade-in font-sans">
            {/* Header */}
            <div className="px-6 py-5 border-b-2 border-gray-100 flex justify-between items-center bg-gray-50 flex-shrink-0">
                <div className="flex items-center gap-2">
                    <span className="text-xl">{activeChat ? '💬' : '👥'}</span>
                    <h3 className="font-black text-gray-800 text-lg uppercase tracking-tight">
                        {activeChat ? activeChat.username : "Friends"}
                    </h3>
                </div>
                <div className="flex items-center gap-1">
                    {activeChat && (
                        <button onClick={() => setActiveChat(null)} className="p-2 text-gray-500 hover:bg-white rounded-xl transition-all"><ArrowLeft size={20} /></button>
                    )}
                    <button onClick={onClose} className="p-2 text-gray-500 hover:bg-white rounded-xl transition-all"><X size={20} /></button>
                </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-hidden flex flex-col">
                {!activeChat ? (
                    <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
                        <div className="flex items-center justify-between">
                            <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Manage Friends</h4>
                            <button
                                onClick={() => setEditMode(!editMode)}
                                className={`px-3 py-1 text-[10px] font-black rounded-full transition-all border-2 ${editMode ? 'bg-blue-500 border-blue-500 text-white shadow-lg shadow-blue-500/20' : 'border-gray-100 text-gray-400 hover:text-gray-900'}`}
                            >
                                {editMode ? 'DONE' : 'EDIT'}
                            </button>
                        </div>

                        {editMode && (
                            <form onSubmit={(e) => {
                                e.preventDefault();
                                const username = e.target.username.value.trim();
                                if (username) {
                                    const token = localStorage.getItem('access_token');
                                    axios.post(`${import.meta.env.VITE_API_URL}/friends/request`, { target_username: username }, { headers: { Authorization: `Bearer ${token}` } })
                                        .then(() => { alert("요청 성공!"); e.target.reset(); loadFriendData(); })
                                        .catch(err => alert("에러!"));
                                }
                            }} className="space-y-2 animate-slide-up">
                                <input name="username" placeholder="Search username..." className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-xl text-sm font-black outline-none focus:border-blue-500 transition-all font-sans" />
                                <button type="submit" className="w-full py-3 bg-blue-500 text-white text-[10px] font-black rounded-xl uppercase tracking-widest">Send Request</button>
                            </form>
                        )}

                        <div className="space-y-4">
                            <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Contact List</h4>
                            {friendsList.map((friend) => (
                                <div key={friend.user_id} className="group relative">
                                    <div
                                        className="flex items-center gap-4 p-4 bg-white border-2 border-gray-50 rounded-2xl hover:border-gray-200 transition-all cursor-pointer"
                                        onClick={() => handleStartChat(friend)}
                                    >
                                        {/* Avatar */}
                                        <div className="relative flex-shrink-0">
                                            <div className="w-12 h-12 bg-gray-50 border-2 border-white rounded-2xl overflow-hidden shadow-sm">
                                                <img src={`https://github.com/${friend.username}.png`} alt={friend.username} className="w-full h-full object-cover" onError={(e) => { e.target.src = "https://ui-avatars.com/api/?name=" + friend.username }} />
                                            </div>
                                            <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-4 border-white ${friend.is_online ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                                        </div>

                                        {/* Name & Blog Trigger Container */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="text-sm font-black text-gray-800 tracking-tight">
                                                    {friend.username}
                                                </span>

                                                {/* Blog Button - permanently next to the name */}
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); window.open(`https://${friend.username}.github.io`, '_blank') }}
                                                    className="flex items-center gap-1.5 bg-[#b7d0f0] text-white px-3 py-1.5 rounded-full text-[9px] font-black tracking-widest hover:bg-blue-600 shadow-lg shadow-blue-500/20 transition-all active:scale-95"
                                                >
                                                    <ArrowRight size={10} className="stroke-[4px]" />
                                                </button>
                                            </div>
                                            <p className="text-[9px] font-bold text-gray-400 uppercase mt-0.5 tracking-tighter">{friend.is_online ? 'Active' : 'Away'}</p>
                                        </div>

                                        {/* Actions */}
                                        <div className="flex items-center gap-1">
                                            <div className="p-2 text-gray-300 hover:text-blue-500 transition-all"><MessageSquare size={18} /></div>
                                            {editMode && <button onClick={(e) => { e.stopPropagation(); handleDeleteFriend(friend); }} className="p-2 text-red-300 hover:text-red-500 transition-all z-20">❌</button>}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Pending Friend Requests (받은 요청) */}
                        {pendingRequests.length > 0 && (
                            <div className="space-y-4 mt-6">
                                <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Pending Requests ({pendingRequests.length})</h4>
                                {pendingRequests.map((req) => (
                                    <div key={req.friendship_id} className="flex items-center justify-between p-4 bg-amber-50 border-2 border-amber-100 rounded-2xl">
                                        <div>
                                            <p className="text-sm font-black text-gray-900">{req.requester_username}</p>
                                            <p className="text-[9px] font-bold text-gray-400 uppercase mt-0.5">친구 요청</p>
                                        </div>
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => {
                                                    const token = localStorage.getItem('access_token');
                                                    axios.put(`${import.meta.env.VITE_API_URL}/friends/${req.friendship_id}/accept`, {}, { headers: { Authorization: `Bearer ${token}` } })
                                                        .then(() => { alert("수락 완료!"); loadFriendData(); })
                                                        .catch(err => console.error(err));
                                                }}
                                                className="px-3 py-1.5 bg-green-500 text-white text-[9px] font-black rounded-full uppercase tracking-widest hover:bg-green-600"
                                            >
                                                Accept
                                            </button>
                                            <button
                                                onClick={() => {
                                                    const token = localStorage.getItem('access_token');
                                                    axios.delete(`${import.meta.env.VITE_API_URL}/friends/${req.friendship_id}/reject`, { headers: { Authorization: `Bearer ${token}` } })
                                                        .then(() => { alert("거절 완료!"); loadFriendData(); })
                                                        .catch(err => console.error(err));
                                                }}
                                                className="px-3 py-1.5 bg-red-500 text-white text-[9px] font-black rounded-full uppercase tracking-widest hover:bg-red-600"
                                            >
                                                Reject
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Sent Friend Requests (보낸 요청) */}
                        {sentRequests.length > 0 && (
                            <div className="space-y-4 mt-6">
                                <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Sent Requests ({sentRequests.length})</h4>
                                {sentRequests.map((req) => (
                                    <div key={req.friendship_id} className="flex items-center justify-between p-4 bg-blue-50 border-2 border-blue-100 rounded-2xl">
                                        <div>
                                            <p className="text-sm font-black text-gray-900">{req.addressee_username}</p>
                                            <p className="text-[9px] font-bold text-gray-400 uppercase mt-0.5">대기 중</p>
                                        </div>
                                        <button
                                            onClick={() => {
                                                const token = localStorage.getItem('access_token');
                                                axios.delete(`${import.meta.env.VITE_API_URL}/friends/${req.friendship_id}/cancel`, { headers: { Authorization: `Bearer ${token}` } })
                                                    .then(() => { alert("요청 취소!"); loadFriendData(); })
                                                    .catch(err => console.error(err));
                                            }}
                                            className="px-3 py-1.5 bg-gray-500 text-white text-[9px] font-black rounded-full uppercase tracking-widest hover:bg-gray-600"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                ) : (
                    /* Chat Session Area */
                    <div className="flex-1 flex flex-col bg-gray-50/20 overflow-hidden">
                        <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
                            {messages.map((msg, index) => (
                                <div key={msg.id || index} className={`flex flex-col ${msg.sender === 'me' ? 'items-end' : 'items-start'}`}>
                                    <div className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-[13px] font-bold shadow-sm ${msg.sender === 'me' ? 'bg-blue-500 text-white rounded-tr-none' : 'bg-white text-gray-800 border-2 border-gray-100 rounded-tl-none'
                                        }`}>
                                        {msg.text || msg.message}
                                    </div>
                                    <span className="text-[9px] font-black text-gray-400 mt-1.5 px-1 uppercase tracking-tighter">
                                        {msg.timestamp || msg.created_at ? new Date(msg.timestamp || msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                                    </span>
                                </div>
                            ))}
                            <div ref={messagesEndRef} />
                        </div>
                        <div className="p-6 bg-white border-t-2 border-gray-50 flex-shrink-0">
                            <form onSubmit={handleSendMessage} className="flex gap-2">
                                <input name="msgInput" placeholder="Write a message..." className="flex-1 px-5 py-3 bg-gray-50 border-none rounded-2xl text-xs font-bold focus:bg-white focus:ring-2 focus:ring-blue-100 outline-none transition-all font-sans" />
                                <button type="submit" className="p-3 bg-blue-500 text-white rounded-2xl shadow-lg shadow-blue-500/20 hover:scale-105 transition-all flex items-center justify-center flex-shrink-0"><Send size={20} /></button>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ChatSidebar;
