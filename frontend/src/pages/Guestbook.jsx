import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Send, Trash2, User, Clock } from 'lucide-react';
import { Panel } from '../components/CommonUI';

/**
 * Guestbook Page
 * A premium space for users to leave messages for each other.
 */
const Guestbook = () => {
    const navigate = useNavigate();
    const [messages, setMessages] = useState([
        { id: 1, author: "EggMaster", content: "멋진 아바타네요! 응원합니다!", timestamp: "2026-01-28 14:20" },
        { id: 2, author: "CodeKing", content: "오늘의 커밋도 화이팅입니다! 🚀", timestamp: "2026-01-29 09:15" },
        { id: 3, author: "Githuber", content: "방명록 흔들고 갑니다~ 총총", timestamp: "2026-01-29 11:45" },
    ]);
    const [newMessage, setNewMessage] = useState("");

    const handleSendMessage = (e) => {
        e.preventDefault();
        if (!newMessage.trim()) return;

        const message = {
            id: Date.now(),
            author: "나", // 실제 로그인한 유저로 변경 필요
            content: newMessage,
            timestamp: new Date().toLocaleString(),
        };

        setMessages([message, ...messages]);
        setNewMessage("");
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
                    <div className="w-24"></div> {/* Balance spacer */}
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

                    {messages.map((msg) => (
                        <div
                            key={msg.id}
                            className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-all group relative overflow-hidden"
                        >
                            {/* Decorative line */}
                            <div className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity"></div>

                            <div className="flex items-start gap-4">
                                <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center flex-shrink-0 text-indigo-500 shadow-inner">
                                    <User size={24} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="font-extrabold text-gray-800 text-lg tracking-tight">
                                            {msg.author}
                                        </span>
                                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-gray-400 bg-gray-50 px-3 py-1 rounded-full">
                                            <Clock size={12} />
                                            {msg.timestamp}
                                        </div>
                                    </div>
                                    <p className="text-gray-600 font-bold leading-relaxed break-words">
                                        {msg.content}
                                    </p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {messages.length === 0 && (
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
