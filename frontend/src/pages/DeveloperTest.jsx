import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import apiClient from '../utils/apiClient';
import useUserStore from '../store/useUserStore';
import eggImage from '../assets/images/egg/egg.png';

// Dynamically import child images
const childImages = import.meta.glob('../assets/images/child/*.png', { eager: true });

// Questions
const questions = [
    { id: 1, type: 'VL', weight: 2, q: "내가 개발하면서 더 희열을 느끼는 순간은?", a: "화면이 기가 막히게 움직일 때", b: "복잡한 데이터를 처리했을 때" },
    { id: 2, type: 'VL', weight: 1, q: "선호하는 개발 도구는?", a: "브라우저/Figma", b: "터미널/DB" },
    { id: 3, type: 'BA', weight: 2, q: "에러가 발생했을 때 나의 대처법은?", a: "일단 이리저리 고쳐본다", b: "원인과 가설을 먼저 세운다" },
    { id: 4, type: 'BA', weight: 1, q: "폴더 구조를 정할 때?", a: "필요할 때마다 만든다", b: "처음에 구조를 잡고 시작한다" },
    { id: 5, type: 'SG', weight: 2, q: "나의 공부 스타일은?", a: "하나를 파면 끝장을 본다", b: "이것저것 연결하는 게 재밌다" },
    { id: 6, type: 'SG', weight: 1, q: "팀 프로젝트 선호 역할은?", a: "특정 파트 담당", b: "전체적인 조율" },
];

// Results
// subtitle: 별명/수식어 (중간 글씨)
// title: 직군명 (큰 글씨, 둥근모체)
// desc: 설명 (마지막 줄)
const resultData = {
    "VBS": { subtitle: "🎨 인터랙티브 개발자", title: "FRONTEND", desc: "디자인 감각을 겸비한 프론트엔드 개발자! 화려한 애니메이션 구현은 나에게 맡겨주세요.", tags: ["#React", "#CSS장인", "#UI개발"], matchType: "VBS" },
    "LBS": { subtitle: "💾 데이터 설계자", title: "BACKEND", desc: "보이지 않는 곳에서 데이터를 처리하는 서버의 주인! 안정적인 서버가 최고입니다.", tags: ["#Java", "#DB", "#API"], matchType: "LBS" },
    "LBG": { subtitle: "🦄 만능 올라운더", title: "FULL STACK", desc: "프론트부터 서버까지 혼자서도 잘해요! 스타트업에서 가장 사랑받는 인재.", tags: ["#Node.js", "#Next.js", "#혼자다함"], matchType: "LBG" },
    "VBG": { subtitle: "🎮 게임/앱 크리에이터", title: "GAME/APP", desc: "내 손안의 작은 세상을 창조합니다. 물리 엔진과 로직을 동시에 다루는 능력자.", tags: ["#Unity", "#Unreal", "#Mobile"], matchType: "VBG" },
    "LAS": { subtitle: "🧠 미래를 읽는 예언자", title: "AI/DATA", desc: "데이터 속에 숨겨진 보물을 찾는 탐험가! 모델을 학습시켜 지능을 만듭니다.", tags: ["#Python", "#Pytorch", "#AI"], matchType: "LAS" },
    "LAG": { subtitle: "🛡️ 철벽의 수문장", title: "DEVOPS/SEC", desc: "서비스가 죽지 않게 지키는 든든한 방패! 해커와 트래픽으로부터 서버를 사수합니다.", tags: ["#Docker", "#AWS", "#Security"], matchType: "LAG" },
    "VAG": { subtitle: "🗣️ 큰 그림을 그리는 리더", title: "PM", desc: "기술과 비즈니스를 연결하는 소통왕! 코딩보다는 제품의 방향을 정하는 게 즐겁습니다.", tags: ["#기획", "#Jira", "#소통"], matchType: "VAG" },
    "VAS": { subtitle: "✨ 프로덕트 디자이너", title: "UI/UX DESIGN", desc: "사용자의 마음을 읽어내는 공감 능력자! 코딩을 이해하는 디자이너는 천하무적입니다.", tags: ["#Figma", "#UX", "#Design"], matchType: "VAS" }
};

// Component: Retro Window from Image
const Window = ({ children, title, width = "max-w-3xl", color = "bg-[#B3E5FC]", noPadding = false }) => (
    <div className={`relative z-10 w-full ${width} transition-all duration-500`}>
        <div className="bg-white border-[3px] border-[#2D3748] shadow-[6px_6px_0_0_#A0AEC0]">
            {/* Title Bar */}
            <div className={`${color} border-b-[3px] border-[#2D3748] px-4 py-2 flex items-center justify-between`}>
                <span className="text-sm font-black text-[#2D3748]" style={{ fontFamily: 'RoundedFixedsys' }}>{title}</span>
                <div className="flex gap-1.5 text-[#2D3748]">
                    <div className="w-5 h-5 bg-white border-[2px] border-[#2D3748] flex items-center justify-center text-[10px] font-bold">-</div>
                    <div className="w-5 h-5 bg-white border-[2px] border-[#2D3748] flex items-center justify-center text-[10px] font-bold">□</div>
                    <div className="w-5 h-5 border-[2px] border-[#2D3748] flex items-center justify-center text-[10px] font-bold bg-[#FFB3B3]">×</div>
                </div>
            </div>
            {/* Content */}
            <div className={`${noPadding ? '' : 'p-6 md:p-8'} bg-white transition-all`}>
                {children}
            </div>
        </div>
    </div>
);

const GridBg = ({ children, bgColor = "bg-[#F0F9FF]", overlayColor = "rgba(125, 211, 252, 0.8)" }) => (
    <div className={`min-h-screen ${bgColor} relative flex items-center justify-center p-6 overflow-hidden transition-colors duration-1000`}>
        {/* Grid pattern */}
        <div className="absolute inset-0 pointer-events-none opacity-100" style={{
            backgroundImage: `
                linear-gradient(to right, ${overlayColor} 1px, transparent 1px),
                linear-gradient(to bottom, ${overlayColor} 1px, transparent 1px)
            `,
            backgroundSize: '32px 32px'
        }}></div>
        <div className="relative z-10 w-full flex justify-center items-center">
            {children}
        </div>
    </div>
);

const DeveloperTest = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { user: currentUser, setUser } = useUserStore();
    const [step, setStep] = useState(0);
    const [scores, setScores] = useState({ V: 0, L: 0, B: 0, A: 0, S: 0, G: 0 });
    const [animState, setAnimState] = useState('result');
    const [skipMatchType, setSkipMatchType] = useState(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);

    // Fetch user info if missing
    useEffect(() => {
        if (!currentUser) {
            apiClient.get('/users/me')
                .then(res => setUser(res.data))
                .catch(err => console.error("User info fetch failed:", err));
        }
    }, [currentUser, setUser]);

    // Initial load check for skip mode
    useEffect(() => {
        if (location.state?.mode === 'egg') {
            setStep(questions.length + 1); // Pass questions
            setAnimState('egg');
            setSkipMatchType(location.state?.matchType);
        }
    }, [location.state]);

    const handleAnswer = (choice) => {
        const currentQ = questions[step - 1];
        const weight = currentQ?.weight || 1;
        setScores(prev => ({ ...prev, [choice]: prev[choice] + weight }));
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
            if (!skipMatchType) {
                await apiClient.post(`/avatar/`, { match_type: resultCode }).catch(err => {
                    console.warn("Avatar already exists or failed to create:", err);
                });
            }
            await apiClient.post(`/avatar/gain-exp?amount=10`);
            window.dispatchEvent(new Event('avatarUpdated'));
            setTimeout(() => {
                setAnimState('hatched');
                setTimeout(() => {
                    navigate('/', { replace: true });
                }, 3000);
            }, 1500);

        } catch (err) {
            console.error("Egg cracking process failed:", err);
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
            <GridBg>
                <Window title="welcome.exe" width="max-w-2xl" color="bg-[#FFD1DA]">
                    <div className="text-center space-y-10">
                        <div className="space-y-4">
                            <h1 className="text-5xl font-black text-[#4A5568] pb-6 tracking-tighter" style={{ fontFamily: 'RoundedFixedsys' }}>
                                개발자 유형 테스트
                            </h1>
                            <p className="text-2xl text-[#718096] font-bold">
                                나는 어떤 개발자일까? 🤔
                            </p>
                        </div>
                        <button
                            onClick={() => setStep(1)}
                            className="bg-white border-[3px] border-[#2D3748] px-12 py-5 text-[#2D3748] font-black text-2xl hover:bg-[#F7FAFC] shadow-[4px_4px_0_0_#2D3748] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
                            style={{ fontFamily: 'RoundedFixedsys' }}
                        >
                            시작하기 ➔
                        </button>
                    </div>
                </Window>
            </GridBg>
        );
    }

    if (step <= questions.length) {
        const currentQ = questions[step - 1];
        const progress = (step / questions.length) * 100;

        return (
            <GridBg>
                <div className="w-full max-w-2xl flex flex-col gap-6 animate-fade-in">
                    {/* Persistent Progress Bar Area */}
                    <div className="space-y-2 bg-white/50 p-4 border-[3px] border-[#2D3748] shadow-[4px_4px_0_0_#A0AEC0]">
                        <div className="flex justify-between items-end">
                            <span className="text-xs font-black text-[#4A5568]" style={{ fontFamily: 'RoundedFixedsys' }}>ATTAINING DREAMS...</span>
                            <div className="text-right text-sm font-bold text-[#4A5568]" style={{ fontFamily: 'Mulmaru' }}>{Math.round(progress)}%</div>
                        </div>
                        <div className="h-5 bg-white border-[3px] border-[#2D3748] rounded-none overflow-hidden p-0.5">
                            <div className="h-full bg-sky-400 transition-all duration-700 ease-out" style={{ width: `${progress}%` }}></div>
                        </div>
                    </div>

                    {/* Stable Question Window */}
                    <Window title={`question_${step}.exe`} width="max-w-none" color="bg-[#E0F2FE]">
                        <div className="space-y-8">
                            <div key={step} className="text-center py-4 animate-scale-in">
                                <h2 className="text-2xl md:text-3xl font-black text-[#2D3748] leading-tight" style={{ fontFamily: 'RoundedFixedsys' }}>
                                    {currentQ.q}
                                </h2>
                            </div>

                            <div className="grid gap-4">
                                <button
                                    onClick={() => handleAnswer(currentQ.type[0])}
                                    className="w-full p-5 bg-white border-[3px] border-[#2D3748] hover:bg-[#FEEBC8] text-[#2D3748] font-black text-lg shadow-[4px_4px_0_0_#CBD5E1] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all text-left flex items-center gap-4"
                                    style={{ fontFamily: 'RoundedFixedsys' }}
                                >
                                    <span className="w-8 h-8 bg-[#B3E5FC] border-2 border-[#2D3748] flex items-center justify-center shrink-0 text-sm">1</span>
                                    <span className="flex-1" style={{ fontFamily: 'Mulmaru' }}>{currentQ.a}</span>
                                </button>
                                <button
                                    onClick={() => handleAnswer(currentQ.type[1])}
                                    className="w-full p-5 bg-white border-[3px] border-[#2D3748] hover:bg-[#FEEBC8] text-[#2D3748] font-black text-lg shadow-[4px_4px_0_0_#CBD5E1] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all text-left flex items-center gap-4"
                                    style={{ fontFamily: 'RoundedFixedsys' }}
                                >
                                    <span className="w-8 h-8 bg-[#B3E5FC] border-2 border-[#2D3748] flex items-center justify-center shrink-0 text-sm">2</span>
                                    <span className="flex-1" style={{ fontFamily: 'Mulmaru' }}>{currentQ.b}</span>
                                </button>
                            </div>
                        </div>
                    </Window>
                </div>
            </GridBg>
        );
    }

    const resultCode = getResultCode();
    const result = resultData[resultCode];

    // 알 화면
    if (animState === 'egg') {
        return (
            <GridBg>
                <div className="relative z-10 flex flex-col items-center gap-16 animate-fade-in">
                    <div onClick={handleEggClick} className="cursor-pointer transition-transform hover:scale-110 active:scale-90 animate-bounce-slow">
                        <img src={eggImage} alt="egg" className="w-[30rem] h-[30rem] object-contain drop-shadow-[10px_10px_0_0_rgba(45,55,72,0.1)]" />
                    </div>
                    <div className="animate-bounce">
                        <p className="text-3xl font-black text-[#4A5568]" style={{ fontFamily: 'RoundedFixedsys' }}>
                            알이 깨어나려고 해요!
                        </p>
                        <p className="text-xl font-black text-[#5f656f] text-center" style={{ fontFamily: 'RoundedFixedsys' }}>
                            (클릭으로 부화시키기)
                        </p>
                    </div>
                </div>
            </GridBg>
        );
    }

    // 알 깨지는 중 애니메이션
    if (animState === 'cracking') {
        return (
            <GridBg>
                <div className="relative z-10 animate-shake">
                    <img src={eggImage} alt="cracking egg" className="w-[30rem] h-[30rem] object-contain drop-shadow-[10px_10px_0_0_rgba(45,55,72,0.1)] opacity-90" />
                </div>
            </GridBg>
        );
    }

    // 알이 깨진 후 캐릭터 표시 (레벨업 연출)
    if (animState === 'hatched') {
        const childImageSrc = childImages[`../assets/images/child/${resultCode.toUpperCase()}.png`]?.default;

        return (
            <GridBg bgColor="bg-white" overlayColor="rgba(255, 209, 218, 0.4)">
                <div className="absolute inset-0 bg-white animate-flash z-50 pointer-events-none"></div>
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-40">
                    {[...Array(12)].map((_, i) => (
                        <span key={i} className="animate-sparkle-once text-5xl absolute" style={{
                            top: `${Math.random() * 100}%`,
                            left: `${Math.random() * 100}%`,
                            animationDelay: `${Math.random() * 0.5}s`
                        }}>✨</span>
                    ))}
                </div>

                <Window title="system message: new friend acquired!" color="bg-[#FFD1DA]">
                    <div className="text-center space-y-12 animate-slide-up">
                        <div className="space-y-4">
                            <h1 className="text-6xl font-black text-[#FFB3B3] tracking-tighter" style={{ fontFamily: 'RoundedFixedsys' }}>
                                CONGRATULATIONS!
                            </h1>
                            <p className="text-3xl font-black text-[#4A5568]" style={{ fontFamily: 'RoundedFixedsys' }}>
                                {currentUser?.name || currentUser?.username || '당신'}님만을 위한 아바타 탄생! ✨
                            </p>
                        </div>

                        <div className="relative py-8">
                            <div className="absolute inset-0 flex items-center justify-center -z-10">
                                <div className="w-[28rem] h-[28rem] bg-[#FFF5F5] rounded-full blur-[40px] animate-pulse"></div>
                            </div>

                            {childImageSrc && (
                                <img src={childImageSrc} alt="character" className="w-[18rem] h-[18rem] mx-auto object-contain drop-shadow-[8px_8px_0_0_#FFF0F0] animate-bounce-slow" />
                            )}
                        </div>

                        <p className="text-2xl text-[#A0AEC0] font-black animate-pulse" style={{ fontFamily: 'RoundedFixedsys' }}>
                            잠시 후 보금자리로 이동합니다...
                        </p>
                    </div>
                </Window>
            </GridBg>
        );
    }

    return (
        <GridBg bgColor="bg-indigo-50" overlayColor="rgba(190, 227, 248, 0.6)">
            <div className="animate-result-pop">
                <Window title="test_result.txt" color="bg-[#BEE3F8]" width="max-w-4xl">
                    <div className="text-center space-y-10">
                        <div className="space-y-4">
                            <p className="text-2xl font-black text-[#3182CE] tracking-[0.15em]" style={{ fontFamily: 'Mulmaru' }}>
                                {result.subtitle}
                            </p>
                            <h2 className="text-6xl md:text-7xl font-black text-[#2D3748] leading-none tracking-tighter" style={{ fontFamily: 'RoundedFixedsys, sans-serif' }}>
                                {result.title}
                            </h2>
                        </div>

                        <div className="bg-[#EDF2F7] p-8 border-[3px] border-[#2D3748] shadow-inner">
                            <p className="text-xl text-[#4A5568] font-black leading-relaxed" style={{ fontFamily: 'Mulmaru' }}>
                                {result.desc}
                            </p>
                        </div>

                        <div className="flex gap-3 justify-center flex-wrap pt-2">
                            {result.tags.map((tag, i) => (
                                <span key={i} className="px-6 py-2 bg-white text-[#2D3748] border-[2px] border-[#2D3748] font-black text-base shadow-[3px_3px_0_0_#cbd5e0]" style={{ fontFamily: 'Mulmaru' }}>
                                    {tag}
                                </span>
                            ))}
                        </div>

                        <div className="pt-4">
                            <button
                                onClick={handleStartEggit}
                                className="w-full py-6 bg-[#4A5568] hover:bg-[#2D3748] text-white border-[3px] border-[#2D3748] font-black text-2xl shadow-[6px_6px_0_0_#CBD5E1] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
                                style={{ fontFamily: 'RoundedFixedsys' }}
                            >
                                START Eggit ➔
                            </button>
                        </div>
                    </div>
                </Window>
            </div>
        </GridBg>
    );
};

export default DeveloperTest;
