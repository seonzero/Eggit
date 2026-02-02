import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import apiClient from '../utils/apiClient';
import eggImage from '../assets/images/egg/egg.png';

// Dynamically import child images
const childImages = import.meta.glob('../assets/images/child/*.png', { eager: true });

// Questions
const questions = [
    { id: 1, type: 'VL', weight: 2, q: "내가 개발하면서 더 희열를 느끼는 순간은?", a: "화면이 기가 막히게 움직일 때", b: "복잡한 데이터를 처리했을 때" },
    { id: 2, type: 'VL', weight: 1, q: "선호하는 개발 도구는?", a: "브라우저/Figma", b: "터미널/DB" },
    { id: 3, type: 'BA', weight: 2, q: "에러가 발생했을 때 나의 대처법은?", a: "일단 이리저리 고쳐본다", b: "원인과 가설을 먼저 세운다" },
    { id: 4, type: 'BA', weight: 1, q: "폴더 구조를 정할 때?", a: "필요할 때마다 만든다", b: "처음에 구조를 잡고 시작한다" },
    { id: 5, type: 'SG', weight: 2, q: "나의 공부 스타일은?", a: "하나를 파면 끝장을 본다", b: "이것저것 연결하는 게 재밌다" },
    { id: 6, type: 'SG', weight: 1, q: "팀 프로젝트 선호 역할은?", a: "특정 파트 담당", b: "전체적인 조율" },
];

// Results
const resultData = {
    "VBS": { title: "🎨 픽셀 아티스트", desc: "사용자의 눈을 즐겁게 하는 UI의 마법사", tags: ["#React", "#CSS", "#인터랙션"], matchType: "VBS" },
    "LBS": { title: "💾 데이터 설계자", desc: "보이지 않는 곳에서 데이터를 처리하는 서버의 주인", tags: ["#Java", "#DB", "#API"], matchType: "LBS" },
    "LBG": { title: "🦄 만능 올라운더", desc: "프론트부터 서버까지 혼자서도 잘해요", tags: ["#Node.js", "#Next.js", "#풀스택"], matchType: "LBG" },
    "VBG": { title: "🎮 인터랙티브 크리에이터", desc: "내 손안의 작은 세상을 창조합니다", tags: ["#Unity", "#Unreal", "#Mobile"], matchType: "VBG" },
    "LAS": { title: "🧠 미래를 읽는 예언자", desc: "데이터 속에 숨겨진 보물을 찾는 탐험가", tags: ["#Python", "#Pytorch", "#AI"], matchType: "LAS" },
    "LAG": { title: "🛡️ 철벽의 수문장", desc: "서비스가 죽지 않게 지키는 든든한 방패", tags: ["#Docker", "#AWS", "#Security"], matchType: "LAG" },
    "VAG": { title: "🗣️ 큰 그림을 그리는 리더", desc: "기술과 비즈니스를 연결하는 소통왕", tags: ["#기획", "#Jira", "#소통"], matchType: "VAG" },
    "VAS": { title: "✨ 사용자 경험 설계자", desc: "사용자의 마음을 읽어내는 공감 능력자", tags: ["#Figma", "#UX", "#디자인"], matchType: "VAS" }
};

const DeveloperTest = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [step, setStep] = useState(0);
    const [scores, setScores] = useState({ V: 0, L: 0, B: 0, A: 0, S: 0, G: 0 });
    const [animState, setAnimState] = useState('result');
    const [skipMatchType, setSkipMatchType] = useState(null);

    // Initial load check for skip mode
    useEffect(() => {
        if (location.state?.mode === 'egg') {
            setStep(questions.length + 1); // Pass questions
            setAnimState('egg');
            setSkipMatchType(location.state?.matchType);
        }
    }, [location.state]);

    const handleAnswer = (choice) => {
        const currentQ = questions[step - 1]; // 현재 질문 직접 참조
        const weight = currentQ?.weight || 1;
        setScores(prev => ({ ...prev, [choice]: prev[choice] + weight }));

        // 다음 단계로 이동 (마지막 질문에서도 증가시켜서 결과 화면으로 이동)
        setStep(prev => prev + 1);
    };

    const getResultCode = () => {
        if (skipMatchType) return skipMatchType;
        const v_or_l = scores.V > scores.L ? 'V' : 'L';
        const b_or_a = scores.B > scores.A ? 'B' : 'A';
        const s_or_g = scores.S > scores.G ? 'S' : 'G';
        return `${v_or_l}${b_or_a}${s_or_g}`;
    };

    const handleStartEggit = () => {
        setAnimState('egg');
    };

    const handleEggClick = async () => {
        setAnimState('cracking');
        const resultCode = getResultCode();

        try {
            // 1. 아바타가 없으면 생성 (있으면 400 에러나지만 무시)
            if (!skipMatchType) {
                await apiClient.post(`/avatar/`, { match_type: resultCode }).catch(err => {
                    console.warn("Avatar already exists or failed to create:", err);
                });
            }

            // 2. 알을 깨기 위해 경험치 부여 (10 EXP면 1렙에서 2렙으로 CHILD 진화)
            await apiClient.post(`/avatar/gain-exp?amount=10`);

            // 3. 진화 성공 이벤트 전파 (메인 화면 등에서 즉시 반영되도록)
            window.dispatchEvent(new Event('avatarUpdated'));

            // 4. 성공 후 hatched 상태로 변경
            setTimeout(() => {
                setAnimState('hatched');
                // 3초 후 메인으로 이동 (이미지 충분히 보여주기 위해)
                setTimeout(() => {
                    navigate('/', { replace: true });
                }, 3000);
            }, 1500);

        } catch (err) {
            console.error("Egg cracking process failed:", err);
            // 에러나도 일단 hatched로 보여줌 (사용자 경험상)
            setTimeout(() => {
                setAnimState('hatched');
                setTimeout(() => {
                    navigate('/', { replace: true });
                }, 3000);
            }, 1500);
        }
    };

    if (step === 0) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 flex items-center justify-center p-4">
                <div className="max-w-md w-full text-center space-y-8 animate-fade-in">
                    <div className="space-y-4">
                        <h1 className="text-5xl font-black text-gray-800" style={{ fontFamily: 'RoundedFixedsys' }}>
                            개발자 유형 테스트
                        </h1>
                        <p className="text-xl text-gray-600 font-bold">
                            나는 어떤 개발자일까? 🤔
                        </p>
                    </div>
                    <button
                        onClick={() => setStep(1)}
                        className="w-full py-6 bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white rounded-2xl font-black text-xl shadow-2xl hover:shadow-purple-300/50 transition-all active:scale-95"
                    >
                        시작하기
                    </button>
                </div>
            </div>
        );
    }

    if (step <= questions.length) {
        const currentQ = questions[step - 1];
        const progress = (step / questions.length) * 100;

        return (
            <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 flex items-center justify-center p-4">
                <div className="max-w-2xl w-full space-y-6 animate-fade-in">
                    <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-500" style={{ width: `${progress}%` }}></div>
                    </div>

                    <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-8 shadow-xl border-2 border-gray-100">
                        <div className="mb-8">
                            <span className="text-sm font-bold text-indigo-500 mb-2 block">Q{step}</span>
                            <h2 className="text-2xl font-black text-gray-800 leading-tight" style={{ fontFamily: 'RoundedFixedsys' }}>
                                {currentQ.q}
                            </h2>
                        </div>

                        <div className="space-y-3">
                            <button
                                onClick={() => handleAnswer(currentQ.type[0])}
                                className="w-full p-6 bg-gradient-to-r from-blue-50 to-indigo-50 hover:from-blue-100 hover:to-indigo-100 border-2 border-blue-200 hover:border-blue-400 rounded-2xl text-left font-bold text-gray-800 transition-all hover:shadow-lg active:scale-98"
                            >
                                {currentQ.a}
                            </button>
                            <button
                                onClick={() => handleAnswer(currentQ.type[1])}
                                className="w-full p-6 bg-gradient-to-r from-purple-50 to-pink-50 hover:from-purple-100 hover:to-pink-100 border-2 border-purple-200 hover:border-purple-400 rounded-2xl text-left font-bold text-gray-800 transition-all hover:shadow-lg active:scale-98"
                            >
                                {currentQ.b}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    const resultCode = getResultCode();
    const result = resultData[resultCode];

    // 알 화면
    if (animState === 'egg') {
        return (
            <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 flex items-center justify-center overflow-hidden">
                <div onClick={handleEggClick} className="cursor-pointer transition-transform hover:scale-105 active:scale-95 animate-bounce-slow">
                    <img src={eggImage} alt="egg" className="w-96 h-96 object-contain drop-shadow-2xl animate-pulse" />
                </div>
                <div className="absolute bottom-20 text-center animate-bounce">
                    <p className="text-2xl font-black text-gray-600" style={{ fontFamily: 'RoundedFixedsys' }}>
                        알을 클릭하세요! 🥚
                    </p>
                </div>
            </div>
        );
    }

    // 알 깨지는 중 애니메이션
    if (animState === 'cracking') {
        return (
            <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 flex items-center justify-center overflow-hidden">
                <div className="animate-shake">
                    <img src={eggImage} alt="cracking egg" className="w-96 h-96 object-contain drop-shadow-2xl opacity-90" />
                </div>
            </div>
        );
    }

    // 알이 깨진 후 캐릭터 표시 (레벨업 연출)
    if (animState === 'hatched') {
        const childImageSrc = childImages[`../assets/images/child/${resultCode.toUpperCase()}.png`]?.default;

        return (
            <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 flex items-center justify-center p-4">
                <div className="max-w-2xl w-full text-center space-y-12 animate-fade-in">
                    <div className="space-y-4">
                        <h1 className="text-6xl font-black text-yellow-500 drop-shadow-lg" style={{ fontFamily: 'RoundedFixedsys' }}>
                            WELCOME TO EGGIT!
                        </h1>
                        <p className="text-3xl font-black text-indigo-600" style={{ fontFamily: 'RoundedFixedsys' }}>
                            당신만을 위한 아바타 탄생! ✨
                        </p>
                    </div>

                    <div className="relative py-10">
                        {/* Star burst effect background */}
                        <div className="absolute inset-0 flex items-center justify-center -z-10">
                            <div className="w-96 h-96 bg-yellow-200/50 rounded-full blur-3xl animate-pulse"></div>
                        </div>

                        {childImageSrc && (
                            <img src={childImageSrc} alt="character" className="w-80 h-80 mx-auto object-contain drop-shadow-2xl animate-bounce-slow" />
                        )}
                    </div>

                    <p className="text-xl text-gray-500 font-bold animate-pulse">
                        잠시 후 당신의 아지트로 이동합니다...
                    </p>
                </div>
            </div>
        );
    }

    // 결과 화면 (Eggit 시작하기 버튼)
    return (
        <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 flex items-center justify-center p-4">
            <div className="max-w-2xl w-full text-center space-y-8 animate-fade-in">
                <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-8 shadow-xl border-2 border-gray-100">
                    <h2 className="text-4xl font-black text-gray-800 mb-4" style={{ fontFamily: 'RoundedFixedsys' }}>
                        {result.title}
                    </h2>
                    <p className="text-lg text-gray-600 font-bold mb-6">
                        {result.desc}
                    </p>
                    <div className="flex gap-2 justify-center flex-wrap">
                        {result.tags.map((tag, i) => (
                            <span key={i} className="px-4 py-2 bg-gradient-to-r from-indigo-100 to-purple-100 text-indigo-700 rounded-full font-bold text-sm border-2 border-indigo-200">
                                {tag}
                            </span>
                        ))}
                    </div>
                </div>

                <button
                    onClick={handleStartEggit}
                    className="w-full py-6 bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white rounded-2xl font-black text-xl shadow-2xl hover:shadow-purple-300/50 transition-all active:scale-95"
                >
                    Eggit 시작하기
                </button>
            </div>
        </div>
    );
};

export default DeveloperTest;