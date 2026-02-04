import { useState, useEffect } from 'react';
import { Github } from 'lucide-react';
import TitleLogo from '../../assets/images/TitleLogo.png';
import LoginBg from '../../assets/images/LoginBg.jpg';

const LoginPage = () => {
    const CLIENT_ID = import.meta.env.VITE_GITHUB_CLIENT_ID;
    const REDIRECT_URI = `${window.location.origin}/auth/callback`;
    const SCOPE = "public_repo,user,workflow";

    const fullText = "당신의 개발, 알차게 부화시키세요! Eggit";
    const [displayText, setDisplayText] = useState("");
    const [index, setIndex] = useState(0);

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
        window.location.href = `https://github.com/login/oauth/authorize?client_id=${CLIENT_ID}&redirect_uri=${REDIRECT_URI}&scope=${SCOPE}`;
    };

    return (
        <div
            className="relative min-h-screen w-full flex flex-col items-center justify-center p-4 overflow-hidden bg-white"
            style={{
                backgroundImage: `url(${LoginBg})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat'
            }}
        >
            {/* Content Container */}
            <div className="flex flex-col items-center gap-2 md:gap-4 z-10 w-full max-w-2xl">
                {/* Logo Section */}
                <div className="w-full max-w-[280px] sm:max-w-[350px] md:max-w-[420px] animate-float">
                    <img
                        src={TitleLogo}
                        alt="EGGIT Logo"
                        className="w-full h-auto drop-shadow-xl"
                    />
                </div>

                {/* Tagline Section */}
                <div className="text-center flex flex-col items-center justify-center py-0">
                    <div className="flex items-center drop-shadow-[0_2px_4px_rgba(0,0,0,0.1)]">
                        <p className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-normal text-gray-800 tracking-tight" style={{ fontFamily: 'RoundedFixedsys' }}>
                            {displayText}
                        </p>
                        <span className="animate-cursor text-xl sm:text-2xl md:text-3xl lg:text-4xl ml-1 text-sky-500"></span>
                    </div>
                    <p className={`mt-1 md:mt-2 text-gray-600 text-sm sm:text-base md:text-lg lg:text-xl transition-opacity duration-1000 ${index >= fullText.length ? 'opacity-100' : 'opacity-0'} drop-shadow-[0_1px_2px_rgba(0,0,0,0.05)]`} style={{ fontFamily: 'RoundedFixedsys' }}>
                        편리하고 지속가능한 나만의 개발 기록 둥지
                    </p>
                </div>

                {/* Login Button Section */}
                <div className="w-full max-w-md mt-4 md:mt-10 flex flex-col items-center">
                    <button
                        onClick={handleLogin}
                        className="w-full max-w-xs flex items-center justify-center gap-3 md:gap-4 bg-gray-900 text-white py-4 md:py-5 rounded-2xl shadow-[0_15px_30px_-5px_rgba(0,0,0,0.3)] hover:bg-gray-800 transition-all hover:scale-105 active:scale-95 group"
                    >
                        <Github size={24} className="md:w-7 md:h-7 group-hover:rotate-12 transition-transform" />
                        <span className="text-base md:text-xl font-normal tracking-[0.1em]" style={{ fontFamily: 'RoundedFixedsys' }}>GitHub로 로그인하기</span>
                    </button>
                    <p className="mt-4 md:mt-8 text-center text-[10px] md:text-xs text-gray-400 font-medium opacity-80 px-4">
                        로그인 시 EGGIT의 이용약관 및 개인정보 처리방침에 동의하게 됩니다.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default LoginPage;