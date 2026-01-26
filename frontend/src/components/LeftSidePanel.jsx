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
    const [pendingRequests, setPendingRequests] = useState([]); // 받은 친구 요청
    const [sentRequests, setSentRequests] = useState([]); // 보낸 친구 요청
    const [messages, setMessages] = useState([]);
    const [showAddFriend, setShowAddFriend] = useState(false); // 친구 추가 입력창 표시 여부
    const [editMode, setEditMode] = useState(false); // 친구 관리 편집 모드
    const [ws, setWs] = useState(null); // WebSocket 연결 (채팅용)
    const [presenceWs, setPresenceWs] = useState(null); // WebSocket 연결 (온라인 상태용)
    const messagesEndRef = useRef(null);

    const loadFriendData = () => {
        const token = localStorage.getItem('access_token');
        if (!token) return;

        // 친구 목록 불러오기
        axios.get(`${import.meta.env.VITE_API_URL}/friends`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(res => setFriendsList(res.data)).catch(e => console.error(e));

        // 받은 친구 요청 불러오기
        axios.get(`${import.meta.env.VITE_API_URL}/friends/pending`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(res => setPendingRequests(res.data)).catch(e => console.error(e));

        // 보낸 친구 요청 불러오기
        axios.get(`${import.meta.env.VITE_API_URL}/friends/sent`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(res => setSentRequests(res.data)).catch(e => console.error(e));

        // 블로그 상태 확인
        axios.get(`${import.meta.env.VITE_API_URL}/blog/check`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(res => setHasBlog(res.data.exists)).catch(e => setHasBlog(false));
    };

    useEffect(() => {
        loadFriendData();

        // 10초마다 데이터 폴링 (실시간성 확보)
        const interval = setInterval(loadFriendData, 10000);

        return () => clearInterval(interval);
    }, []);

    // Presence WebSocket 연결 (온라인 상태 추적)
    useEffect(() => {
        const token = localStorage.getItem('access_token');
        if (!token) return;

        const presenceWsUrl = `ws://localhost:8000/api/v1/presence/ws?token=${token}`;
        console.log('[Presence] WebSocket 연결 시도:', presenceWsUrl);
        const presenceWebsocket = new WebSocket(presenceWsUrl);

        presenceWebsocket.onopen = () => {
            console.log('[Presence] WebSocket 연결 성공!');
        };

        presenceWebsocket.onmessage = (event) => {
            console.log('[Presence] 메시지 수신:', event.data);
            try {
                const data = JSON.parse(event.data);

                if (data.type === 'initial_status') {
                    // 초기 온라인 친구 목록
                    console.log('[Presence] 초기 온라인 친구:', data.online_friends);
                    setFriendsList(prev => prev.map(friend => ({
                        ...friend,
                        is_online: data.online_friends.includes(friend.user_id)
                    })));
                } else if (data.type === 'user_online') {
                    // 친구가 온라인 상태로 변경
                    console.log('[Presence] 친구 온라인:', data.user_id);
                    setFriendsList(prev => prev.map(friend =>
                        friend.user_id === data.user_id
                            ? { ...friend, is_online: true }
                            : friend
                    ));
                } else if (data.type === 'user_offline') {
                    // 친구가 오프라인 상태로 변경
                    console.log('[Presence] 친구 오프라인:', data.user_id);
                    setFriendsList(prev => prev.map(friend =>
                        friend.user_id === data.user_id
                            ? { ...friend, is_online: false }
                            : friend
                    ));
                }
            } catch (e) {
                console.error('[Presence] 메시지 파싱 에러:', e);
            }
        };

        presenceWebsocket.onerror = (error) => {
            console.error('[Presence] WebSocket 에러:', error);
        };

        presenceWebsocket.onclose = () => {
            console.log('[Presence] WebSocket 연결 종료');
        };

        setPresenceWs(presenceWebsocket);

        return () => {
            presenceWebsocket.close();
        };
    }, []);

    // 메시지가 추가될 때마다 아래로 스크롤
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // WebSocket 연결 관리
    useEffect(() => {
        if (!activeChat) {
            // 채팅이 닫히면 WebSocket 연결 종료
            if (ws) {
                ws.close();
                setWs(null);
            }
            return;
        }

        const token = localStorage.getItem('access_token');
        if (!token) return;

        // 1. 채팅 히스토리 불러오기 (프론트엔드용 API 사용)
        axios.get(`${import.meta.env.VITE_API_URL}/chat/${activeChat.user_id}/messages`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(res => {
            console.log('채팅 히스토리 로드:', res.data);
            setMessages(res.data);
        }).catch(e => {
            console.error('채팅 히스토리 로드 실패:', e);
            setMessages([]);
        });

        // 2. WebSocket 연결 (ws:// 사용, 포트 8000)
        const wsUrl = `ws://localhost:8000/api/v1/chat/ws/${activeChat.user_id}?token=${token}`;
        console.log('WebSocket 연결 시도:', wsUrl);
        const websocket = new WebSocket(wsUrl);

        websocket.onopen = () => {
            console.log('WebSocket 연결 성공!');
        };

        websocket.onmessage = (event) => {
            console.log('메시지 수신:', event.data);
            try {
                // JSON 형식으로 파싱
                const data = JSON.parse(event.data);
                const newMessage = {
                    id: data.id,
                    text: data.text || data.message, // text 또는 message 필드 지원
                    sender: data.sender || (data.sender_id === activeChat.user_id ? 'friend' : 'me'),
                    timestamp: new Date(data.timestamp || data.created_at || data.create_at) // 여러 시간 필드 지원
                };
                setMessages(prev => [...prev, newMessage]);
            } catch (e) {
                console.error('메시지 파싱 에러:', e);
            }
        };

        websocket.onerror = (error) => {
            console.error('WebSocket 에러:', error);
        };

        websocket.onclose = () => {
            console.log('WebSocket 연결 종료');
        };

        setWs(websocket);

        // 클린업: 컴포넌트 언마운트 시 WebSocket 닫기
        return () => {
            websocket.close();
        };
    }, [activeChat]);

    const handleStartChat = (friend) => {
        setActiveChat(friend);
        setIsMinimized(false);
    };

    const handleSendMessage = (e) => {
        e.preventDefault();
        const input = e.target.elements.msgInput;
        const text = input.value.trim();

        if (text && ws && ws.readyState === WebSocket.OPEN) {
            // WebSocket으로 메시지 전송
            ws.send(text);
            input.value = "";
        } else if (!ws || ws.readyState !== WebSocket.OPEN) {
            console.error('WebSocket이 연결되지 않았습니다.');
            alert('채팅 연결이 끊어졌습니다. 다시 시도해주세요.');
        }
    };

    // 친구 요청 수락
    const handleAcceptRequest = (friendshipId) => {
        const token = localStorage.getItem('access_token');
        axios.put(`${import.meta.env.VITE_API_URL}/friends/${friendshipId}/accept`, {}, {
            headers: { Authorization: `Bearer ${token}` }
        })
            .then(() => {
                alert("친구 요청을 수락했습니다!");
                loadFriendData(); // 친구 목록 및 요청 목록 새로고침
            })
            .catch(err => {
                console.error("친구 수락 에러:", err);
                alert("친구 수락 실패: " + (err.response?.data?.detail || "알 수 없는 오류"));
            });
    };

    // 친구 요청 거절
    const handleRejectRequest = (friendshipId) => {
        const token = localStorage.getItem('access_token');
        axios.delete(`${import.meta.env.VITE_API_URL}/friends/${friendshipId}/reject`, {
            headers: { Authorization: `Bearer ${token}` }
        })
            .then(() => {
                // 거절 메시지 표시하지 않고 조용히 목록에서 제거
                loadFriendData(); // 요청 목록 새로고침
            })
            .catch(err => {
                console.error("친구 거절 에러:", err);
                alert("친구 거절 실패: " + (err.response?.data?.detail || "알 수 없는 오류"));
            });
    };

    // 보낸 친구 요청 취소
    const handleCancelRequest = (friendshipId) => {
        const token = localStorage.getItem('access_token');
        // 보낸 친구 요청 취소 (DELETE /api/v1/friends/{id}/cancel)
        axios.delete(`${import.meta.env.VITE_API_URL}/friends/${friendshipId}/cancel`, {
            headers: { Authorization: `Bearer ${token}` }
        })
            .then(() => {
                // 취소 성공 - 조용히 목록에서 제거
                setSentRequests(prev => prev.filter(req => req.friendship_id !== friendshipId));
            })
            .catch(err => {
                console.error("친구 요청 취소 에러:", err);
                alert("요청 취소 실패: " + (err.response?.data?.detail || "알 수 없는 오류"));
            });
    };

    // 친구 삭제
    const handleDeleteFriend = (friend) => {
        if (!confirm(`정말 ${friend.username}님을 친구 목록에서 삭제하시겠습니까?`)) {
            return;
        }

        const token = localStorage.getItem('access_token');

        // 백엔드 요청된 엔드포인트: DELETE /api/v1/friends/{friend_user_id}
        axios.delete(`${import.meta.env.VITE_API_URL}/friends/${friend.user_id}`, {
            headers: { Authorization: `Bearer ${token}` }
        })
            .then(() => {
                loadFriendData(); // 친구 목록 새로고침
                // 채팅 중이던 친구를 삭제한 경우 채팅 닫기
                if (activeChat && activeChat.user_id === friend.user_id) {
                    setActiveChat(null);
                }
            })
            .catch(err => {
                console.error("친구 삭제 에러:", err);
                alert("친구 삭제 실패: " + (err.response?.data?.detail || "알 수 없는 오류"));
            });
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

                {/* Content - Always render friend list when not in chat */}
                {!isMinimized && (
                    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
                        {!activeChat ? (
                            /* Friend List View */
                            <div className="flex-1 overflow-y-auto p-5 space-y-4">
                                {/* Friend Requests Section */}
                                <div className="pb-3 border-b-2 border-gray-200">
                                    <div className="flex items-center justify-between mb-3">
                                        <h4 className="text-xs font-bold text-gray-600 uppercase tracking-wide">👥 친구 관리</h4>
                                        <button
                                            onClick={() => {
                                                setEditMode(!editMode);
                                                if (!editMode) setShowAddFriend(true); // 편집 모드 ON → 친구 추가 폼 자동 펼침
                                            }}
                                            className={`px-3 py-1 text-xs font-bold rounded-full transition-all ${editMode
                                                ? 'bg-blue-500 text-white'
                                                : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                                                }`}
                                        >
                                            {editMode ? '✅ 완료' : '✏️ 편집'}
                                        </button>
                                    </div>

                                    {/* 편집 모드에서만 친구 추가 UI 표시 */}
                                    {editMode && (
                                        !showAddFriend ? (
                                            // 친구 추가 버튼
                                            <button
                                                onClick={() => setShowAddFriend(true)}
                                                className="w-full py-3 px-4 bg-blue-500 text-white text-sm font-bold rounded-lg hover:bg-blue-600 active:bg-blue-700 transition-colors shadow-sm"
                                            >
                                                ➕ 친구 추가
                                            </button>
                                        ) : (
                                            // 친구 추가 입력 폼
                                            <div className="space-y-2 animate-fade-in">
                                                <form
                                                    onSubmit={(e) => {
                                                        e.preventDefault();
                                                        const username = e.target.username.value.trim();
                                                        if (username) {
                                                            const token = localStorage.getItem('access_token');
                                                            axios.post(`${import.meta.env.VITE_API_URL}/friends/request`,
                                                                { target_username: username },
                                                                { headers: { Authorization: `Bearer ${token}` } }
                                                            )
                                                                .then(() => {
                                                                    alert("친구 요청을 보냈습니다!");
                                                                    setShowAddFriend(false);
                                                                    e.target.reset();
                                                                    loadFriendData(); // 목록 새로고침
                                                                })
                                                                .catch(err => {
                                                                    console.error("친구 요청 에러:", err);
                                                                    alert("친구 요청 실패: " + (err.response?.data?.detail || "백엔드 API 미구현"));
                                                                });
                                                        }
                                                    }}
                                                    className="space-y-2"
                                                >
                                                    <input
                                                        type="text"
                                                        name="username"
                                                        placeholder="사용자 이름 입력..."
                                                        autoFocus
                                                        className="w-full px-3 py-2 border-2 border-blue-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                    />
                                                    <div className="flex space-x-2">
                                                        <button
                                                            type="submit"
                                                            className="flex-1 py-2 px-3 bg-blue-500 text-white text-sm font-bold rounded-lg hover:bg-blue-600 transition-colors"
                                                        >
                                                            보내기
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setShowAddFriend(false)}
                                                            className="flex-1 py-2 px-3 bg-gray-200 text-gray-700 text-sm font-bold rounded-lg hover:bg-gray-300 transition-colors"
                                                        >
                                                            취소
                                                        </button>
                                                    </div>
                                                </form>
                                            </div>
                                        )
                                    )}


                                </div>

                                {/* Sent Friend Requests Section - 내가 보낸 친구 요청 */}
                                {(sentRequests.length > 0 || editMode) && (
                                    <div className="pb-3 border-b-2 border-gray-200">
                                        <h4 className="text-xs font-bold text-gray-600 uppercase mb-3 tracking-wide">📤 보낸 친구 요청</h4>
                                        {sentRequests.length > 0 ? (
                                            <div className="space-y-2">
                                                {sentRequests.map((request) => (
                                                    <div key={request.friendship_id} className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                                                        <div className="flex items-center justify-between">
                                                            <div>
                                                                <span className="font-bold text-sm text-gray-800">
                                                                    {request.addressee_username}
                                                                </span>
                                                                <p className="text-xs text-gray-500 mt-1">대기 중...</p>
                                                            </div>
                                                            <button
                                                                onClick={() => handleCancelRequest(request.friendship_id)}
                                                                className="py-1 px-3 bg-gray-400 text-white text-xs font-bold rounded-lg hover:bg-gray-500 transition-colors"
                                                            >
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

                                {/* Pending Friend Requests Section - 받은 친구 요청 */}
                                {(pendingRequests.length > 0 || editMode) && (
                                    <div className="pb-3 border-b-2 border-gray-200">
                                        <h4 className="text-xs font-bold text-gray-600 uppercase mb-3 tracking-wide">📬 받은 친구 요청</h4>
                                        {pendingRequests.length > 0 ? (
                                            <div className="space-y-2">
                                                {pendingRequests.map((request) => (
                                                    <div key={request.friendship_id} className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                                                        <div className="flex items-center justify-between mb-2">
                                                            <span className="font-bold text-sm text-gray-800">
                                                                {request.requester_username}
                                                            </span>
                                                            <span className="text-xs text-gray-500">
                                                                {new Date(request.created_at).toLocaleDateString()}
                                                            </span>
                                                        </div>
                                                        <div className="flex space-x-2">
                                                            <button
                                                                onClick={() => handleAcceptRequest(request.friendship_id)}
                                                                className="flex-1 py-2 px-3 bg-green-500 text-white text-sm font-bold rounded-lg hover:bg-green-600 transition-colors"
                                                            >
                                                                ✅ 수락
                                                            </button>
                                                            <button
                                                                onClick={() => handleRejectRequest(request.friendship_id)}
                                                                className="flex-1 py-2 px-3 bg-red-500 text-white text-sm font-bold rounded-lg hover:bg-red-600 transition-colors"
                                                            >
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
                                                        <MessageSquare
                                                            size={16}
                                                            className="text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity"
                                                        />
                                                        {editMode && (
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation(); // 채팅 시작 방지
                                                                    handleDeleteFriend(friend);
                                                                }}
                                                                className="text-red-500 transition-opacity hover:bg-red-100 p-1 rounded"
                                                                title="친구 삭제"
                                                            >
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
                                            <div className={`max-w-[80%] px-3 py-2 rounded-lg text-sm ${msg.sender === 'me' ? 'bg-blue-500 text-white rounded-br-none' : 'bg-gray-200 text-gray-800 rounded-bl-none'}`}>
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
                )}
            </div>
        </div>
    );
};

export default LeftSidePanel;
