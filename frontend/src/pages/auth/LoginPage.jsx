import { useState, useEffect } from 'react';
import { Github } from 'lucide-react';
import TitleLogo from '../assets/images/TitleLogo.png';
import LoginBg from '../assets/images/LoginBg.jpg';

const LoginPage = () => {
    const CLIENT_ID = import.meta.env.VITE_GITHUB_CLIENT_ID;
    // 배포 환경과 로컬 환경을 모두 고려해 window.location.origin 사용
    const REDIRECT_URI = `${window.location.origin}/auth/callback`;

    // [핵심 수정] 권한 설정 복구 (레포지토리 관리 + 유저 정보 + 액션 워크플로우)
    const SCOPE = "public_repo,user,workflow"; 

    const fullText = "당신의 개발, 알차게 부화시키세요! Eggit";
    const [displayText, setDisplayText] = useState("");
    const [index, setIndex] = useState(0);

    // Typewriter effect
    useEffect(() => {
        if (index < fullText.length) {
            const timeout = setTimeout(() => {
                setDisplayText(prev => prev + fullText[index]);
                setIndex(prev => prev + 1);
            }, 100);
            return () => clearTimeout(timeout);
        }
    }, [index, fullText]);

    const handleLogin = () => {
        if (!CLIENT_ID) {
            alert("GitHub Client ID가 설정되지 않았습니다. .env 파일을 확인해주세요.");
            return;
        }
        
        // [FIX] scope 파라미터가 포함된 URL로 이동
        window.location.href = `https://github.com/login/oauth/authorize?client_id=${CLIENT_ID}&redirect_uri=${REDIRECT_URI}&scope=${SCOPE}`;
    };

    return (
        <div
            className="relative min-h-screen w-full flex flex-col items-center justify-start pt-40 p-4 overflow-hidden bg-white"
            style={{
                backgroundImage: `url(${LoginBg})`,
                backgroundSize: '100% auto', // 이미지를 조금 키워서 여백을 잘라냄
                backgroundPosition: 'center', // 윗부분 흰 여백을 위로 밀어올림
                backgroundRepeat: 'no-repeat'
            }}
        >

            {/* Content Container: Logo + Tagline + Button */}
            <div className="flex flex-col items-center gap-4 z-10">
                {/* Logo Section */}
                <div className="max-w-[420px] w-full animate-float">
                    <img
                        src={TitleLogo}
                        alt="EGGIT Logo"
                        className="w-full h-auto drop-shadow-xl"
                    />
                </div>

                {/* Tagline Section - Transparent with gray text shadow */}
                <div className="text-center flex flex-col items-center justify-center py-0">
                    <div className="flex items-center drop-shadow-[0_2px_4px_rgba(0,0,0,0.1)]">
                        <p className="text-4xl font-normal text-gray-800 tracking-tight" style={{ fontFamily: 'RoundedFixedsys' }}>
                            {displayText}
                        </p>
                        <span className="animate-cursor text-4xl ml-1 text-sky-500"></span>
                    </div>
                    <p className={`mt-2 text-gray-600 text-xl transition-opacity duration-1000 ${index >= fullText.length ? 'opacity-100' : 'opacity-0'} drop-shadow-[0_1px_2px_rgba(0,0,0,0.05)]`} style={{ fontFamily: 'RoundedFixedsys' }}>
                        편리하고 지속가능한 나만의 개발 기록 둥지
                    </p>
                </div>

                {/* Login Button Section */}
                <div className="w-full max-w-md mt-10 flex flex-col items-center">
                    <button
                        onClick={handleLogin}
                        className="w-full max-w-xs flex items-center justify-center gap-4 bg-gray-900 text-white py-5 rounded-2xl shadow-[0_15px_30px_-5px_rgba(0,0,0,0.3)] hover:bg-gray-800 transition-all hover:scale-105 active:scale-95 group"
                    >
                        <Github size={28} className="group-hover:rotate-12 transition-transform" />
                        <span className="text-xl font-normal tracking-[0.1em]" style={{ fontFamily: 'RoundedFixedsys' }}>GitHub로 로그인하기</span>
                    </button>
                    <p className="mt-8 text-center text-xs text-gray-400 font-medium opacity-80 whitespace-nowrap">
                        로그인 시 EGGIT의 이용약관 및 개인정보 처리방침에 동의하게 됩니다.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default LoginPage;