import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Send, User, Clock, Trash2 } from 'lucide-react';
import axios from 'axios';
import { Panel } from '../components/CommonUI';
import useUserStore from '../store/useUserStore';

/**
 * Guestbook Page
 * A premium space for users to leave messages for each other.
 */
const Guestbook = () => {
    const navigate = useNavigate();
    const { user } = useUserStore();
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState("");
    const [loading, setLoading] = useState(true);

    const API_URL = import.meta.env.VITE_API_URL;

    const fetchMessages = async () => {
        if (!user?.id) return;
        try {
            const token = localStorage.getItem('access_token');
            // 본인 방명록 조회
            const res = await axios.get(`${API_URL}/guestbook/${user.id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setMessages(res.data);
        } catch (err) {
            console.error("방명록 로딩 실패:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (user) {
            fetchMessages();
        }
    }, [user]);

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!newMessage.trim() || !user) return;

        try {
            const token = localStorage.getItem('access_token');
            await axios.post(`${API_URL}/guestbook`, {
                owner_id: user.id,
                content: newMessage
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setNewMessage("");
            fetchMessages();
        } catch (err) {
            console.error("방명록 작성 실패:", err);
            alert("방명록 작성에 실패했습니다.");
        }
    };

    const handleDeleteMessage = async (id) => {
        if (!window.confirm("방명록을 삭제하시겠습니까?")) return;
        try {
            const token = localStorage.getItem('access_token');
            await axios.delete(`${API_URL}/guestbook/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            fetchMessages();
        } catch (err) {
            console.error("방명록 삭제 실패:", err);
            alert("방명록 삭제에 실패했습니다.");
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-blue-50 p-6 font-sans">
            <div className="max-w-3xl mx-auto space-y-6">

                {/* Header Area */}
                <div className="flex items-center justify-between">
                    <button
                        onClick={() => navigate('/')}
                        className="flex items-center gap-2 px-4 py-2 bg-white rounded-2xl shadow-sm border border-gray-100 hover:bg-gray-50 transition-all group"
                    >
                        <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
                        <span className="font-bold text-gray-700">돌아가기</span>
                    </button>
                    <h1 className="text-3xl font-black text-gray-800 tracking-tight">방명록</h1>
                    <div className="w-24"></div>
                </div>

                {/* Input Area */}
                <Panel className="bg-white/80 backdrop-blur-md p-6 border-white/50 shadow-2xl rounded-3xl overflow-hidden">
                    <form onSubmit={handleSendMessage} className="space-y-4">
                        <div className="relative">
                            <textarea
                                value={newMessage}
                                onChange={(e) => setNewMessage(e.target.value)}
                                placeholder="멋진 한마디를 남겨보세요! ✨"
                                className="w-full px-6 py-4 bg-gray-50/50 border-2 border-gray-100 rounded-2xl outline-none focus:border-indigo-400 focus:bg-white transition-all resize-none min-h-[120px] font-bold text-gray-700 shadow-inner"
                            />
                            <div className="absolute bottom-4 right-4 text-[10px] font-bold text-gray-300">
                                {newMessage.length} / 500
                            </div>
                        </div>
                        <div className="flex justify-end">
                            <button
                                type="submit"
                                className="flex items-center gap-2 px-8 py-4 bg-indigo-600 text-white font-black rounded-2xl shadow-lg shadow-indigo-200 hover:bg-indigo-700 hover:-translate-y-1 transition-all active:scale-95 group"
                            >
                                <span>메시지 남기기</span>
                                <Send size={18} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                            </button>
                        </div>
                    </form>
                </Panel>

                {/* Message List Area */}
                <div className="space-y-4 pt-4">
                    <h2 className="text-sm font-black text-gray-400 uppercase tracking-widest px-2 flex items-center gap-2">
                        <span className="inline-block w-8 h-[2px] bg-indigo-100"></span>
                        모든 메시지 ({messages.length})
                    </h2>

                    {loading ? (
                        <div className="text-center py-10 text-gray-400 font-bold tracking-widest animate-pulse">
                            메시지를 불러오는 중...
                        </div>
                    ) : (
                        messages.map((msg) => (
                            <div
                                key={msg.id}
                                className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-all group relative overflow-hidden"
                            >
                                <div className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                                <div className="flex items-start gap-4">
                                    <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center flex-shrink-0 text-indigo-500 shadow-inner">
                                        <User size={24} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="flex items-center gap-3">
                                                <span className="font-extrabold text-gray-800 text-lg tracking-tight">
                                                    {msg.author_name}
                                                </span>
                                                <button
                                                    onClick={() => handleDeleteMessage(msg.id)}
                                                    className="opacity-0 group-hover:opacity-100 p-1.5 text-red-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                                                    title="삭제"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                            <div className="flex items-center gap-1.5 text-[11px] font-bold text-gray-400 bg-gray-50 px-3 py-1 rounded-full">
                                                <Clock size={12} />
                                                {new Date(msg.created_at).toLocaleString()}
                                            </div>
                                        </div>
                                        <p className="text-gray-600 font-bold leading-relaxed break-words">
                                            {msg.content}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {!loading && messages.length === 0 && (
                    <div className="py-20 text-center space-y-4 opacity-30">
                        <div className="text-6xl text-gray-400">📝</div>
                        <p className="font-black text-xl text-gray-500">아직 메시지가 없어요. 첫 인사를 남겨보세요!</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Guestbook;
