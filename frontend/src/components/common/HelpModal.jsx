import { HelpCircle } from 'lucide-react';

/**
 * HelpModal - 사용설명서 모달 (Windows 95 Retro Style)
 * 
 * 초보 사용자를 위한 간단한 가이드를 제공합니다.
 */
const HelpModal = ({ isOpen, onClose }) => {
    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[9999] p-4"
            onClick={onClose}
        >
            <div
                className="w-[92%] max-w-3xl bg-white border-[3px] border-[#2D3748] overflow-hidden flex flex-col max-h-[90vh] animate-scale-in"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Retro Title Bar */}
                <div className="bg-[#B3E5FC] border-b-[3px] border-[#2D3748] px-5 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <HelpCircle size={20} className="text-[#2D3748]" />
                        <span className="text-base font-black text-[#2D3748]" style={{ fontFamily: 'RoundedFixedsys' }}>
                            eggit_guide.exe
                        </span>
                    </div>
                    <div className="flex gap-2">
                        <button className="w-7 h-7 bg-white border-[2px] border-[#2D3748] flex items-center justify-center text-xs font-bold cursor-default shadow-[1px_1px_0_0_#2D3748]">-</button>
                        <button className="w-7 h-7 bg-white border-[2px] border-[#2D3748] flex items-center justify-center text-xs font-bold cursor-default shadow-[1px_1px_0_0_#2D3748]">□</button>
                        <button
                            onClick={onClose}
                            className="w-7 h-7 bg-[#FFB3B3] border-[2px] border-[#2D3748] flex items-center justify-center text-sm font-bold hover:bg-[#ff8a8a] transition-colors shadow-[1px_1px_0_0_#2D3748]"
                        >
                            ×
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="overflow-y-auto max-h-[calc(90vh-60px)] px-8 md:px-12 py-8 md:py-10 bg-white custom-scrollbar">
                    {/* Introduction */}
                    <div className="mb-10">
                        <h3 className="text-2xl md:text-3xl font-black text-[#2D3748] mb-6 flex items-center gap-3" style={{ fontFamily: 'RoundedFixedsys' }}>
                            <span className="text-3xl">✨</span>
                            여긴 뭐하는 곳이냐면요!
                        </h3>
                        <p className="text-[#4A5568] font-bold text-lg md:text-xl leading-relaxed mb-4" style={{ fontFamily: 'Umdot' }}>
                            Eggit은 <strong className="text-[#3182CE]">GitHub에서 코딩한 기록을 모아서</strong> 블로그로 정리해주고, 캐릭터가 같이 성장하는 웹사이트예요!
                        </p>
                        <p className="text-[#718096] font-medium text-base md:text-lg leading-relaxed" style={{ fontFamily: 'Umdot' }}>
                            복잡한 블로그 설정 없이 GitHub 계정만 있으면 <strong className="text-[#2D3748]">원클릭으로 나만의 기술 블로그</strong>를 만들 수 있어요.
                            AI가 커밋을 분석해서 글감도 추천해주니까 편하게 기록을 시작할 수 있답니다.
                        </p>
                    </div>

                    <hr className="border-t-[2px] border-[#E2E8F0] my-8" />

                    {/* What to Do */}
                    <div className="mb-10">
                        <h3 className="text-xl md:text-2xl font-black text-[#2D3748] mb-5 flex items-center gap-3" style={{ fontFamily: 'RoundedFixedsys' }}>
                            🕹️ 여기서 뭐 하면 돼?
                        </h3>

                        <div className="space-y-4 text-[#4A5568] font-medium text-base md:text-lg leading-relaxed" style={{ fontFamily: 'Umdot' }}>
                            <p>
                                <strong className="text-[#38A169] font-black">✓ 블로그 만들고 글 쓰기</strong><br />
                                Eggit AI agent가 GitHub 커밋을 분석해서 블로그 글감을 추천해줘요. 마크다운 에디터로 편하게 작성하면 자동으로 배포까지 완료!
                            </p>

                            <p>
                                <strong className="text-[#3182CE] font-black">✓ 퀘스트 완료하고 경험치 획득</strong><br />
                                일일 출석, 블로그 작성, 친구 방문 등 다양한 퀘스트를 자동으로 감지해요. 퀘스트를 완료하면 경험치를 받고, 아바타가 성장해요!
                            </p>

                            <p>
                                <strong className="text-[#805AD5] font-black">✓ 친구랑 함께 성장하기</strong><br />
                                친구를 추가하고 실시간 채팅도 하고, 서로의 홈에 방명록도 남겨보세요. 함께하면 더 빨리 성장할 수 있어요!
                            </p>
                        </div>
                    </div>

                    <hr className="border-t-[2px] border-[#E2E8F0] my-8" />

                    {/* Important Features */}
                    <div className="mb-10">
                        <h3 className="text-xl md:text-2xl font-black text-[#2D3748] mb-5 flex items-center gap-3" style={{ fontFamily: 'RoundedFixedsys' }}>
                            🎮 중요한 기능만 기억해요
                        </h3>

                        <div className="space-y-5 text-[#4A5568] font-medium text-base md:text-lg leading-relaxed" style={{ fontFamily: 'Umdot' }}>
                            <div>
                                <h4 className="font-black text-[#2D3748] text-lg mb-2 flex items-center gap-2">
                                    📝 글쓰기
                                </h4>
                                <p>
                                    내 GitHub 블로그에 글을 쓸 수 있어요. 좌측 패널에서 "Tech Blog 작성" 또는 "Docs 작성" 버튼을 눌러보세요.
                                    <strong className="text-[#3182CE]">AI 도우미</strong>가 커밋 내역을 분석해서 초안을 만들어주니 걱정 마세요!
                                </p>
                            </div>

                            <div>
                                <h4 className="font-black text-[#2D3748] text-lg mb-2 flex items-center gap-2">
                                    🎯 퀘스트
                                </h4>
                                <p>
                                    우측 패널에서 퀘스트를 확인할 수 있어요. 완료된 퀘스트를 클릭하면 <strong className="text-[#805AD5]">보상을 받고 레벨업</strong>할 수 있어요.
                                    레벨이 오르면 아바타가 진화할지도 몰라요! 🐣
                                </p>
                            </div>

                            <div>
                                <h4 className="font-black text-[#2D3748] text-lg mb-2 flex items-center gap-2">
                                    🎁 선물 상자
                                </h4>
                                <p>
                                    매일 오후 5시 30분에 <strong className="text-[#D53F8C]">AI가 맞춤형 선물</strong>을 준비해요.
                                    중앙 화면의 선물 상자를 클릭하면 깃허브 활동 기반 퀴즈와 블로그 글감 추천을 받을 수 있어요!
                                </p>
                            </div>
                        </div>
                    </div>

                    <hr className="border-t-[2px] border-[#E2E8F0] my-8" />

                    {/* Encouragement */}
                    <div className="bg-[#FEFCBF] border-l-[4px] border-[#F6AD55] px-6 py-5 rounded-r-lg">
                        <p className="text-[#744210] font-black text-xl mb-2" style={{ fontFamily: 'RoundedFixedsys' }}>
                            💡 걱정 마세요!
                        </p>
                        <p className="text-[#744210] font-bold text-base leading-relaxed" style={{ fontFamily: 'Umdot' }}>
                            완벽하게 안 해도 괜찮아요. <strong>조금씩 기록하면 캐릭터는 알아서 자라요 🐣</strong><br />
                            부담 갖지 말고 천천히 시작해보세요!
                        </p>
                    </div>
                </div>

                {/* Footer Button */}
                <div className="bg-[#F7FAFC] px-6 py-4 border-t-[3px] border-[#2D3748]">
                    <button
                        onClick={onClose}
                        className="w-full py-4 border-[3px] border-[#2D3748] bg-[#4A5568] text-white font-black text-xl hover:bg-[#2D3748] shadow-[8px_8px_0_0_#CBD5E1] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
                        style={{ fontFamily: 'RoundedFixedsys' }}
                    >
                        START! 🚀
                    </button>
                </div>
            </div>
        </div>
    );
};

export default HelpModal;
