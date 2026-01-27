import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";

// Dynamically import all avatar images
const avatarImages = import.meta.glob('../assets/images/child/*.png', { eager: true });
const avatarPaths = Object.values(avatarImages).map(mod => mod.default);

export default function AuthCallback() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const processedRef = useRef(false);
    const [currentCharIdx, setCurrentCharIdx] = useState(0);

    // Rotate characters
    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentCharIdx(prev => (prev + 1) % avatarPaths.length);
        }, 150); // Fast rotation
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        const code = searchParams.get("code");

        if (code && !processedRef.current) {
            processedRef.current = true;

            // Wait a bit to show the cool animation
            setTimeout(() => {
                axios.post(`${import.meta.env.VITE_API_URL}/auth/login/github`, null, {
                    params: { code }
                })
                    .then((res) => {
                        localStorage.setItem("access_token", res.data.access_token);
                        const hasAvatar = res.data.has_avatar;

                        if (hasAvatar) {
                            navigate("/", { replace: true });
                        } else {
                            navigate("/test", { replace: true });
                        }
                    })
                    .catch((err) => {
                        console.error("로그인 에러:", err);
                        alert("로그인에 실패했습니다. 서버 상태를 확인해주세요.");
                        navigate("/login", { replace: true });
                    });
            }, 1500); // 1.5s delay for effect
        }
    }, [searchParams, navigate]);

    return (
        <div className="h-screen w-full flex flex-col items-center justify-center bg-gray-50 overflow-hidden">
            <div className="relative flex flex-col items-center gap-8">
                {/* Character Rotation Area */}
                <div className="w-40 h-40 relative flex items-center justify-center">
                    {/* Spinning ring background */}
                    <div className="absolute inset-0 border-8 border-gray-200 border-t-blue-500 rounded-full animate-spin"></div>

                    {/* Character image */}
                    <div className="relative w-28 h-28 flex items-center justify-center z-10">
                        {avatarPaths.length > 0 && (
                            <img
                                src={avatarPaths[currentCharIdx]}
                                alt="Loading Character"
                                className="w-full h-full object-contain animate-bounce-slow"
                            />
                        )}
                    </div>
                </div>

                {/* Text Area */}
                <div className="text-center space-y-3 z-10">
                    <h2 className="text-2xl font-black text-gray-800 tracking-tight" style={{ fontFamily: 'RoundedFixedsys' }}>
                        GitHub로 로그인 중이에요
                    </h2>
                    <div className="flex gap-1 justify-center">
                        <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></span>
                        <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
                        <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></span>
                    </div>
                </div>
            </div>

            {/* Background elements */}
            <div className="absolute inset-0 opacity-[0.05] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#000 2px, transparent 2px)', backgroundSize: '30px 30px' }}></div>
        </div>
    );
}