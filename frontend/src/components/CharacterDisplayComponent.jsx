import { useState } from 'react';
import useUserStore from '../store/useUserStore';

/**
 * 캐릭터 디스플레이 컴포넌트
 * 다마고찌 + AI 코치 말풍선
 * 캐릭터 이미지는 placeholder (추후 asset으로 교체)
 */
const CharacterDisplayComponent = () => {
    const { avatar, petCharacter } = useUserStore();
    const [isClicked, setIsClicked] = useState(false);

    const handlePetCharacter = () => {
        setIsClicked(true);
        petCharacter();
        setTimeout(() => setIsClicked(false), 500);
    };

    // 성장 단계별 placeholder 이미지 (추후 asset으로 교체)
    const getCharacterEmoji = () => {
        switch (avatar.stage) {
            case 'EGG': return '🥚';
            case 'BABY': return '🐣';
            case 'ADULT': return '🐥';
            default: return '🥚';
        }
    };

    return (
        <div className="relative flex flex-col items-center h-full">
            {/* AI 코치 말풍선 */}
            <div className="relative z-20 mb-4 max-w-lg w-full px-4">
                <div className="bg-white rounded-2xl px-6 py-4 shadow-lg border-2 border-gray-200 relative">
                    <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 w-4 h-4 bg-white border-r-2 border-b-2 border-gray-200 rotate-45"></div>
                    <p className="text-gray-700 text-center font-medium text-sm leading-relaxed">
                        {avatar.statusMessage}
                    </p>
                </div>
            </div>

            {/* 캐릭터 영역 */}
            <div
                className="relative w-full max-w-xl aspect-[4/3] cursor-pointer overflow-hidden"
                onClick={handlePetCharacter}
            >
                {/* 방 배경 */}
                <div className="absolute inset-0 rounded-xl overflow-hidden shadow-xl border-4 border-sky-300/50">

                    {/* 뒷벽 */}
                    <div className="absolute inset-x-[15%] top-[10%] bottom-[25%] bg-gradient-to-b from-[#d8e8f4] to-[#c8dce8] rounded-sm"></div>

                    {/* 왼쪽 벽 */}
                    <div
                        className="absolute left-0 top-0 bottom-0 w-[15%] bg-gradient-to-r from-[#a8c0d4] to-[#c0d4e4]"
                        style={{ clipPath: 'polygon(0 0, 100% 10%, 100% 75%, 0 100%)' }}
                    ></div>

                    {/* 오른쪽 벽 */}
                    <div
                        className="absolute right-0 top-0 bottom-0 w-[15%] bg-gradient-to-l from-[#a8c0d4] to-[#c0d4e4]"
                        style={{ clipPath: 'polygon(0 10%, 100% 0, 100% 100%, 0 75%)' }}
                    ></div>

                    {/* 바닥 */}
                    <div
                        className="absolute inset-x-0 bottom-0 h-[25%] bg-gradient-to-b from-[#b8d0e0] to-[#98b8cc]"
                        style={{ clipPath: 'polygon(15% 0, 85% 0, 100% 100%, 0 100%)' }}
                    ></div>

                    {/* 캐릭터 placeholder (추후 asset 이미지로 교체) */}
                    <div
                        className={`absolute bottom-[20%] left-1/2 -translate-x-1/2 transition-all duration-200 z-10 ${isClicked ? 'scale-110 -translate-y-2' : 'scale-100'
                            }`}
                    >
                        {/* 
              TODO: asset 이미지로 교체
              <img src="/assets/character/{stage}.png" alt="다마고찌" />
            */}
                        <div className="w-32 h-32 bg-gradient-to-b from-amber-100 to-amber-200 rounded-full flex items-center justify-center shadow-lg border-4 border-amber-300">
                            <span className="text-6xl">{getCharacterEmoji()}</span>
                        </div>
                        <p className="text-center text-xs text-gray-500 mt-2">
                            {avatar.stage === 'EGG' && '알 단계'}
                            {avatar.stage === 'BABY' && '애기 단계'}
                            {avatar.stage === 'ADULT' && '성인 단계'}
                        </p>
                    </div>

                    {/* 클릭 힌트 */}
                    <div className="absolute bottom-3 left-1/2 transform -translate-x-1/2 text-xs text-gray-600 bg-white/80 px-3 py-1 rounded-full backdrop-blur-sm shadow-sm z-20">
                        클릭하여 쓰다듬기 ✨
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CharacterDisplayComponent;
