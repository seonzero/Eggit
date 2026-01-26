import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import eggImage from '../assets/images/egg/egg.png';

// Dynamically import child images
const childImages = import.meta.glob('../assets/images/child/*.png', { eager: true });

// ----------------------------------------------------
// 1. 데이터 설정 (질문 & 결과)
// ----------------------------------------------------

// 질문 리스트 (총 6개: 각 섹션당 2개)
// weight: 2 (핵심 질문), weight: 1 (보조 질문)
const questions = [
    // Section 1: Visual vs Logic
    { id: 1, type: 'VL', weight: 2, q: "내가 개발하면서 더 희열을 느끼는 순간은?", a: "화면이 기가 막히게 움직일 때 (V)", b: "복잡한 데이터를 처리했을 때 (L)" },
    { id: 2, type: 'VL', weight: 1, q: "선호하는 개발 도구는?", a: "브라우저/Figma (V)", b: "터미널/DB (L)" },

    // Section 2: Build vs Architect
    { id: 3, type: 'BA', weight: 2, q: "에러가 발생했을 때 나의 대처법은?", a: "일단 이리저리 고쳐본다 (B)", b: "원인과 가설을 먼저 세운다 (A)" },
    { id: 4, type: 'BA', weight: 1, q: "폴더 구조를 정할 때?", a: "필요할 때마다 만든다 (B)", b: "처음에 구조를 잡고 시작한다 (A)" },

    // Section 3: Specialist vs Generalist
    { id: 5, type: 'SG', weight: 2, q: "나의 공부 스타일은?", a: "하나를 파면 끝장을 본다 (S)", b: "이것저것 연결하는 게 재밌다 (G)" },
    { id: 6, type: 'SG', weight: 1, q: "팀 프로젝트 선호 역할은?", a: "특정 파트 담당 (S)", b: "전체적인 조율 (G)" },
];

// 결과 데이터 (8가지 유형) - 백엔드 Match Type과 일치해야 함 (3글자 코드)
const resultData = {
    "VBS": { title: "🎨 픽셀 아티스트 (프론트엔드)", desc: "사용자의 눈을 즐겁게 하는 UI의 마법사! 화면 1px의 오차도 용납 못 합니다.", tags: ["#React", "#CSS", "#인터랙션"], matchType: "VBS" },
    "LBS": { title: "💾 데이터 설계자 (백엔드)", desc: "보이지 않는 곳에서 데이터를 처리하는 서버의 주인! 안정적인 서버가 최고입니다.", tags: ["#Java", "#DB", "#API"], matchType: "LBS" },
    "LBG": { title: "🦄 만능 올라운더 (풀스택)", desc: "프론트부터 서버까지 혼자서도 잘해요! 스타트업에서 가장 사랑받는 인재.", tags: ["#Node.js", "#Next.js", "#혼자다함"], matchType: "LBG" },
    "VBG": { title: "🎮 인터랙티브 크리에이터 (게임/앱)", desc: "내 손안의 작은 세상을 창조합니다. 화려한 이펙트와 로직을 동시에 다루죠.", tags: ["#Unity", "#Unreal", "#Mobile"], matchType: "VBG" },
    "LAS": { title: "🧠 미래를 읽는 예언자 (AI/데이터)", desc: "데이터 속에 숨겨진 보물을 찾는 탐험가! 모델을 학습시켜 지능을 만듭니다.", tags: ["#Python", "#Pytorch", "#AI"], matchType: "LAS" },
    "LAG": { title: "🛡️ 철벽의 수문장 (DevOps/보안)", desc: "서비스가 죽지 않게 지키는 든든한 방패! 해커와 트래픽으로부터 서버를 사수합니다.", tags: ["#Docker", "#AWS", "#Security"], matchType: "LAG" },
    "VAG": { title: "🗣️ 큰 그림을 그리는 리더 (PM)", desc: "기술과 비즈니스를 연결하는 소통왕! 코딩보다는 제품의 방향을 정하는 게 즐겁습니다.", tags: ["#기획", "#Jira", "#소통"], matchType: "VAG" },
    "VAS": { title: "✨ 사용자 경험 설계자 (UI/UX)", desc: "사용자의 마음을 읽어내는 공감 능력자! 개발 지식이 있는 디자이너는 천하무적입니다.", tags: ["#Figma", "#UX", "#디자인"], matchType: "VAS" }
};

// 동물 이름 매핑 (match_type -> 동물 이름)
const animalNames = {
    "LAG": "토끼",
    "LAS": "햄스터",
    "LBG": "고양이",
    "LBS": "다람쥐",
    "VAG": "강아지",
    "VAS": "여우",
    "VBG": "펭귄",
    "VBS": "라쿤"
};

// 성장 단계에 따른 접두사
const getAnimalNameWithPrefix = (matchType, growthStage) => {
    const baseName = animalNames[matchType] || "동물";

    if (growthStage === "ADULT") {
        return `멋진 ${baseName}`;
    } else if (growthStage === "CHILD") {
        return `귀여운 ${baseName}`;
    } else {
        return baseName;
    }
};

// ----------------------------------------------------
// 2. 컴포넌트 구현
// ----------------------------------------------------

const DeveloperTest = () => {
    const navigate = useNavigate();
    const [currentAvatar, setCurrentAvatar] = useState(null);
    // 상태 관리 (현재 페이지 번호, 점수)
    const [step, setStep] = useState(0); // 0:시작, 1~9:질문, 10:결과
    const [scores, setScores] = useState({ V: 0, L: 0, B: 0, A: 0, S: 0, G: 0 });

    // 애니메이션 상태: 'result' -> 'egg' -> 'cracking' -> 'hatched'
    const [animState, setAnimState] = useState('result');

    // [수정] 오직 1레벨(알) 유저만 바로 부화 애니메이션으로 보냄
    useEffect(() => {
        const token = localStorage.getItem("access_token");
        if (token) {
            axios.get(`${import.meta.env.VITE_API_URL}/avatar/me`, {
                headers: { Authorization: `Bearer ${token}` }
            })
                .then((res) => {
                    setCurrentAvatar(res.data);
                    if (res.data.level === 1) {
                        console.log("1레벨 유저: 부화 애니메이션으로 바로 이동합니다.");
                        setStep(questions.length + 1);
                        setAnimState('egg');
                    }
                })
                .catch((err) => {
                    if (err.response?.status !== 404) {
                        console.error("아바타 체크 중 오류:", err);
                    }
                });
        }
    }, [navigate]);

    // 답변 클릭 시 실행되는 함수
    const handleAnswer = (type, selected) => {
        // 현재 질문 가져오기 (step은 1부터 시작하므로 -1)
        const currentQ = questions[step - 1];
        const weight = currentQ.weight || 1; // 혹시 weight 없으면 1점

        // 점수 업데이트
        const newScores = { ...scores, [selected]: scores[selected] + weight };
        setScores(newScores);

        // 다음 단계
        if (step < questions.length) {
            setStep(step + 1);
        } else {
            setStep(questions.length + 1);
        }
    };

    // 결과 계산 함수 (3자리 코드 생성)
    const getResultCode = () => {
        // 1레벨 유저는 DB에 저장된 타입을 우선 사용
        if (currentAvatar && currentAvatar.level === 1) {
            return currentAvatar.match_type || "LAG";
        }

        let result = "";
        result += scores.V >= scores.L ? "V" : "L"; // V가 많으면 V, 아니면 L
        result += scores.B >= scores.A ? "B" : "A";
        result += scores.S >= scores.G ? "S" : "G";

        // 예외 처리: 데이터에 없는 조합이 나올 경우 Fallback 'LAG'
        if (!resultData[result]) return "LAG";
        return result;
    };

    // 테스트 완료 및 API 호출
    const handleStartEggit = async () => {
        const resultCode = getResultCode();
        const result = resultData[resultCode];

        try {
            const token = localStorage.getItem("access_token");
            if (!token) {
                alert("로그인 정보가 없습니다. 다시 로그인해주세요.");
                navigate("/login");
                return;
            }

            // === 아바타 생성/업데이트 로직 (신규 유저인 경우만) ===
            // 기존 아바타가 없는 경우(완전 신규)만 생성 API 호출
            if (!currentAvatar) {
                console.log("최초 접근: 새 아바타를 생성합니다:", result.matchType);

                // 2. 아바타 생성
                await axios.post(`${import.meta.env.VITE_API_URL}/avatar/`,
                    { match_type: result.matchType },
                    { headers: { Authorization: `Bearer ${token}` } }
                );

                // 3. Child로 진화시키기 (Lv 1 -> Lv 2)
                await axios.post(`${import.meta.env.VITE_API_URL}/avatar/gain-exp`,
                    null,
                    {
                        params: { amount: 15 }, // 10 Exp for Lv1 -> Lv2
                        headers: { Authorization: `Bearer ${token}` }
                    }
                );
            } else if (currentAvatar.level === 1) {
                // 이미 1레벨이면 경험치만 줘서 부화시킴
                console.log("1레벨 유저: 부화 처리를 시작합니다.");
                await axios.post(`${import.meta.env.VITE_API_URL}/avatar/gain-exp`,
                    null,
                    {
                        params: { amount: 15 },
                        headers: { Authorization: `Bearer ${token}` }
                    }
                );
            } else {
                console.log("기존 유저: 생성 API 호출을 건너뛰고 애니메이션만 재생합니다.");
            }

            // 1. 애니메이션 시작 (알 등장) - API 성공(또는 기존유저) 후 실행
            setAnimState('egg');

            // 4. 알이 등장한 후, 사용자 클릭을 기다림 (자동 깨짐 제거)
            // 클릭 핸들러는 아래 UI에서 처리

        } catch (error) {
            console.error("아바타 처리 실패:", error);
            alert("오류가 발생했습니다. 메인 페이지로 이동합니다.");
            localStorage.setItem("hasCompletedTest", "true");
            navigate("/", { replace: true });
        }
    };

    // 알 클릭 핸들러 (사용자가 알을 클릭하면 깨지기 시작)
    const handleEggClick = () => {
        if (animState !== 'egg') return; // 알 상태일 때만 작동

        setAnimState('cracking'); // 금 가는 효과
        setTimeout(() => {
            setAnimState('hatched'); // 캐릭터 등장

            // 잠시 후 메인으로 이동
            setTimeout(() => {
                localStorage.setItem("hasCompletedTest", "true");
                navigate("/", { replace: true });
            }, 2500); // 캐릭터 감상 시간

        }, 1500);
    };

    // --------------------------------------------------
    // 3. 화면 렌더링 (조건부 렌더링)
    // --------------------------------------------------

    // [화면 0] 애니메이션 진행 중일 때 (egg, cracking, hatched)
    if (animState !== 'result' && step > questions.length) {
        const resultCode = getResultCode();

        // 동적 이미지 로드
        const childImgKey = `../assets/images/child/${resultCode}.png`;
        const childModule = childImages[childImgKey];
        const childSrc = childModule ? childModule.default : eggImage;

        return (
            <div style={styles.wrapper}>
                <div style={styles.container}>
                    <h2 className="mb-8 text-2xl font-bold text-gray-700">
                        {animState === 'egg' ? '알을 생성하고 있습니다...' :
                            animState === 'cracking' ? '알이 깨어나고 있어요!' :
                                '새로운 동료가 태어났습니다!'}
                    </h2>

                    <div className="relative w-64 h-64 mx-auto flex items-center justify-center">
                        {/* Egg Image */}
                        {(animState === 'egg' || animState === 'cracking') && (
                            <div className="relative flex flex-col items-center">
                                <img
                                    src={eggImage}
                                    alt="Egg"
                                    onClick={handleEggClick}
                                    className={`w-48 h-auto transition-transform duration-300 cursor-pointer hover:scale-110
                                        ${animState === 'egg' ? 'animate-bounce-slow' : 'animate-shake'}
                                    `}
                                />
                                {animState === 'egg' && (
                                    <div className="mt-4 text-center animate-pulse">
                                        <p className="text-lg font-bold text-blue-600">👆 알을 클릭해서 깨보세요!</p>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Hatched Character Image */}
                        {animState === 'hatched' && (
                            <div className="animate-fade-in-up">
                                <img
                                    src={childSrc}
                                    alt="My Avatar"
                                    className="w-full h-full object-contain drop-shadow-2xl"
                                />
                                <div className="mt-4 text-xl font-bold text-blue-600 animate-pulse">
                                    {getAnimalNameWithPrefix(resultCode, "CHILD")} 생성 완료!
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Tailwind Keyframes injection for this component if specific ones needed */}
                <style>{`
                    @keyframes shake {
                        0%, 100% { transform: rotate(0deg); }
                        25% { transform: rotate(-10deg); }
                        75% { transform: rotate(10deg); }
                    }
                    .animate-shake {
                        animation: shake 0.5s infinite;
                    }
                    @keyframes fadeInUp {
                        from { opacity: 0; transform: translateY(20px); }
                        to { opacity: 1; transform: translateY(0); }
                    }
                    .animate-fade-in-up {
                        animation: fadeInUp 1s ease-out forwards;
                    }
                `}</style>
            </div>
        );
    }

    // [화면 1] 시작 페이지
    if (step === 0) {
        return (
            <div style={styles.wrapper}>
                <div style={styles.container}>
                    <h1>💻 개발자 성향 테스트 (D-MBTI)</h1>
                    <p>나에게 딱 맞는 개발 직무는 무엇일까?</p>
                    <button style={styles.button} onClick={() => setStep(1)}>테스트 시작하기</button>
                </div>
            </div>
        );
    }

    // [화면 2] 결과 페이지
    if (step > questions.length) {
        const resultCode = getResultCode();
        const result = resultData[resultCode];

        return (
            <div style={styles.wrapper}>
                <div style={styles.container}>
                    <h2>나의 개발자 유형은?</h2>
                    <h1 style={{ color: '#007BFF' }}>{result.title}</h1>
                    <p style={{ fontSize: '1.2rem', margin: '20px 0' }}>{result.desc}</p>

                    {/* 태그 보여주기 */}
                    <div style={{ marginBottom: '20px' }}>
                        {result.tags.map((tag, index) => (
                            <span key={index} style={styles.tag}>{tag}</span>
                        ))}
                    </div>

                    <p style={{ fontSize: '0.9rem', color: '#666', marginBottom: '20px' }}>
                        {currentAvatar && currentAvatar.level >= 2
                            ? "(성장 중인 아바타는 변경되지 않습니다.)"
                            : "시작하기를 누르면 나만의 캐릭터가 생성됩니다."}
                    </p>

                    <button style={styles.button} onClick={handleStartEggit}>
                        Eggit 시작하기
                    </button>
                </div>
            </div>
        );
    }

    // [화면 3] 질문 페이지
    const currentQuestion = questions[step - 1];

    return (
        <div style={styles.wrapper}>
            <div style={styles.container}>
                <div style={styles.progressBar}>
                    <div style={{ ...styles.progressFill, width: `${(step / questions.length) * 100}%` }}></div>
                </div>

                <h3 style={{ marginBottom: '30px' }}>Q{step}. {currentQuestion.q}</h3>

                <div style={styles.buttonGroup}>
                    {/* 답변 A 버튼 */}
                    <button
                        style={styles.optionButton}
                        onClick={() => handleAnswer(currentQuestion.type, currentQuestion.type[0])} // 첫 글자(V, B, S) 선택
                    >
                        {currentQuestion.a}
                    </button>

                    {/* 답변 B 버튼 */}
                    <button
                        style={styles.optionButton}
                        onClick={() => handleAnswer(currentQuestion.type, currentQuestion.type[1])} // 두 번째 글자(L, A, G) 선택
                    >
                        {currentQuestion.b}
                    </button>
                </div>
            </div>
        </div>
    );
};

// ----------------------------------------------------
// 4. 스타일 (CSS-in-JS) - 간단하게 꾸밈
// ----------------------------------------------------
const styles = {
    wrapper: {
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f8f9fa',
        padding: '20px',
    },
    container: {
        maxWidth: '500px',
        width: '100%',
        padding: '40px',
        textAlign: 'center',
        borderRadius: '15px',
        boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
        backgroundColor: '#fff',
        fontFamily: 'Arial, sans-serif',
    },
    button: {
        padding: '15px 30px',
        fontSize: '18px',
        backgroundColor: '#007BFF',
        color: '#fff',
        border: 'none',
        borderRadius: '8px',
        cursor: 'pointer',
        marginTop: '20px',
    },
    buttonGroup: {
        display: 'flex',
        flexDirection: 'column',
        gap: '15px',
    },
    optionButton: {
        padding: '20px',
        fontSize: '16px',
        backgroundColor: '#f8f9fa',
        border: '2px solid #e9ecef',
        borderRadius: '10px',
        cursor: 'pointer',
        transition: '0.2s',
    },
    progressBar: {
        width: '100%',
        height: '10px',
        backgroundColor: '#e9ecef',
        borderRadius: '5px',
        marginBottom: '30px',
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        backgroundColor: '#007BFF',
        transition: 'width 0.3s ease',
    },
    tag: {
        display: 'inline-block',
        padding: '5px 10px',
        margin: '0 5px',
        backgroundColor: '#e3f2fd',
        color: '#007BFF',
        borderRadius: '20px',
        fontSize: '14px',
        fontWeight: 'bold',
    },
};

export default DeveloperTest;