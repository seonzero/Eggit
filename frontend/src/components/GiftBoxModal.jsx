import { useState, useEffect } from 'react';
import apiClient from '../utils/apiClient';
import { X, Gift, CheckCircle, AlertCircle } from 'lucide-react';

const GiftBoxModal = ({ onClose }) => {
    const [step, setStep] = useState('box'); // box -> open -> quiz -> result
    const [giftData, setGiftData] = useState(null);
    const [selectedOption, setSelectedOption] = useState(null);
    const [quizResult, setQuizResult] = useState(null);

    // 선물 열기 (API 호출)
    const openGift = async () => {
        try {
            // 1. 오늘의 선물 ID 조회
            const checkRes = await apiClient.get('/gift/today');
            if (!checkRes.data.has_gift) return;

            // 2. 선물 오픈 요청
            const openRes = await apiClient.post(`/gift/${checkRes.data.gift_id}/open`);
            setGiftData({ ...openRes.data, id: checkRes.data.gift_id }); // ID 포함 저장
            setStep('open');
        } catch (err) {
            console.error(err);
            alert("선물을 여는 중 오류가 발생했습니다.");
        }
    };

    // 퀴즈 제출
    const submitQuiz = async () => {
        if (selectedOption === null) return;
        try {
            const res = await apiClient.post(`/gift/${giftData.id}/solve`, { answer_idx: selectedOption });
            setQuizResult(res.data);
            setStep('result');

            // 정답이면 퀘스트 갱신 이벤트 발생
            if (res.data.result === 'correct') {
                window.dispatchEvent(new Event('questUpdated'));
            }
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden relative animate-scale-up">
                <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"><X size={24} /></button>

                {/* Step 1: 닫힌 상자 */}
                {step === 'box' && (
                    <div className="p-10 text-center cursor-pointer" onClick={openGift}>
                        <Gift size={80} className="mx-auto text-pink-500 animate-bounce mb-4" />
                        <h3 className="text-xl font-bold text-gray-800">오늘의 선물이 도착했습니다!</h3>
                        <p className="text-gray-500 text-sm mt-2">상자를 클릭해서 열어보세요.</p>
                    </div>
                )}

                {/* Step 2: 오픈된 내용 (퀴즈 전) */}
                {step === 'open' && (
                    <div className="p-6">
                        <div className="text-center mb-6">
                            <span className="bg-purple-100 text-purple-700 text-xs font-bold px-2 py-1 rounded-full">Daily Quiz</span>
                            <h3 className="text-lg font-bold mt-2">{giftData.quiz_item.question}</h3>
                        </div>
                        <div className="space-y-2">
                            {giftData.quiz_item.options.map((opt, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => setSelectedOption(idx)}
                                    className={`w-full p-3 text-left rounded-xl border-2 transition-all ${
                                        selectedOption === idx ? 'border-purple-500 bg-purple-50 text-purple-700 font-bold' : 'border-gray-100 hover:bg-gray-50 text-gray-600'
                                    }`}
                                >
                                    {opt}
                                </button>
                            ))}
                        </div>
                        <button 
                            onClick={submitQuiz}
                            disabled={selectedOption === null}
                            className="w-full mt-6 py-3 bg-purple-600 text-white rounded-xl font-bold hover:bg-purple-700 disabled:opacity-50"
                        >
                            정답 제출하기
                        </button>
                    </div>
                )}

                {/* Step 3: 결과 화면 */}
                {step === 'result' && (
                    <div className="p-8 text-center">
                        {quizResult.result === 'correct' ? (
                            <>
                                <CheckCircle size={60} className="mx-auto text-green-500 mb-4 animate-bounce" />
                                <h3 className="text-2xl font-black text-gray-800">정답입니다! 🎉</h3>
                                <p className="text-gray-600 mt-2">{quizResult.explanation}</p>
                                {quizResult.quest_cleared && (
                                    <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-700 text-sm font-bold">
                                        ✨ 일일 퀘스트 완료! (+{quizResult.reward_xp} XP)
                                    </div>
                                )}
                            </>
                        ) : (
                            <>
                                <AlertCircle size={60} className="mx-auto text-red-500 mb-4 animate-shake" />
                                <h3 className="text-2xl font-black text-gray-800">아쉽네요... 😢</h3>
                                <p className="text-gray-600 mt-2">{quizResult.message}</p>
                                <button onClick={() => setStep('open')} className="mt-4 text-purple-600 font-bold hover:underline">다시 풀기</button>
                            </>
                        )}
                        
                        {/* 블로그 주제 제안 (정답일 때만 표시하거나 항상 표시) */}
                        {quizResult.result === 'correct' && (
                            <div className="mt-8 pt-6 border-t border-gray-100">
                                <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mb-2">오늘의 추천 글감</p>
                                <div className="bg-gray-50 p-4 rounded-xl text-left">
                                    <h4 className="font-bold text-gray-800 text-sm">💡 {giftData.blog_item.title}</h4>
                                    <p className="text-xs text-gray-500 mt-1 line-clamp-2">{giftData.blog_item.outline}</p>
                                </div>
                                <button className="w-full mt-3 py-2 bg-gray-900 text-white rounded-lg text-xs font-bold hover:bg-black">
                                    이 주제로 글쓰기
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default GiftBoxModal;