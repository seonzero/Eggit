import { useState, useEffect, useRef } from 'react';
import apiClient from '../../utils/apiClient';
import { X, Gift, BookOpen, HelpCircle, CheckCircle, AlertCircle } from 'lucide-react';

const GiftBoxModal = ({ onClose }) => {
    const [step, setStep] = useState('closed'); // closed -> opening -> opened
    const [giftContent, setGiftContent] = useState(null);
    const [activeTab, setActiveTab] = useState('quiz'); // quiz | blog

    // 퀴즈 상태
    const [selectedOption, setSelectedOption] = useState(null);
    const [quizResult, setQuizResult] = useState(null); // null, 'correct', 'incorrect'
    const [explanation, setExplanation] = useState("");

    const resultRef = useRef(null);

    useEffect(() => {
        if (quizResult && resultRef.current) {
            resultRef.current.scrollIntoView({
                behavior: 'smooth',
                block: 'center'
            });
        }
    }, [quizResult]);

    // 1. 선물 데이터 로드 및 열기 (자동 오픈)
    useEffect(() => {
        const fetchAndOpenGift = async () => {
            try {
                // 오늘의 선물 ID 조회
                const checkRes = await apiClient.get('/gift/today');
                if (checkRes.data.has_gift) {
                    const giftId = checkRes.data.gift_id;

                    // 선물 열기 API 호출
                    const openRes = await apiClient.post(`/gift/${giftId}/open`);
                    setGiftContent(openRes.data); // blog_item, quiz_item 포함

                    // 이미 푼 퀴즈인지 확인
                    if (checkRes.data.is_solved) {
                        setQuizResult('already_solved');
                        setExplanation("이미 정답을 맞추셨습니다!");
                    }

                    setStep('opened');
                }
            } catch (err) {
                console.error("선물 열기 실패:", err);
            }
        };

        setStep('opening');
        fetchAndOpenGift();
    }, []);

    // 2. 퀴즈 정답 제출
    const handleSubmitQuiz = async () => {
        if (selectedOption === null || quizResult === 'correct' || quizResult === 'already_solved') return;

        try {
            const checkRes = await apiClient.get('/gift/today');
            const giftId = checkRes.data.gift_id;

            const res = await apiClient.post(`/gift/${giftId}/solve`, {
                answer_idx: selectedOption
            });

            if (res.data.result === 'correct' || res.data.quest_status === 'already_cleared') {
                setQuizResult('correct');
                setExplanation(res.data.explanation || "정답입니다!");
                // 퀘스트 업데이트 이벤트 발생
                window.dispatchEvent(new Event('questUpdated'));
            } else {
                setQuizResult('incorrect');
                setExplanation("오답입니다. 다시 시도해보세요!");
            }
        } catch (err) {
            console.error("퀴즈 제출 에러:", err);
        }
    };

    if (step === 'closed') return null;

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm">

            {/* 1. 선물 상자 오픈 애니메이션 */}
            {step === 'opening' && (
                <div className="flex flex-col items-center animate-bounce">
                    <Gift size={120} className="text-pink-500 drop-shadow-[0_0_20px_rgba(236,72,153,0.6)]" />
                    <p className="text-white font-bold mt-4 text-xl animate-pulse">선물을 여는 중...</p>
                </div>
            )}

            {/* 2. 선물 내용 (탭 UI로 분리) */}
            {step === 'opened' && giftContent && (
                <div className="bg-white w-[90%] max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-scale-up">

                    {/* Header */}
                    <div className="bg-gradient-to-r from-indigo-500 to-purple-600 p-6 flex justify-between items-center text-white">
                        <h2 className="text-2xl font-black flex items-center gap-2">
                            <Gift className="animate-wiggle" /> 오늘의 선물
                        </h2>
                        <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-full transition-colors">
                            <X size={24} />
                        </button>
                    </div>

                    {/* Tabs */}
                    <div className="flex border-b border-gray-200">
                        <button
                            onClick={() => setActiveTab('quiz')}
                            className={`flex-1 py-4 font-bold text-sm flex items-center justify-center gap-2 transition-colors
                                ${activeTab === 'quiz' ? 'text-indigo-600 border-b-4 border-indigo-600 bg-indigo-50' : 'text-gray-400 hover:text-gray-600'}`}
                        >
                            <HelpCircle size={18} /> 일일 퀴즈
                        </button>
                        <button
                            onClick={() => setActiveTab('blog')}
                            className={`flex-1 py-4 font-bold text-sm flex items-center justify-center gap-2 transition-colors
                                ${activeTab === 'blog' ? 'text-green-600 border-b-4 border-green-600 bg-green-50' : 'text-gray-400 hover:text-gray-600'}`}
                        >
                            <BookOpen size={18} /> 블로그 주제 추천
                        </button>
                    </div>

                    {/* Content Area */}
                    <div className="p-6 overflow-y-auto custom-scrollbar flex-1 bg-gray-50">

                        {/* --- QUIZ TAB --- */}
                        {activeTab === 'quiz' && (
                            <div className="space-y-6">
                                <div className="bg-white p-6 rounded-2xl shadow-sm border border-indigo-100">
                                    <span className="inline-block px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-xs font-black mb-3">
                                        Today's Quiz
                                    </span>
                                    <h3 className="text-lg font-bold text-gray-800 leading-relaxed mb-6">
                                        Q. {giftContent.quiz_item?.question || "퀴즈 데이터를 불러오지 못했습니다."}
                                    </h3>

                                    <div className="space-y-3">
                                        {giftContent.quiz_item?.options?.map((opt, idx) => (
                                            <button
                                                key={idx}
                                                onClick={() => {
                                                    if (quizResult !== 'correct' && quizResult !== 'already_solved') {
                                                        setSelectedOption(idx);
                                                        setQuizResult(null); // 선택 바꾸면 결과 초기화
                                                    }
                                                }}
                                                disabled={quizResult === 'correct' || quizResult === 'already_solved'}
                                                className={`w-full p-4 rounded-xl text-left text-sm font-medium transition-all border-2
                                                    ${selectedOption === idx
                                                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700 shadow-md'
                                                        : 'border-gray-200 bg-white text-gray-600 hover:border-indigo-300'
                                                    }
                                                    ${(quizResult === 'correct' || quizResult === 'already_solved') && selectedOption !== idx ? 'opacity-50' : ''}
                                                `}
                                            >
                                                <span className="mr-2 font-bold">{String.fromCharCode(65 + idx)}.</span> {opt}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* 결과 및 제출 버튼 */}
                                <div
                                    className="flex flex-col items-center gap-4"
                                    ref={resultRef}
                                    tabIndex={-1}
                                >
                                    {quizResult === 'correct' || quizResult === 'already_solved' ? (
                                        <div className="w-full bg-green-100 border border-green-400 text-green-800 px-4 py-3 rounded-xl flex items-start gap-3 animate-fade-in">
                                            <CheckCircle className="flex-shrink-0 mt-0.5" />
                                            <div>
                                                <p className="font-bold">정답입니다! 🎉</p>
                                                <p className="text-sm mt-1">{explanation}</p>
                                            </div>
                                        </div>
                                    ) : quizResult === 'incorrect' ? (
                                        <div className="w-full bg-red-100 border border-red-400 text-red-800 px-4 py-3 rounded-xl flex items-center gap-3 animate-shake">
                                            <AlertCircle />
                                            <span className="font-bold">오답입니다. 다시 시도해보세요!</span>
                                        </div>
                                    ) : null}

                                    {quizResult !== 'correct' && quizResult !== 'already_solved' && (
                                        <button
                                            onClick={handleSubmitQuiz}
                                            disabled={selectedOption === null}
                                            className={`w-full py-4 rounded-xl font-black text-white shadow-lg transition-all
                                                ${selectedOption !== null
                                                    ? 'bg-gradient-to-r from-indigo-500 to-purple-600 hover:scale-[1.02] active:scale-95'
                                                    : 'bg-gray-300 cursor-not-allowed'}
                                            `}
                                        >
                                            정답 제출하기
                                        </button>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* --- BLOG TAB --- */}
                        {activeTab === 'blog' && (
                            <div className="space-y-6 animate-fade-in">
                                <div className="bg-white p-6 rounded-2xl shadow-sm border border-green-100">
                                    <span className="inline-block px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-black mb-3">
                                        Recommended Topic
                                    </span>
                                    <h3 className="text-xl font-bold text-gray-800 mb-4">
                                        {giftContent.blog_item?.title || "추천 주제가 없습니다."}
                                    </h3>
                                    <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                                        <p className="text-gray-600 text-sm leading-relaxed whitespace-pre-wrap">
                                            {giftContent.blog_item?.outline || "내용을 불러오는데 실패했습니다."}
                                        </p>
                                    </div>
                                </div>

                                <div className="bg-blue-50 p-5 rounded-2xl flex items-center gap-4 border border-blue-100">
                                    <div className="bg-white p-3 rounded-full shadow-sm">
                                        <BookOpen size={24} className="text-blue-500" />
                                    </div>
                                    <div className="flex-1">
                                        <p className="text-sm font-bold text-blue-900">이 주제로 글을 써볼까요?</p>
                                        <p className="text-xs text-blue-700">작성 후 '블로그 글 작성' 퀘스트도 완료해보세요!</p>
                                    </div>
                                </div>
                            </div>
                        )}

                    </div>
                </div>
            )}
        </div>
    );
};

export default GiftBoxModal;