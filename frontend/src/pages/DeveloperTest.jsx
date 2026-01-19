import React, { useState } from 'react';

// ----------------------------------------------------
// 1. 데이터 설정 (질문 & 결과)
// ----------------------------------------------------

// 질문 리스트 (총 9개: V/L 3개, B/A 3개, S/G 3개)
const questions = [
    // Section 1: Visual(화면) vs Logic(논리)
    { id: 1, type: 'VL', q: "내가 개발하면서 더 희열을 느끼는 순간은?", a: "화면의 애니메이션이 기가 막히게 움직일 때 (V)", b: "복잡한 데이터를 0.1초 만에 처리했을 때 (L)" },
    { id: 2, type: 'VL', q: "친구에게 내가 만든 앱을 자랑한다면?", a: "화면을 보여주며 디자인과 인터랙션을 자랑한다 (V)", b: "이 기능이 얼마나 기술적으로 대단한지 설명한다 (L)" },
    { id: 3, type: 'VL', q: "선호하는 개발 도구는?", a: "화면을 바로 볼 수 있는 브라우저/Figma (V)", b: "검은 화면에 글자만 있는 터미널/DB (L)" },

    // Section 2: Build(구현) vs Architect(설계)
    { id: 4, type: 'BA', q: "레고를 조립할 때 나의 스타일은?", a: "설명서 보고 일단 손으로 맞추면서 완성해 나간다 (B)", b: "부품을 종류별로 분류하고, 구조를 먼저 파악한다 (A)" },
    { id: 5, type: 'BA', q: "예상치 못한 에러가 발생했다!", a: "코드를 이리저리 고쳐보며 해결책을 찾는다 (B)", b: "에러 로그를 분석해서 원인과 가설을 먼저 세운다 (A)" },
    { id: 6, type: 'BA', q: "폴더 구조를 정할 때?", a: "일단 개발하면서 필요할 때마다 파일을 만든다 (B)", b: "초반에 아키텍처와 폴더 구조를 완벽하게 잡고 시작한다 (A)" },

    // Section 3: Specialist(전문가) vs Generalist(제너럴리스트)
    { id: 7, type: 'SG', q: "나의 공부 스타일은?", a: "하나를 파면 끝장을 봐야 한다 (깊게) (S)", b: "이것저것 써보며 연결하는 게 재밌다 (넓게) (G)" },
    { id: 8, type: 'SG', q: "팀 프로젝트에서 맡고 싶은 역할은?", a: "이 기능은 나한테 맡겨! (특정 파트 담당) (S)", b: "전체적인 흐름은 내가 볼게 (조율 및 통합) (G)" },
    { id: 9, type: 'SG', q: "새로운 기술이 나왔다!", a: "지금 하는 거나 먼저 완벽하게 마스터하자 (S)", b: "오, 재밌겠다! 일단 튜토리얼부터 해본다 (G)" },
];

// 결과 데이터 (8가지 유형)
const resultData = {
    "VBS": { title: "🎨 픽셀 아티스트 (프론트엔드)", desc: "사용자의 눈을 즐겁게 하는 UI의 마법사! 화면 1px의 오차도 용납 못 합니다.", tags: ["#React", "#CSS", "#인터랙션"] },
    "LBS": { title: "💾 데이터 설계자 (백엔드)", desc: "보이지 않는 곳에서 데이터를 처리하는 서버의 주인! 안정적인 서버가 최고입니다.", tags: ["#Java", "#DB", "#API"] },
    "LBG": { title: "🦄 만능 올라운더 (풀스택)", desc: "프론트부터 서버까지 혼자서도 잘해요! 스타트업에서 가장 사랑받는 인재.", tags: ["#Node.js", "#Next.js", "#혼자다함"] },
    "VBG": { title: "🎮 인터랙티브 크리에이터 (게임/앱)", desc: "내 손안의 작은 세상을 창조합니다. 화려한 이펙트와 로직을 동시에 다루죠.", tags: ["#Unity", "#Unreal", "#Mobile"] },
    "LAS": { title: "🧠 미래를 읽는 예언자 (AI/데이터)", desc: "데이터 속에 숨겨진 보물을 찾는 탐험가! 모델을 학습시켜 지능을 만듭니다.", tags: ["#Python", "#Pytorch", "#AI"] },
    "LAG": { title: "🛡️ 철벽의 수문장 (DevOps/보안)", desc: "서비스가 죽지 않게 지키는 든든한 방패! 해커와 트래픽으로부터 서버를 사수합니다.", tags: ["#Docker", "#AWS", "#Security"] },
    "VAG": { title: "🗣️ 큰 그림을 그리는 리더 (PM)", desc: "기술과 비즈니스를 연결하는 소통왕! 코딩보다는 제품의 방향을 정하는 게 즐겁습니다.", tags: ["#기획", "#Jira", "#소통"] },
    "VAS": { title: "✨ 사용자 경험 설계자 (UI/UX)", desc: "사용자의 마음을 읽어내는 공감 능력자! 개발 지식이 있는 디자이너는 천하무적입니다.", tags: ["#Figma", "#UX", "#디자인"] }
};

// ----------------------------------------------------
// 2. 컴포넌트 구현
// ----------------------------------------------------

const DeveloperTest = () => {
    // 상태 관리 (현재 페이지 번호, 점수)
    const [step, setStep] = useState(0); // 0:시작, 1~9:질문, 10:결과
    const [scores, setScores] = useState({ V: 0, L: 0, B: 0, A: 0, S: 0, G: 0 });

    // 답변 클릭 시 실행되는 함수
    const handleAnswer = (type, selected) => {
        // 점수 업데이트 (기존 점수 + 1)
        const newScores = { ...scores, [selected]: scores[selected] + 1 };
        setScores(newScores);

        // 다음 질문으로 이동
        if (step < questions.length) {
            setStep(step + 1);
        } else {
            setStep(questions.length + 1); // 결과 페이지로 이동
        }
    };

    // 결과 계산 함수 (3자리 코드 생성)
    const getResultCode = () => {
        let result = "";
        result += scores.V >= scores.L ? "V" : "L"; // V가 많으면 V, 아니면 L
        result += scores.B >= scores.A ? "B" : "A";
        result += scores.S >= scores.G ? "S" : "G";
        return result; // 예: "VBS"
    };

    // 테스트 다시하기
    const resetTest = () => {
        setStep(0);
        setScores({ V: 0, L: 0, B: 0, A: 0, S: 0, G: 0 });
    };

    // --------------------------------------------------
    // 3. 화면 렌더링 (조건부 렌더링)
    // --------------------------------------------------

    // [화면 1] 시작 페이지
    if (step === 0) {
        return (
            <div className="max-w-lg mx-auto mt-12 p-8 text-center rounded-2xl shadow-xl bg-white font-sans">
                <h1 className="text-2xl font-bold mb-4">💻 개발자 성향 테스트 (D-MBTI)</h1>
                <p className="text-gray-600 mb-6">나에게 딱 맞는 개발 직무는 무엇일까?</p>
                <button
                    className="px-8 py-4 text-lg bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                    onClick={() => setStep(1)}
                >
                    테스트 시작하기
                </button>
            </div>
        );
    }

    // [화면 2] 결과 페이지
    if (step > questions.length) {
        const resultCode = getResultCode();
        const result = resultData[resultCode];

        return (
            <div className="max-w-lg mx-auto mt-12 p-8 text-center rounded-2xl shadow-xl bg-white font-sans">
                <h2 className="text-lg text-gray-600 mb-2">나의 개발자 유형은?</h2>
                <h1 className="text-2xl font-bold text-blue-500 mb-4">{result.title}</h1>
                <p className="text-lg text-gray-700 my-5">{result.desc}</p>

                {/* 태그 보여주기 */}
                <div className="mb-5 flex flex-wrap justify-center gap-2">
                    {result.tags.map((tag, index) => (
                        <span
                            key={index}
                            className="inline-block px-3 py-1 bg-blue-50 text-blue-500 rounded-full text-sm font-bold"
                        >
                            {tag}
                        </span>
                    ))}
                </div>

                <button
                    className="px-8 py-4 text-lg bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                    onClick={resetTest}
                >
                    다시 테스트하기
                </button>
            </div>
        );
    }

    // [화면 3] 질문 페이지
    const currentQuestion = questions[step - 1];

    return (
        <div className="max-w-lg mx-auto mt-12 p-8 text-center rounded-2xl shadow-xl bg-white font-sans">
            {/* 프로그레스 바 */}
            <div className="w-full h-2.5 bg-gray-200 rounded-full mb-8 overflow-hidden">
                <div
                    className="h-full bg-blue-500 rounded-full transition-all duration-300"
                    style={{ width: `${(step / questions.length) * 100}%` }}
                ></div>
            </div>

            <h3 className="text-xl font-medium mb-8">Q{step}. {currentQuestion.q}</h3>

            <div className="flex flex-col gap-4">
                {/* 답변 A 버튼 */}
                <button
                    className="p-5 text-base bg-gray-50 border-2 border-gray-200 rounded-xl cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-all"
                    onClick={() => handleAnswer(currentQuestion.type, currentQuestion.type[0])}
                >
                    {currentQuestion.a}
                </button>

                {/* 답변 B 버튼 */}
                <button
                    className="p-5 text-base bg-gray-50 border-2 border-gray-200 rounded-xl cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-all"
                    onClick={() => handleAnswer(currentQuestion.type, currentQuestion.type[1])}
                >
                    {currentQuestion.b}
                </button>
            </div>
        </div>
    );
};

export default DeveloperTest;
